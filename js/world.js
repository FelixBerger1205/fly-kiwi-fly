import { COUNTRIES, ACHIEVEMENTS, PHYSICS } from './config.js';
import { isFullyUpgraded } from './storage.js';

export function getCountryAtDistance(dist) {
  let current = COUNTRIES[0];
  for (let i = 0; i < COUNTRIES.length; i++) {
    if (dist >= COUNTRIES[i].startDist) {
      current = COUNTRIES[i];
    } else {
      break;
    }
  }
  return current;
}

export function getNextCountry(dist) {
  for (let i = 0; i < COUNTRIES.length; i++) {
    if (dist < COUNTRIES[i].startDist) {
      return COUNTRIES[i];
    }
  }
  return null;
}

export class World {
  constructor() {
    this.items = [];
    this.clouds = [];
    this.stars = [];
    this.shootingStars = [];
    this.generatedUntilX = 0;
    this.spaceGenUntilX = 0;
    this.time = 0;
    this._initStars();
  }

  _initStars() {
    this.stars = [];
    for (let i = 0; i < 165; i++) {
      this.stars.push({
        rx: Math.random(),
        ry: Math.random(),
        size: 0.9 + Math.random() * 2.3,
        twinkle: Math.random() * Math.PI * 2,
        speed: 1.3 + Math.random() * 2.8,
        tint: i % 7 === 0 ? '#ffe8a3' : i % 5 === 0 ? '#bae6ff' : '#ffffff'
      });
    }
  }

  reset(hasBooster = false) {
    this.items = [];
    this.clouds = [];
    this.shootingStars = [];
    this.generatedUntilX = 20;
    this.spaceGenUntilX = 20;
    this.hasBooster = hasBooster;
    this.time = 0;

    for (let cx = -30; cx < 460; cx += 42 + Math.random() * 38) {
      this.clouds.push({
        x: cx,
        y: 35 + Math.random() * 255,
        scale: 0.75 + Math.random() * 1.15,
        speed: 0.5 + Math.random() * 1.1
      });
    }

    this.ensureGenerated(260, 40);
  }

  ensureGenerated(targetX, kiwiY = 40) {
    while (this.generatedUntilX < targetX) {
      const startX = this.generatedUntilX;
      const chunkLen = 95;
      const distScale = 1 + Math.min(3.5, startX / 2500);

      // 1) Cash bags along low & mid altitudes
      const cashArcX = startX + 18 + Math.random() * 24;
      const cashArcY = 14 + Math.random() * 82;
      const arcCount = 3;
      const val = Math.round((12 + startX * 0.008) / 5) * 5;
      for (let i = 0; i < arcCount; i++) {
        this.items.push({
          type: 'cash',
          x: cashArcX + i * 11,
          y: cashArcY + Math.sin((i / (arcCount - 1)) * Math.PI) * 9,
          radius: 3.1,
          value: Math.max(10, val),
          collected: false,
          bobOffset: Math.random() * Math.PI * 2
        });
      }

      // 2) Updraft thermal swirl
      if (Math.random() < 0.78) {
        this.items.push({
          type: 'updraft',
          x: startX + 30 + Math.random() * 55,
          y: 22 + Math.random() * 155,
          radius: 4.9,
          collected: false,
          bobOffset: Math.random() * Math.PI * 2
        });
      }

      // 3) Hot-air balloon (bounce pad!)
      if (Math.random() < 0.58) {
        const palettes = [
          ['#ff5252', '#ffe066'],
          ['#29b6f6', '#ffffff'],
          ['#ab47bc', '#ffca28'],
          ['#26a69a', '#fff59d'],
          ['#ff7043', '#4fc3f7']
        ];
        const pal = palettes[Math.floor(Math.random() * palettes.length)];
        this.items.push({
          type: 'balloon',
          x: startX + 45 + Math.random() * 45,
          y: 18 + Math.random() * 110,
          radius: 4.5,
          value: Math.round((25 * distScale) / 5) * 5,
          color: pal[0],
          stripe: pal[1],
          collected: false,
          bobOffset: Math.random() * Math.PI * 2
        });
      }

      // 4) Fuel cans in lower/mid sky
      if (Math.random() < (this.hasBooster ? 0.62 : 0.25)) {
        this.items.push({
          type: 'fuel',
          x: startX + 22 + Math.random() * 65,
          y: 28 + Math.random() * 240,
          radius: 3.5,
          collected: false,
          bobOffset: Math.random() * Math.PI * 2
        });
      }

      // 5) Clouds (only in troposphere up to ~310m)
      for (let c = 0; c < 2; c++) {
        this.clouds.push({
          x: startX + Math.random() * chunkLen,
          y: 35 + Math.random() * 265,
          scale: 0.75 + Math.random() * 1.2,
          speed: 0.4 + Math.random() * 1.0
        });
      }

      this.generatedUntilX += chunkLen;
    }

    // Dynamic High-Altitude / Outer Space Stars & Space Fuel at ANY height (no ceiling!)
    if (kiwiY > 360) {
      if (this.spaceGenUntilX < targetX - 300) {
        this.spaceGenUntilX = targetX - 100;
      }
      while (this.spaceGenUntilX < targetX) {
        const sx = this.spaceGenUntilX;
        const distScale = 1 + Math.min(4.0, sx / 2200);
        const bandBase = Math.max(420, kiwiY - 90);
        const starVal = Math.round(((65 + kiwiY * 0.03) * distScale) / 5) * 5;

        this.items.push({
          type: 'star',
          x: sx + 20 + Math.random() * 65,
          y: bandBase + Math.random() * 240,
          radius: 4.3,
          value: starVal,
          collected: false,
          bobOffset: Math.random() * Math.PI * 2
        });

        if (Math.random() < 0.52) {
          this.items.push({
            type: 'fuel',
            x: sx + 35 + Math.random() * 55,
            y: bandBase + Math.random() * 220,
            radius: 3.9,
            collected: false,
            bobOffset: Math.random() * Math.PI * 2
          });
        }

        this.spaceGenUntilX += 90;
      }
    }
  }

  update(dt, kiwiX, kiwiY = 40) {
    this.time += dt;
    this.ensureGenerated(kiwiX + 340, kiwiY);

    // Occasional shooting stars in upper stratosphere / space
    if (kiwiY > PHYSICS.SPACE_START_ALT && Math.random() < dt * 0.65) {
      this.shootingStars.push({
        rx: 0.25 + Math.random() * 0.75,
        ry: 0.05 + Math.random() * 0.45,
        vx: -0.45 - Math.random() * 0.35,
        vy: 0.16 + Math.random() * 0.14,
        life: 0.65,
        maxLife: 0.65
      });
    }
    for (let i = this.shootingStars.length - 1; i >= 0; i--) {
      const s = this.shootingStars[i];
      s.life -= dt;
      s.rx += s.vx * dt;
      s.ry += s.vy * dt;
      if (s.life <= 0) this.shootingStars.splice(i, 1);
    }

    const cutoffX = kiwiX - 180;
    if (this.items.length > 180) {
      this.items = this.items.filter((it) => !it.collected && it.x > cutoffX);
    }
    if (this.clouds.length > 75) {
      this.clouds = this.clouds.filter((c) => c.x > cutoffX - 100);
    }
  }

  checkCollisions(kx, ky, kiwiRadius = 2.6) {
    const hits = [];
    for (let i = 0; i < this.items.length; i++) {
      const it = this.items[i];
      if (it.collected) continue;
      const bobY = it.y + Math.sin(this.time * 2.4 + it.bobOffset) * 1.2;
      const dx = kx - it.x;
      const dy = ky - bobY;
      const r = kiwiRadius + it.radius;
      if (dx * dx + dy * dy <= r * r) {
        it.collected = true;
        hits.push({ ...it, y: bobY });
      }
    }
    return hits;
  }
}

export function evaluateAchievements(save, summary) {
  const unlockedNow = [];
  const has = (id) => save.achievements.includes(id);

  const check = (id, cond) => {
    if (!has(id) && cond) {
      const def = ACHIEVEMENTS.find((a) => a.id === id);
      if (def) {
        save.achievements.push(id);
        save.money += def.reward;
        unlockedNow.push(def);
      }
    }
  };

  check('first_flight', save.flights >= 1);
  check('kamikaze', summary && summary.kamikaze);
  check('frigate_bird', save.bestDistance >= 500 || (summary && summary.distance >= 500));
  check('loop_1', save.totalLoops >= 1 || (summary && summary.loops >= 1));
  check('loop_3', summary && summary.loops >= 3);
  check('balloon_hop', summary && summary.hitBalloon);
  check('fuel_saver', summary && summary.collectedFuel);
  check('cloud_nine', save.bestAltitude >= 250 || (summary && summary.maxAltitude >= 250));
  check('stratosphere', save.bestAltitude >= 600 || (summary && summary.maxAltitude >= 600));
  check('outer_space', save.bestAltitude >= 1200 || (summary && summary.enteredSpace));
  check('supersonic', summary && summary.maxSpeed >= 110);
  check('australia', save.countriesReached.includes('australia'));
  check('europe', save.countriesReached.includes('europe'));
  check('new_york', save.countriesReached.includes('newyork'));
  check('space_shuttle', save.countriesReached.includes('spacecenter') || (summary && summary.reachedGoal));
  check('maxed_out', isFullyUpgraded(save));

  return unlockedNow;
}
