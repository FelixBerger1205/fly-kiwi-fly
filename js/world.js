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
    this.generatedUntilX = 0;
    this.time = 0;
    this._initStars();
  }

  _initStars() {
    this.stars = [];
    for (let i = 0; i < 120; i++) {
      this.stars.push({
        rx: Math.random(),       // normalized screen X
        ry: Math.random() * 0.85, // normalized screen Y
        size: 1 + Math.random() * 2.2,
        twinkle: Math.random() * Math.PI * 2,
        speed: 1.5 + Math.random() * 2.5
      });
    }
  }

  reset(hasBooster = false) {
    this.items = [];
    this.clouds = [];
    this.generatedUntilX = 20;
    this.hasBooster = hasBooster;
    this.time = 0;

    // Seed initial clouds
    for (let cx = -30; cx < 450; cx += 45 + Math.random() * 40) {
      this.clouds.push({
        x: cx,
        y: 35 + Math.random() * 240,
        scale: 0.7 + Math.random() * 1.1,
        speed: 0.5 + Math.random() * 1.2
      });
    }

    this.ensureGenerated(260);
  }

  ensureGenerated(targetX) {
    // Generate pickups & sky obstacles in chunks ahead of the kiwi
    while (this.generatedUntilX < targetX) {
      const startX = this.generatedUntilX;
      const chunkLen = 95;
      const distScale = 1 + Math.min(3.5, startX / 2500);

      // 1) Cash bags along low & mid altitudes (arcing trails!)
      const cashArcX = startX + 18 + Math.random() * 24;
      const cashArcY = 14 + Math.random() * 75;
      const arcCount = 3;
      const val = Math.round((12 + startX * 0.008) / 5) * 5;
      for (let i = 0; i < arcCount; i++) {
        this.items.push({
          type: 'cash',
          x: cashArcX + i * 11,
          y: cashArcY + Math.sin((i / (arcCount - 1)) * Math.PI) * 9,
          radius: 3.0,
          value: Math.max(10, val),
          collected: false,
          bobOffset: Math.random() * Math.PI * 2
        });
      }

      // 2) High-altitude cash or updraft ring
      if (Math.random() < 0.78) {
        this.items.push({
          type: 'updraft',
          x: startX + 30 + Math.random() * 55,
          y: 20 + Math.random() * 145,
          radius: 4.8,
          collected: false,
          bobOffset: Math.random() * Math.PI * 2
        });
      }

      // 3) Hot-air balloon (fun bounce pad in the sky!)
      if (Math.random() < 0.58) {
        const colors = ['#ff5252', '#ffab00', '#29b6f6', '#ab47bc', '#26a69a'];
        this.items.push({
          type: 'balloon',
          x: startX + 45 + Math.random() * 45,
          y: 16 + Math.random() * 95,
          radius: 4.4,
          value: Math.round(25 * distScale / 5) * 5,
          color: colors[Math.floor(Math.random() * colors.length)],
          collected: false,
          bobOffset: Math.random() * Math.PI * 2
        });
      }

      // 4) Fuel cans (especially helpful once booster is bought)
      if (Math.random() < (this.hasBooster ? 0.62 : 0.25)) {
        this.items.push({
          type: 'fuel',
          x: startX + 22 + Math.random() * 65,
          y: 25 + Math.random() * 210,
          radius: 3.4,
          collected: false,
          bobOffset: Math.random() * Math.PI * 2
        });
      }

      // 5) Stratosphere & Outer Space golden stars + space fuel!
      if (Math.random() < 0.85) {
        this.items.push({
          type: 'star',
          x: startX + 20 + Math.random() * 65,
          y: 340 + Math.random() * 480,
          radius: 4.2,
          value: Math.round((55 * distScale) / 5) * 5,
          collected: false,
          bobOffset: Math.random() * Math.PI * 2
        });
      }
      if (Math.random() < 0.45) {
        this.items.push({
          type: 'fuel',
          x: startX + 40 + Math.random() * 50,
          y: 380 + Math.random() * 420,
          radius: 3.8,
          collected: false,
          bobOffset: Math.random() * Math.PI * 2
        });
      }

      // 6) Clouds ahead
      for (let c = 0; c < 2; c++) {
        this.clouds.push({
          x: startX + Math.random() * chunkLen,
          y: 35 + Math.random() * 265,
          scale: 0.75 + Math.random() * 1.15,
          speed: 0.4 + Math.random() * 1.0
        });
      }

      this.generatedUntilX += chunkLen;
    }
  }

  update(dt, kiwiX) {
    this.time += dt;
    this.ensureGenerated(kiwiX + 340);

    // Prune items far behind camera to keep memory tiny & 60 FPS steady
    const cutoffX = kiwiX - 180;
    if (this.items.length > 160) {
      this.items = this.items.filter((it) => !it.collected && it.x > cutoffX);
    }
    if (this.clouds.length > 70) {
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
  check('cloud_nine', save.bestAltitude >= 200 || (summary && summary.maxAltitude >= 200));
  check('stratosphere', save.bestAltitude >= 400 || (summary && summary.maxAltitude >= 400));
  check('outer_space', save.bestAltitude >= PHYSICS.OUTER_SPACE_ALT || (summary && summary.enteredSpace));
  check('supersonic', summary && summary.maxSpeed >= 110);
  check('australia', save.countriesReached.includes('australia'));
  check('europe', save.countriesReached.includes('europe'));
  check('new_york', save.countriesReached.includes('newyork'));
  check('space_shuttle', save.countriesReached.includes('spacecenter') || (summary && summary.reachedGoal));
  check('maxed_out', isFullyUpgraded(save));

  return unlockedNow;
}
