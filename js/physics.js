import { PHYSICS, UPGRADES, GOAL_DISTANCE } from './config.js';
import { getCountryAtDistance } from './world.js';

export class FlightPhysics {
  constructor() {
    this.reset(null);
  }

  reset(save) {
    const upgrades = save ? save.upgrades : { launcher: 0, glider: 0, booster: 0, fuel: 0, cliff: 0, bounce: 0 };

    this.launcherTier = UPGRADES.launcher.tiers[upgrades.launcher || 0];
    this.gliderTier = UPGRADES.glider.tiers[upgrades.glider || 0];
    this.boosterTier = UPGRADES.booster.tiers[upgrades.booster || 0];
    this.fuelTier = UPGRADES.fuel.tiers[upgrades.fuel || 0];
    this.cliffTier = UPGRADES.cliff.tiers[upgrades.cliff || 0];
    this.bounceTier = UPGRADES.bounce.tiers[upgrades.bounce || 0];

    this.upgradeLevels = { ...upgrades };

    // Position in meters (x = distance from cliff edge, y = altitude above ground/sea)
    this.x = -3.5;
    this.y = this.cliffTier.height;
    this.vx = 0;
    this.vy = 0;
    this.angle = 0.25;       // radians, + is nose UP
    this.angularVel = 0;

    this.fuel = this.fuelTier.maxFuel;
    this.maxFuel = this.fuelTier.maxFuel;
    this.bouncesLeft = this.bounceTier.bounces;

    // Launch aiming oscillation
    this.aimPhase = 0;
    this.aimAngle = 0.55;    // ~31 deg
    this.aimPower = 0.9;

    // States: 'AIMING' | 'LAUNCHING' | 'FLYING' | 'SLIDING' | 'FINISHED'
    this.phase = 'AIMING';
    this.launchTimer = 0;
    this.flightTime = 0;
    this.isBoosting = false;
    this.inWater = false;
    this.dizzy = false;

    // Stunt & telemetry tracking
    this.maxDist = 0;
    this.maxAlt = this.cliffTier.height;
    this.maxSpeed = 0;
    this.loopAccum = 0;
    this.loops = 0;
    this.stuntCash = 0;
    this.pickupCash = 0;
    this.countryBonus = 0;
    this.newCountries = [];
    this.enteredSpace = false;
    this.hitBalloon = false;
    this.collectedFuel = false;
    this.kamikaze = false;
    this.reachedGoal = false;
    this.divePeakSpeed = 0;
    this.diveCooldown = 0;
    this.bounceCooldown = 0;
    this.lastCountryId = 'nz';

    // Particles / floating popups queue for renderer/audio
    this.events = [];
  }

  emit(type, data = {}) {
    this.events.push({ type, ...data });
  }

  consumeEvents() {
    const out = this.events;
    this.events = [];
    return out;
  }

  updateAiming(dt) {
    this.aimPhase += dt * 2.75;
    // Oscillate launch angle smoothly between 16° and 52°
    const wave = 0.5 + 0.5 * Math.sin(this.aimPhase);
    this.aimAngle = (16 + wave * 36) * (Math.PI / 180);
    // Sweet spot power peaks near the middle-top of the swing
    this.aimPower = 0.78 + 0.22 * (0.5 + 0.5 * Math.cos(this.aimPhase * 1.35));
    this.angle = this.aimAngle;
    this.x = -2.2;
    this.y = this.cliffTier.height;
  }

  triggerLaunch() {
    if (this.phase !== 'AIMING') return false;
    this.phase = 'FLYING';
    this.x = 0.4;
    this.y = this.cliffTier.height + 1.2;

    const speed = this.launcherTier.speed * this.aimPower;
    this.vx = Math.cos(this.aimAngle) * speed;
    this.vy = Math.sin(this.aimAngle) * speed;
    this.angle = this.aimAngle;
    this.angularVel = 0;

    this.emit('launch', {
      launcherLv: this.upgradeLevels.launcher,
      power: this.aimPower,
      x: this.x,
      y: this.y
    });
    return true;
  }

  getAtmosphereDensity(alt) {
    if (alt <= 120) return 1.0;
    if (alt >= PHYSICS.OUTER_SPACE_ALT) return 0.22;
    const t = (alt - 120) / (PHYSICS.OUTER_SPACE_ALT - 120);
    return Math.max(0.22, 1.0 - 0.78 * Math.pow(t, 0.9));
  }

  getSpaceFactor(alt) {
    if (alt <= PHYSICS.SPACE_START_ALT) return 0;
    if (alt >= PHYSICS.OUTER_SPACE_ALT) return 1;
    return (alt - PHYSICS.SPACE_START_ALT) / (PHYSICS.OUTER_SPACE_ALT - PHYSICS.SPACE_START_ALT);
  }

  update(dt, pitchInput, boostPressed, world, visitedCountries) {
    if (this.phase === 'AIMING') {
      this.updateAiming(dt);
      return;
    }
    if (this.phase === 'FINISHED') return;

    this.flightTime += dt;
    if (this.diveCooldown > 0) this.diveCooldown -= dt;
    if (this.bounceCooldown > 0) this.bounceCooldown -= dt;

    if (this.phase === 'SLIDING') {
      this._updateSliding(dt);
      return;
    }

    // --- AIRBORNE FLIGHT ---
    const atmo = this.getAtmosphereDensity(this.y);
    const spaceFactor = this.getSpaceFactor(this.y);
    const gravity = PHYSICS.GRAVITY * (1 - spaceFactor * (1 - PHYSICS.MIN_SPACE_GRAVITY));

    // Pitch steering (tilt / touch / keyboard)
    const gliderLv = this.upgradeLevels.glider;
    const turnRate = this.gliderTier.turn * (0.55 + 0.45 * Math.max(0.35, atmo));

    if (gliderLv > 0) {
      // Responsive direct pitch control with gentle damping
      const targetAngVel = pitchInput * turnRate;
      this.angularVel += (targetAngVel - this.angularVel) * Math.min(1, dt * 11);
      this.angle += this.angularVel * dt;
    } else {
      // Without wings: tiny desperate flapping wobble!
      const targetAngVel = pitchInput * 1.4;
      this.angularVel += (targetAngVel - this.angularVel) * Math.min(1, dt * 6);
      // Natural nose-down nose-heaviness
      const velAng = Math.atan2(this.vy, Math.max(2, this.vx));
      this.angle += (velAng - this.angle) * Math.min(1, dt * 1.8) + this.angularVel * dt;
    }

    // Keep angle unwrapped for loop detection, but compute normalized nose vector
    const cosA = Math.cos(this.angle);
    const sinA = Math.sin(this.angle);

    // Loop-de-Loop detection when flying with wings above ground
    if (gliderLv > 0 && this.y > 5) {
      if (Math.abs(this.angularVel) > 0.65) {
        this.loopAccum += this.angularVel * dt;
      } else {
        this.loopAccum *= Math.max(0, 1 - dt * 2.2);
      }

      if (Math.abs(this.loopAccum) >= Math.PI * 1.88) {
        this.loops += 1;
        this.loopAccum = 0;
        const reward = 45 + (this.loops - 1) * 35;
        this.stuntCash += reward;
        const label = this.loops >= 2 ? `${this.loops}× LOOPING! +$${reward}` : `LOOPING! +$${reward}`;
        this.emit('stunt', { label, reward, x: this.x, y: this.y, kind: 'loop' });
      }
    }

    // Booster / Rocket Thrust
    const canBoost = boostPressed && this.boosterTier.thrust > 0 && this.fuel > 0;
    this.isBoosting = canBoost;
    if (canBoost) {
      this.fuel = Math.max(0, this.fuel - dt);
      // Rockets work even slightly stronger in low-drag outer space
      const thrust = this.boosterTier.thrust * (1 + spaceFactor * 0.14);
      this.vx += cosA * thrust * dt;
      this.vy += sinA * thrust * dt;
    }

    // Gravity
    this.vy -= gravity * dt;

    // Aerodynamic Lift & Glide
    const speed = Math.hypot(this.vx, this.vy);
    if (speed > 0.5 && atmo > 0.05) {
      const velAngle = Math.atan2(this.vy, this.vx);
      // Shortest signed angle between nose and velocity vector (angle of attack)
      let aoa = this.angle - velAngle;
      while (aoa > Math.PI) aoa -= Math.PI * 2;
      while (aoa < -Math.PI) aoa += Math.PI * 2;

      const aeroBonus = this.cliffTier.aero;
      const effectiveLift = this.gliderTier.lift * aeroBonus * atmo;

      if (gliderLv > 0) {
        // Arcade glider lift: redirects velocity smoothly toward wing pitch
        // Peak lift around moderate angle of attack; smooth stall above ~45 deg
        const liftFactor = Math.sin(aoa) * Math.cos(aoa * 0.65);
        const liftAccel = speed * effectiveLift * liftFactor * 1.95;

        // Perpendicular to velocity vector
        const perpX = -Math.sin(velAngle);
        const perpY = Math.cos(velAngle);
        this.vx += perpX * liftAccel * dt;
        this.vy += perpY * liftAccel * dt;

        // Forward gliding thrust when nose slightly down / level (classic Fly Kiwi feel)
        if (cosA > 0.25 && this.vx > 4) {
          const glideSupport = effectiveLift * Math.min(speed, 42) * 0.125 * cosA;
          this.vy += glideSupport * dt;
        }
      }

      // Drag (quadratic + slight induced drag from high AoA, reduced by aeroBonus & altitude)
      const inducedDrag = 1 + Math.sin(aoa) * Math.sin(aoa) * 1.8;
      const baseDrag = (this.gliderTier.drag / Math.sqrt(aeroBonus)) * atmo * inducedDrag;
      const dragFactor = Math.max(0, 1 - baseDrag * speed * 0.32 * dt);
      this.vx *= dragFactor;
      this.vy *= dragFactor;
    }

    // Soft orbital ceiling so the kiwi can surf along outer space without vanishing off-screen
    if (this.y > PHYSICS.MAX_ALTITUDE) {
      this.y = PHYSICS.MAX_ALTITUDE;
      if (this.vy > 0) this.vy *= 0.82;
    }

    // Prevent flying backwards behind the cliff
    if (this.vx < -4) this.vx = -4;

    // Integrate position
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // Track telemetry
    const curSpeed = Math.hypot(this.vx, this.vy);
    if (this.x > this.maxDist) this.maxDist = this.x;
    if (this.y > this.maxAlt) this.maxAlt = this.y;
    if (curSpeed > this.maxSpeed) this.maxSpeed = curSpeed;

    // Space Entry bonus!
    if (!this.enteredSpace && this.y >= PHYSICS.OUTER_SPACE_ALT) {
      this.enteredSpace = true;
      const reward = 150;
      this.stuntCash += reward;
      this.emit('stunt', { label: `WELTRAUM ERREICHT! +$${reward}`, reward, x: this.x, y: this.y, kind: 'space' });
    }

    // Super Dive / Skim stunt detection
    if (this.vy < -20 && curSpeed > 32) {
      this.divePeakSpeed = Math.max(this.divePeakSpeed, curSpeed);
    }
    if (this.divePeakSpeed > 36 && this.y < 22 && this.y > 2.5 && this.vy > -4 && this.diveCooldown <= 0) {
      const reward = 40;
      this.stuntCash += reward;
      this.divePeakSpeed = 0;
      this.diveCooldown = 5;
      this.emit('stunt', { label: `TIEFFLUG! +$${reward}`, reward, x: this.x, y: this.y, kind: 'dive' });
    }

    // Country border crossing
    const country = getCountryAtDistance(this.x);
    if (country.id !== this.lastCountryId) {
      this.lastCountryId = country.id;
      const firstTime = !visitedCountries.includes(country.id);
      const bonus = firstTime ? country.bonus : Math.round(country.bonus * 0.25);
      if (firstTime) this.newCountries.push(country.id);
      if (bonus > 0) this.countryBonus += bonus;
      this.emit('country', { country, firstTime, bonus });
    }

    // Goal check (Space Center USA)
    if (!this.reachedGoal && this.x >= GOAL_DISTANCE) {
      this.reachedGoal = true;
      this.emit('goal', { x: this.x, y: this.y });
    }

    // World pickups & interactive balloons/updrafts
    if (world) {
      const hits = world.checkCollisions(this.x, this.y, 2.8);
      for (const item of hits) {
        if (item.type === 'cash') {
          this.pickupCash += item.value;
          this.emit('pickup', { kind: 'cash', value: item.value, x: item.x, y: item.y });
        } else if (item.type === 'star') {
          this.pickupCash += item.value;
          this.emit('pickup', { kind: 'star', value: item.value, x: item.x, y: item.y });
        } else if (item.type === 'fuel') {
          this.collectedFuel = true;
          this.fuel = Math.min(this.maxFuel, this.fuel + Math.max(1.8, this.maxFuel * 0.35));
          this.emit('pickup', { kind: 'fuel', x: item.x, y: item.y });
        } else if (item.type === 'updraft') {
          this.vy = Math.max(this.vy + 14, 18);
          this.vx += 4;
          this.emit('pickup', { kind: 'updraft', x: item.x, y: item.y });
        } else if (item.type === 'balloon') {
          this.hitBalloon = true;
          this.vy = Math.max(22, Math.abs(this.vy) * 0.75 + 16);
          this.vx = Math.max(this.vx + 7, 22);
          this.pickupCash += item.value;
          this.emit('pickup', { kind: 'balloon', value: item.value, x: item.x, y: item.y });
        }
      }
    }

    // Ground / Water Contact
    if (this.y <= 0.6 && this.x > 0) {
      this.y = 0.6;
      const isWater = country.water;

      // Kamikaze check: slamming steeply at high speed
      if (this.vy < -25 && Math.sin(this.angle) < -0.35) {
        this.kamikaze = true;
      }

      if (this.bouncesLeft > 0 && this.bounceCooldown <= 0 && curSpeed > 8.5) {
        this.bouncesLeft -= 1;
        this.bounceCooldown = 0.25;
        const rest = this.bounceTier.restitution;
        this.vy = Math.max(9, Math.abs(this.vy) * rest + 6.5);
        this.vx = Math.max(8, this.vx * 0.86 + 2.5);
        this.angle = Math.atan2(this.vy, this.vx) * 0.65;
        this.angularVel = 0;
        this.emit('bounce', { x: this.x, y: 0.6, isWater, bouncesLeft: this.bouncesLeft });
      } else {
        // Crash / Landing!
        this.isBoosting = false;
        this.inWater = isWater;
        this.dizzy = Math.abs(this.vy) > 14;
        this.emit('crash', { x: this.x, y: 0.6, isWater, hard: Math.abs(this.vy) > 18 });

        if (isWater) {
          this.vx *= 0.28;
          this.vy = 0;
          this.phase = 'SLIDING';
        } else {
          this.vy = 0;
          this.vx *= 0.62;
          this.phase = 'SLIDING';
        }
      }
    }
  }

  _updateSliding(dt) {
    const friction = this.inWater ? 5.2 : 11.5;
    if (this.vx > 0) {
      this.vx = Math.max(0, this.vx - friction * dt);
      this.x += this.vx * dt;
      if (this.x > this.maxDist) this.maxDist = this.x;
      if (!this.inWater) {
        this.angle += this.vx * 0.45 * dt; // Comic rolling tumble
      } else {
        this.angle *= Math.max(0, 1 - dt * 5);
      }
    }
    this.y = this.inWater ? 0.1 + Math.sin(this.flightTime * 5) * 0.15 : 0.6;

    if (this.vx < 0.4) {
      this.vx = 0;
      this.phase = 'FINISHED';
      this.emit('finished', this.getSummary());
    }
  }

  getSummary() {
    const dist = Math.max(0, Math.round(this.maxDist));
    const alt = Math.max(0, Math.round(this.maxAlt));
    const distCash = Math.max(8, Math.round(dist * PHYSICS.CASH_PER_METER));
    const altCash = Math.round(alt * PHYSICS.CASH_PER_MAX_ALT);
    const totalCash = distCash + altCash + this.stuntCash + this.pickupCash + this.countryBonus;
    return {
      distance: dist,
      maxAltitude: alt,
      maxSpeed: Math.round(this.maxSpeed),
      loops: this.loops,
      distCash,
      altCash,
      stuntCash: this.stuntCash,
      pickupCash: this.pickupCash,
      countryBonus: this.countryBonus,
      totalCash,
      newCountries: [...this.newCountries],
      enteredSpace: this.enteredSpace,
      hitBalloon: this.hitBalloon,
      collectedFuel: this.collectedFuel,
      kamikaze: this.kamikaze,
      reachedGoal: this.reachedGoal,
      country: getCountryAtDistance(dist)
    };
  }
}
