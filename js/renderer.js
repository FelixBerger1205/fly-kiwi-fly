import { COUNTRIES, PHYSICS, GOAL_DISTANCE } from './config.js';
import { getCountryAtDistance } from './world.js';

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function lerpColor(hexA, hexB, t) {
  const c = clamp01(t);
  const a = parseInt(hexA.slice(1), 16);
  const b = parseInt(hexB.slice(1), 16);
  const r = Math.round(lerp((a >> 16) & 255, (b >> 16) & 255, c));
  const g = Math.round(lerp((a >> 8) & 255, (b >> 8) & 255, c));
  const bl = Math.round(lerp(a & 255, b & 255, c));
  return `rgb(${r},${g},${bl})`;
}

// Multi-stop sky color sampling by altitude (meters)
function sampleSkyColors(alt) {
  // Bright daytime -> high sky -> stratosphere -> outer space -> deep cosmos
  if (alt <= PHYSICS.DAY_END_ALT) {
    const t = clamp01(alt / PHYSICS.DAY_END_ALT);
    return {
      top: lerpColor('#1f8bf2', '#1360c7', t),
      mid: lerpColor('#63c5ff', '#3c99eb', t),
      bot: lerpColor('#c9f2ff', '#8ad5ff', t)
    };
  }
  if (alt <= PHYSICS.SPACE_START_ALT) {
    const t = clamp01((alt - PHYSICS.DAY_END_ALT) / (PHYSICS.SPACE_START_ALT - PHYSICS.DAY_END_ALT));
    return {
      top: lerpColor('#1360c7', '#081b4f', t),
      mid: lerpColor('#3c99eb', '#153b85', t),
      bot: lerpColor('#8ad5ff', '#3a78c9', t)
    };
  }
  if (alt <= PHYSICS.OUTER_SPACE_ALT) {
    const t = clamp01((alt - PHYSICS.SPACE_START_ALT) / (PHYSICS.OUTER_SPACE_ALT - PHYSICS.SPACE_START_ALT));
    return {
      top: lerpColor('#081b4f', '#020410', t),
      mid: lerpColor('#153b85', '#060c24', t),
      bot: lerpColor('#3a78c9', '#10214f', t)
    };
  }
  const t = clamp01((alt - PHYSICS.OUTER_SPACE_ALT) / (PHYSICS.DEEP_SPACE_ALT - PHYSICS.OUTER_SPACE_ALT));
  return {
    top: lerpColor('#020410', '#010106', t),
    mid: lerpColor('#060c24', '#040614', t),
    bot: lerpColor('#10214f', '#0a0f29', t)
  };
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.camX = 0;
    this.camY = 20;
    this.zoom = 1;
    this.shake = 0;

    this.particles = [];
    this.popups = [];
    this.time = 0;

    this.resize();
  }

  resize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  resetEffects() {
    this.particles = [];
    this.popups = [];
    this.shake = 0;
  }

  addShake(amount) {
    this.shake = Math.max(this.shake, amount);
  }

  spawnPopup(text, x, y, color = '#ffe04d', scale = 1.0) {
    this.popups.push({
      text,
      x,
      y,
      color,
      scale,
      life: 1.4,
      maxLife: 1.4
    });
  }

  spawnBurst(x, y, count, kind = 'spark') {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 4 + Math.random() * 14;
      let color = '#ffe066';
      let size = 4 + Math.random() * 4;
      let gravity = 8;
      let life = 0.6 + Math.random() * 0.45;

      if (kind === 'smoke') {
        color = 'rgba(245,245,250,0.85)';
        size = 7 + Math.random() * 9;
        gravity = -3;
        life = 0.7 + Math.random() * 0.5;
      } else if (kind === 'feather') {
        color = i % 2 === 0 ? '#8d5524' : '#b8763c';
        size = 5 + Math.random() * 4;
        gravity = 3.5;
        life = 1.0 + Math.random() * 0.6;
      } else if (kind === 'water') {
        color = i % 2 === 0 ? '#ffffff' : '#6fd6ff';
        size = 4 + Math.random() * 5;
        gravity = 18;
        life = 0.7 + Math.random() * 0.4;
      } else if (kind === 'confetti') {
        const cols = ['#ff5252', '#ffd740', '#40c4ff', '#69f0ae', '#ff80ab'];
        color = cols[i % cols.length];
        size = 5 + Math.random() * 4;
        gravity = 4;
        life = 1.3 + Math.random() * 0.7;
      } else if (kind === 'updraft') {
        color = '#80f0ff';
        size = 4 + Math.random() * 4;
        gravity = -10;
      }

      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd + (kind === 'water' ? 8 : 2),
        color,
        size,
        gravity,
        life,
        maxLife: life,
        kind,
        rot: Math.random() * Math.PI * 2
      });
    }
  }

  update(dt, physics) {
    this.time += dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 24);

    if (physics.isBoosting && physics.phase === 'FLYING') {
      const cosA = Math.cos(physics.angle);
      const sinA = Math.sin(physics.angle);
      const bx = physics.x - cosA * 1.9;
      const by = physics.y - sinA * 1.9;
      const isSpaceEngine = physics.upgradeLevels.booster >= 5;

      for (let i = 0; i < 2; i++) {
        this.particles.push({
          x: bx + (Math.random() - 0.5) * 0.6,
          y: by + (Math.random() - 0.5) * 0.6,
          vx: -cosA * (18 + Math.random() * 12) + (Math.random() - 0.5) * 3,
          vy: -sinA * (18 + Math.random() * 12) + (Math.random() - 0.5) * 3,
          color: isSpaceEngine
            ? (i === 0 ? '#4ce8ff' : '#ffffff')
            : (i === 0 ? '#ff7b00' : '#fff066'),
          size: 5 + Math.random() * 5,
          gravity: -1.5,
          life: 0.28 + Math.random() * 0.16,
          maxLife: 0.44,
          kind: 'flame',
          rot: 0
        });
      }
      if (Math.random() < 0.65) {
        this.particles.push({
          x: bx - cosA * 0.9,
          y: by - sinA * 0.9,
          vx: -cosA * 6,
          vy: -sinA * 6 + 1.5,
          color: isSpaceEngine ? 'rgba(180,240,255,0.55)' : 'rgba(240,245,255,0.65)',
          size: 7 + Math.random() * 6,
          gravity: -2,
          life: 0.55,
          maxLife: 0.55,
          kind: 'smoke',
          rot: 0
        });
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy -= p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += dt * 4;
    }

    for (let i = this.popups.length - 1; i >= 0; i--) {
      const pop = this.popups[i];
      pop.life -= dt;
      pop.y += 5.5 * dt;
      if (pop.life <= 0) this.popups.splice(i, 1);
    }

    // Dynamic camera
    const speed = Math.hypot(physics.vx, physics.vy);
    const minDim = Math.min(this.width, this.height);
    const baseZoom = Math.max(0.7, Math.min(1.16, minDim / 410));

    let targetZoom = baseZoom;
    if (physics.phase === 'AIMING') {
      targetZoom = baseZoom * 0.98;
    } else {
      const speedZoom = Math.min(0.30, speed / 230);
      const altZoom = Math.min(0.22, physics.y / 1400);
      targetZoom = baseZoom * Math.max(0.56, 1.0 - speedZoom - altZoom);
    }
    this.zoom += (targetZoom - this.zoom) * Math.min(1, dt * 4.5);

    const lookAheadX = physics.phase === 'AIMING' ? 14 : Math.min(28, Math.max(8, physics.vx * 0.42));
    const targetCamX = physics.x + lookAheadX;
    const minVisibleY = (this.height * 0.25) / (PHYSICS.PIXELS_PER_METER * this.zoom);
    const targetCamY = Math.max(minVisibleY, physics.y + 4);

    this.camX += (targetCamX - this.camX) * Math.min(1, dt * 10);
    this.camY += (targetCamY - this.camY) * Math.min(1, dt * 8);
  }

  worldToScreen(wx, wy) {
    const ppm = PHYSICS.PIXELS_PER_METER * this.zoom;
    const sx = this.width * 0.32 + (wx - this.camX) * ppm;
    const sy = this.height * 0.56 - (wy - this.camY) * ppm;
    return { x: sx, y: sy };
  }

  render(physics, world, isMenuBackdrop = false) {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;

    ctx.save();
    if (this.shake > 0.2) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    }

    const alt = Math.max(0, this.camY);
    const sky = sampleSkyColors(alt);

    // 1) Daytime -> Stratosphere -> Outer Space -> Deep Cosmos Sky Gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
    skyGrad.addColorStop(0, sky.top);
    skyGrad.addColorStop(0.56, sky.mid);
    skyGrad.addColorStop(1, sky.bot);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);

    // 2) Daytime Sun OR Cosmic Stars, Nebulae, Shooting Stars, Planets & Curved Earth!
    this._drawCelestial(ctx, w, h, alt, world);

    // 3) Fluffy Daytime Clouds (fade naturally above 300m)
    const cloudAlpha = 1 - clamp01((alt - 260) / 260);
    if (cloudAlpha > 0.02 && world) {
      this._drawClouds(ctx, world, cloudAlpha);
    }

    // 4) Parallax Country Hills, Landmarks & Ground/Ocean
    this._drawLandscape(ctx, w, h);

    // 5) Starting Cliff & Detailed Launcher in New Zealand
    this._drawCliffAndLauncher(ctx, physics);

    // 6) Space Shuttle Launchpad at Goal (8500m)
    this._drawSpaceShuttlePad(ctx);

    // 7) Hand-Drawn World Pickups
    if (world && !isMenuBackdrop) {
      this._drawWorldItems(ctx, world);
    }

    // 8) Particles
    this._drawParticles(ctx);

    // 9) Aiming guide arc
    if (physics.phase === 'AIMING' && !isMenuBackdrop) {
      this._drawAimGuide(ctx, physics);
    }

    // 10) Speed lines
    const speed = Math.hypot(physics.vx, physics.vy);
    if (speed > 48 && physics.phase === 'FLYING') {
      this._drawSpeedLines(ctx, w, h, Math.min(1, (speed - 48) / 55));
    }

    // 11) Detailed Hand-Drawn Kiwi Bird & All Equipped Gear
    if (!isMenuBackdrop) {
      this._drawKiwi(ctx, physics);
    }

    // 12) Floating Comic Popups
    this._drawPopups(ctx);

    ctx.restore();
  }

  _drawCelestial(ctx, w, h, alt, world) {
    // Daytime warm sun & subtle sunbeams (fades out cleanly above 580m)
    const sunAlpha = 1 - clamp01((alt - 280) / 360);
    if (sunAlpha > 0.02) {
      const sunX = w * 0.83;
      const sunY = h * 0.17 + clamp01(alt / 600) * h * 0.25;
      ctx.save();
      ctx.globalAlpha = sunAlpha;

      // Soft warm daylight halo
      const sunGlow = ctx.createRadialGradient(sunX, sunY, 14, sunX, sunY, 115);
      sunGlow.addColorStop(0, 'rgba(255, 250, 195, 0.96)');
      sunGlow.addColorStop(0.35, 'rgba(255, 232, 120, 0.42)');
      sunGlow.addColorStop(1, 'rgba(255, 224, 90, 0)');
      ctx.fillStyle = sunGlow;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 115, 0, Math.PI * 2);
      ctx.fill();

      // Rotating sun rays
      ctx.save();
      ctx.translate(sunX, sunY);
      ctx.rotate(this.time * 0.12);
      ctx.strokeStyle = 'rgba(255, 245, 165, 0.35)';
      ctx.lineWidth = 4;
      for (let r = 0; r < 12; r++) {
        const a = (r / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 34, Math.sin(a) * 34);
        ctx.lineTo(Math.cos(a) * 54, Math.sin(a) * 54);
        ctx.stroke();
      }
      ctx.restore();

      ctx.fillStyle = '#fff394';
      ctx.beginPath();
      ctx.arc(sunX, sunY, 27, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Deep-Space Subtle Colorful Nebula glow (appears > 1100m)
    const deepAlpha = clamp01((alt - 950) / 900);
    if (deepAlpha > 0.02) {
      ctx.save();
      ctx.globalAlpha = deepAlpha * 0.38;
      const neb1 = ctx.createRadialGradient(w * 0.28, h * 0.32, 20, w * 0.28, h * 0.32, w * 0.42);
      neb1.addColorStop(0, 'rgba(130, 68, 220, 0.55)');
      neb1.addColorStop(0.55, 'rgba(46, 118, 230, 0.22)');
      neb1.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = neb1;
      ctx.fillRect(0, 0, w, h);

      const neb2 = ctx.createRadialGradient(w * 0.76, h * 0.55, 15, w * 0.76, h * 0.55, w * 0.36);
      neb2.addColorStop(0, 'rgba(220, 78, 160, 0.38)');
      neb2.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = neb2;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }

    // Twinkling Stars (fade in smoothly starting at 380m -> full brightness at 1050m+)
    const starAlpha = clamp01((alt - 380) / 620);
    if (starAlpha > 0.02 && world) {
      ctx.save();
      const pxShift = (this.camX * 0.015) % 1;
      const pyShift = (alt * 0.00018) % 1;
      for (const s of world.stars) {
        const tw = 0.55 + 0.45 * Math.sin(this.time * s.speed + s.twinkle);
        const sx = (((s.rx - pxShift) % 1) + 1) % 1 * w;
        const sy = (((s.ry + pyShift) % 1) + 1) % 1 * h * 0.92;
        ctx.globalAlpha = starAlpha * tw;
        ctx.fillStyle = s.tint;
        ctx.beginPath();
        ctx.arc(sx, sy, s.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Shooting stars
      ctx.save();
      for (const st of world.shootingStars) {
        const a = clamp01(st.life / st.maxLife) * starAlpha;
        const sx = st.rx * w;
        const sy = st.ry * h;
        const grad = ctx.createLinearGradient(sx, sy, sx - st.vx * 90, sy - st.vy * 90);
        grad.addColorStop(0, `rgba(255,255,245,${a.toFixed(2)})`);
        grad.addColorStop(1, 'rgba(255,255,245,0)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx - st.vx * 90, sy - st.vy * 90);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Hand-Drawn Cosmic Planets & Satellite as you climb higher into Space!
    if (alt > 580) {
      this._drawCosmicBodies(ctx, w, h, alt);
    }

    // Curved Blue Earth Atmosphere Horizon below when in Outer Space!
    const earthAlpha = clamp01((alt - 680) / 520);
    if (earthAlpha > 0.02) {
      ctx.save();
      ctx.globalAlpha = earthAlpha * 0.85;
      const radius = Math.max(w, h) * 1.45;
      const centerY = h + radius - Math.max(18, Math.min(95, 115 - (alt - 680) * 0.025));

      const haloGrad = ctx.createRadialGradient(w * 0.5, centerY, radius - 26, w * 0.5, centerY, radius + 34);
      haloGrad.addColorStop(0, 'rgba(18, 95, 200, 0.9)');
      haloGrad.addColorStop(0.55, 'rgba(84, 198, 255, 0.55)');
      haloGrad.addColorStop(1, 'rgba(84, 198, 255, 0)');
      ctx.fillStyle = haloGrad;
      ctx.beginPath();
      ctx.arc(w * 0.5, centerY, radius + 34, Math.PI * 1.1, Math.PI * 1.9);
      ctx.fill();
      ctx.restore();
    }
  }

  _drawCosmicBodies(ctx, w, h, alt) {
    // Each celestial body lives at its own parallax altitude band so climbing higher reveals new worlds!
    const parallaxX = this.camX * 0.035;

    // 1) Detailed Cratered Moon (appears ~650m - 1900m)
    const moonY = h * 0.34 + (alt - 950) * 0.24;
    if (moonY > -90 && moonY < h + 110) {
      const mx = (((w * 0.22 - parallaxX * 0.7) % (w + 180)) + (w + 180)) % (w + 180) - 90;
      const alpha = clamp01((alt - 600) / 320);
      ctx.save();
      ctx.globalAlpha = alpha;
      const grad = ctx.createRadialGradient(mx - 10, moonY - 10, 6, mx, moonY, 34);
      grad.addColorStop(0, '#fcfbe8');
      grad.addColorStop(0.7, '#d8d5bd');
      grad.addColorStop(1, '#9e9b85');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(mx, moonY, 34, 0, Math.PI * 2);
      ctx.fill();
      // Craters
      ctx.fillStyle = 'rgba(110, 108, 92, 0.35)';
      ctx.beginPath(); ctx.arc(mx - 11, moonY - 6, 7, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(mx + 10, moonY + 9, 9, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(mx + 6, moonY - 13, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(mx - 14, moonY + 13, 4, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // 2) Orbiting Satellite (~850m - 2200m)
    const satY = h * 0.28 + (alt - 1150) * 0.28;
    if (satY > -60 && satY < h + 60) {
      const sx = (((w * 0.74 - parallaxX * 1.4 - this.time * 12) % (w + 140)) + (w + 140)) % (w + 140) - 70;
      const alpha = clamp01((alt - 750) / 300);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(sx, satY);
      ctx.rotate(-0.22);
      // Solar panels
      ctx.fillStyle = '#1e88e5';
      ctx.strokeStyle = '#b3e5fc';
      ctx.lineWidth = 1.4;
      ctx.fillRect(-34, -6, 22, 12); ctx.strokeRect(-34, -6, 22, 12);
      ctx.fillRect(12, -6, 22, 12); ctx.strokeRect(12, -6, 22, 12);
      // Gold foil body
      ctx.fillStyle = '#f5b041';
      ctx.strokeStyle = '#2c1810';
      ctx.lineWidth = 1.8;
      ctx.fillRect(-10, -8, 20, 16); ctx.strokeRect(-10, -8, 20, 16);
      // Dish & blinking beacon
      ctx.strokeStyle = '#dfe6e9';
      ctx.beginPath(); ctx.arc(0, 13, 7, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
      if (Math.sin(this.time * 6) > 0) {
        ctx.fillStyle = '#ff5252';
        ctx.beginPath(); ctx.arc(0, -11, 2.5, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    // 3) Mars (rusty red planet with polar ice cap, ~1100m - 2900m)
    const marsY = h * 0.30 + (alt - 1450) * 0.22;
    if (marsY > -100 && marsY < h + 100) {
      const mx = (((w * 0.78 - parallaxX * 0.55) % (w + 200)) + (w + 200)) % (w + 200) - 100;
      const alpha = clamp01((alt - 950) / 350);
      ctx.save();
      ctx.globalAlpha = alpha;
      const grad = ctx.createRadialGradient(mx - 10, marsY - 10, 4, mx, marsY, 28);
      grad.addColorStop(0, '#ff8a5b');
      grad.addColorStop(0.65, '#c94a29');
      grad.addColorStop(1, '#6e2011');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(mx, marsY, 28, 0, Math.PI * 2); ctx.fill();
      // Darker surface basins
      ctx.fillStyle = 'rgba(95, 25, 12, 0.35)';
      ctx.beginPath(); ctx.ellipse(mx - 6, marsY + 4, 11, 5, 0.25, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(mx + 9, marsY - 6, 8, 4, -0.3, 0, Math.PI * 2); ctx.fill();
      // Polar ice cap
      ctx.fillStyle = 'rgba(255, 250, 245, 0.78)';
      ctx.beginPath(); ctx.ellipse(mx, marsY - 24, 10, 3.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // 4) Saturn with iconic multi-band rings (~1500m - 3800m)
    const saturnY = h * 0.28 + (alt - 1950) * 0.18;
    if (saturnY > -120 && saturnY < h + 120) {
      const sx = (((w * 0.30 - parallaxX * 0.4) % (w + 260)) + (w + 260)) % (w + 260) - 130;
      const alpha = clamp01((alt - 1350) / 400);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(sx, saturnY);
      ctx.rotate(-0.26);
      // Back rings
      ctx.strokeStyle = 'rgba(245, 212, 145, 0.75)';
      ctx.lineWidth = 8;
      ctx.beginPath(); ctx.ellipse(0, 0, 68, 17, 0, Math.PI, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(195, 155, 95, 0.55)';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.ellipse(0, 0, 56, 13.5, 0, Math.PI, Math.PI * 2); ctx.stroke();
      // Planet body
      const grad = ctx.createRadialGradient(-10, -10, 6, 0, 0, 34);
      grad.addColorStop(0, '#ffe4a8');
      grad.addColorStop(0.65, '#d9a452');
      grad.addColorStop(1, '#7d5220');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(0, 0, 34, 0, Math.PI * 2); ctx.fill();
      // Subtle atmospheric bands
      ctx.fillStyle = 'rgba(140, 88, 30, 0.22)';
      ctx.fillRect(-32, -8, 64, 5);
      ctx.fillRect(-31, 6, 62, 6);
      // Front rings
      ctx.strokeStyle = 'rgba(255, 226, 162, 0.88)';
      ctx.lineWidth = 8;
      ctx.beginPath(); ctx.ellipse(0, 0, 68, 17, 0, 0, Math.PI); ctx.stroke();
      ctx.strokeStyle = 'rgba(195, 155, 95, 0.6)';
      ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.ellipse(0, 0, 56, 13.5, 0, 0, Math.PI); ctx.stroke();
      ctx.restore();
    }

    // 5) Jupiter with swirling bands & Great Red Spot (~2100m+)
    const jupY = h * 0.26 + (alt - 2650) * 0.16;
    if (jupY > -130 && jupY < h + 130) {
      const jx = (((w * 0.72 - parallaxX * 0.35) % (w + 260)) + (w + 260)) % (w + 260) - 130;
      const alpha = clamp01((alt - 1950) / 450);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.save();
      ctx.beginPath(); ctx.arc(jx, jupY, 44, 0, Math.PI * 2); ctx.clip();
      const grad = ctx.createLinearGradient(jx, jupY - 44, jx, jupY + 44);
      grad.addColorStop(0, '#c89b6e');
      grad.addColorStop(0.22, '#f2dec0');
      grad.addColorStop(0.42, '#c97948');
      grad.addColorStop(0.62, '#edd4b2');
      grad.addColorStop(0.82, '#b8683a');
      grad.addColorStop(1, '#7a4526');
      ctx.fillStyle = grad;
      ctx.fillRect(jx - 46, jupY - 46, 92, 92);
      // Great Red Spot
      ctx.fillStyle = '#c8422b';
      ctx.beginPath(); ctx.ellipse(jx + 12, jupY + 12, 12, 7, -0.1, 0, Math.PI * 2); ctx.fill();
      // Terminator shadow
      const sh = ctx.createRadialGradient(jx - 16, jupY - 14, 10, jx, jupY, 48);
      sh.addColorStop(0, 'rgba(255,255,255,0.12)');
      sh.addColorStop(0.75, 'rgba(0,0,0,0)');
      sh.addColorStop(1, 'rgba(0,0,20,0.52)');
      ctx.fillStyle = sh;
      ctx.fillRect(jx - 46, jupY - 46, 92, 92);
      ctx.restore();
      ctx.restore();
    }

    // 6) Neptune (ice-blue giant, deep space ~3000m+)
    const nepY = h * 0.25 + (alt - 3400) * 0.14;
    if (nepY > -100 && nepY < h + 100) {
      const nx = (((w * 0.24 - parallaxX * 0.3) % (w + 220)) + (w + 220)) % (w + 220) - 110;
      const alpha = clamp01((alt - 2750) / 450);
      ctx.save();
      ctx.globalAlpha = alpha;
      const grad = ctx.createRadialGradient(nx - 9, nepY - 9, 4, nx, nepY, 30);
      grad.addColorStop(0, '#6ed8ff');
      grad.addColorStop(0.65, '#1e6fd9');
      grad.addColorStop(1, '#0c2766');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(nx, nepY, 30, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(180, 235, 255, 0.4)';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.ellipse(nx, nepY, 44, 9, 0.2, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
  }

  _drawClouds(ctx, world, alpha) {
    ctx.save();
    for (const c of world.clouds) {
      const p = this.worldToScreen(c.x, c.y);
      if (p.x < -160 || p.x > this.width + 160 || p.y < -90 || p.y > this.height + 90) continue;
      const r = 19 * c.scale * this.zoom;
      ctx.globalAlpha = clamp01(alpha * 0.92);
      // Soft cloud underside shadow
      ctx.fillStyle = '#d6efff';
      ctx.beginPath();
      ctx.arc(p.x, p.y + 4 * this.zoom, r, 0, Math.PI * 2);
      ctx.arc(p.x + r * 0.9, p.y + 2 * this.zoom, r * 1.15, 0, Math.PI * 2);
      ctx.arc(p.x + r * 1.85, p.y + 4 * this.zoom, r * 0.9, 0, Math.PI * 2);
      ctx.fill();
      // Bright sunlit top puffs
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.arc(p.x + r * 0.85, p.y - r * 0.28, r * 1.16, 0, Math.PI * 2);
      ctx.arc(p.x + r * 1.85, p.y, r * 0.92, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawLandscape(ctx, w, h) {
    const groundPt = this.worldToScreen(this.camX, 0);
    const groundY = groundPt.y;
    if (groundY > h + 280) return;

    const country = getCountryAtDistance(Math.max(0, this.camX));

    ctx.save();
    // Distant Parallax Hills
    ctx.fillStyle = country.hillFar;
    ctx.beginPath();
    ctx.moveTo(0, h + 10);
    const farOffset = this.camX * 0.18;
    for (let sx = -40; sx <= w + 60; sx += 40) {
      const worldSample = (sx / 90) + farOffset * 0.08;
      const hillH = (Math.sin(worldSample * 0.7) * 34 + Math.cos(worldSample * 1.3) * 20 + 62) * this.zoom;
      ctx.lineTo(sx, groundY - hillH);
    }
    ctx.lineTo(w + 60, h + 10);
    ctx.closePath();
    ctx.fill();

    // Country Landmarks
    this._drawCountryLandmarks(ctx, groundY, country);

    // Near Parallax Hills
    ctx.fillStyle = country.hillNear;
    ctx.beginPath();
    ctx.moveTo(0, h + 10);
    const nearOffset = this.camX * 0.38;
    for (let sx = -30; sx <= w + 50; sx += 30) {
      const worldSample = (sx / 70) + nearOffset * 0.09;
      const hillH = (Math.sin(worldSample * 0.9 + 1.2) * 20 + Math.cos(worldSample * 1.9) * 10 + 30) * this.zoom;
      ctx.lineTo(sx, groundY - hillH);
    }
    ctx.lineTo(w + 50, h + 10);
    ctx.closePath();
    ctx.fill();

    // Ground / Ocean Surface segmented per country
    const ppm = PHYSICS.PIXELS_PER_METER * this.zoom;
    const minWorldX = this.camX - (w * 0.5) / ppm - 40;
    const maxWorldX = this.camX + (w * 0.85) / ppm + 40;

    for (let i = 0; i < COUNTRIES.length; i++) {
      const c = COUNTRIES[i];
      const segStart = i === 0 ? -120 : c.startDist;
      const segEnd = i < COUNTRIES.length - 1 ? COUNTRIES[i + 1].startDist : 999999;
      if (segEnd < minWorldX || segStart > maxWorldX) continue;

      const x1 = Math.max(0, this.worldToScreen(segStart, 0).x);
      const x2 = Math.min(w, this.worldToScreen(segEnd, 0).x);
      if (x2 <= x1) continue;

      const grad = ctx.createLinearGradient(0, groundY, 0, Math.max(groundY + 120, h));
      grad.addColorStop(0, c.groundTop);
      grad.addColorStop(1, c.groundDark);
      ctx.fillStyle = grad;
      ctx.fillRect(x1 - 1, groundY, x2 - x1 + 2, h - groundY + 30);

      if (c.water) {
        ctx.strokeStyle = 'rgba(255,255,255,0.68)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (let wx = x1; wx <= x2; wx += 14) {
          const wy = groundY + Math.sin(wx * 0.06 + this.time * 4) * 3;
          if (wx === x1) ctx.moveTo(wx, wy);
          else ctx.lineTo(wx, wy);
        }
        ctx.stroke();
      } else {
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.fillRect(x1 - 1, groundY, x2 - x1 + 2, 5);
      }

      // Hand-painted wooden Country Border Signpost (no emojis!)
      if (i > 0 && segStart >= minWorldX && segStart <= maxWorldX) {
        const sp = this.worldToScreen(segStart, 0);
        const z = this.zoom;
        ctx.fillStyle = '#5d3a1a';
        ctx.fillRect(sp.x - 3 * z, sp.y - 56 * z, 6 * z, 56 * z);
        ctx.fillStyle = '#fff7d6';
        ctx.strokeStyle = '#2c1810';
        ctx.lineWidth = 2.5;
        const bw = 114 * z;
        const bh = 28 * z;
        ctx.beginPath();
        ctx.roundRect(sp.x - bw / 2, sp.y - 70 * z, bw, bh, 6);
        ctx.fill();
        ctx.stroke();

        // Painted mini flag badge on left of sign
        this._drawMiniFlag(ctx, sp.x - bw / 2 + 8 * z, sp.y - 63 * z, 18 * z, 13 * z, c.id);

        ctx.fillStyle = '#2c1810';
        ctx.font = `900 ${Math.max(10, Math.round(11 * z))}px system-ui, sans-serif`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(c.name.toUpperCase(), sp.x - bw / 2 + 31 * z, sp.y - 56 * z);
      }
    }

    // Distance ruler posts every 100m
    const firstMark = Math.max(100, Math.floor(minWorldX / 100) * 100);
    ctx.font = `800 ${Math.max(9, Math.round(10 * this.zoom))}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    for (let m = firstMark; m <= maxWorldX; m += 100) {
      if (m <= 0) continue;
      const p = this.worldToScreen(m, 0);
      ctx.fillStyle = 'rgba(255,255,255,0.78)';
      ctx.fillRect(p.x - 1, p.y, 2, 10);
      ctx.fillText(`${m}m`, p.x, p.y + 22);
    }

    ctx.restore();
  }

  _drawMiniFlag(ctx, x, y, w, h, countryId) {
    ctx.save();
    ctx.fillStyle = '#1565c0';
    if (countryId === 'japan') ctx.fillStyle = '#ffffff';
    else if (countryId === 'pacific') ctx.fillStyle = '#29b6f6';
    else if (countryId === 'atlantic') ctx.fillStyle = '#0277bd';
    else if (countryId === 'newyork') ctx.fillStyle = '#d32f2f';
    else if (countryId === 'spacecenter') ctx.fillStyle = '#0d1b3e';
    ctx.fillRect(x, y, w, h);

    if (countryId === 'japan') {
      ctx.fillStyle = '#d32f2f';
      ctx.beginPath(); ctx.arc(x + w * 0.5, y + h * 0.5, h * 0.32, 0, Math.PI * 2); ctx.fill();
    } else if (countryId === 'newyork') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x, y + h * 0.25, w, h * 0.16);
      ctx.fillRect(x, y + h * 0.62, w, h * 0.16);
      ctx.fillStyle = '#1565c0';
      ctx.fillRect(x, y, w * 0.45, h * 0.55);
    } else if (countryId === 'europe') {
      ctx.strokeStyle = '#ffd54f';
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(x + w * 0.5, y + h * 0.5, h * 0.3, 0, Math.PI * 2); ctx.stroke();
    } else if (countryId === 'spacecenter') {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(x + w * 0.5, y + 2);
      ctx.lineTo(x + w * 0.72, y + h - 2);
      ctx.lineTo(x + w * 0.28, y + h - 2);
      ctx.closePath();
      ctx.fill();
    } else if (countryId === 'nz' || countryId === 'australia') {
      ctx.fillStyle = '#e53935';
      ctx.fillRect(x + w * 0.18, y, w * 0.12, h * 0.52);
      ctx.fillRect(x, y + h * 0.2, w * 0.46, h * 0.14);
      ctx.fillStyle = countryId === 'nz' ? '#ff5252' : '#ffffff';
      ctx.fillRect(x + w * 0.72, y + h * 0.28, 2, 2);
      ctx.fillRect(x + w * 0.72, y + h * 0.66, 2, 2);
    }
    ctx.strokeStyle = '#2c1810';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(x, y, w, h);
    ctx.restore();
  }

  _drawCountryLandmarks(ctx, groundY, country) {
    const z = this.zoom;
    ctx.save();
    const spacing = 420;
    const parallax = this.camX * 2.2;
    const offset = -((parallax % spacing) + spacing) % spacing;

    for (let x = offset - 100; x < this.width + 250; x += spacing) {
      if (country.landmark === 'nz') {
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.beginPath();
        ctx.arc(x, groundY - 26 * z, 7 * z, 0, Math.PI * 2);
        ctx.arc(x + 7 * z, groundY - 27 * z, 6 * z, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#333';
        ctx.beginPath();
        ctx.arc(x + 12 * z, groundY - 27 * z, 3.5 * z, 0, Math.PI * 2);
        ctx.fill();
      } else if (country.landmark === 'pacific') {
        ctx.fillStyle = '#e8c474';
        ctx.beginPath(); ctx.arc(x, groundY - 12 * z, 28 * z, Math.PI, 0); ctx.fill();
        ctx.strokeStyle = '#754c24';
        ctx.lineWidth = 4 * z;
        ctx.beginPath();
        ctx.moveTo(x, groundY - 24 * z);
        ctx.quadraticCurveTo(x + 8 * z, groundY - 52 * z, x + 16 * z, groundY - 68 * z);
        ctx.stroke();
        ctx.fillStyle = '#3a9b43';
        for (let a = -2; a <= 2; a++) {
          ctx.beginPath();
          ctx.ellipse(x + 16 * z + a * 9 * z, groundY - 68 * z + Math.abs(a) * 3 * z, 12 * z, 4 * z, a * 0.4, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (country.landmark === 'australia') {
        ctx.fillStyle = 'rgba(255,248,235,0.72)';
        ctx.beginPath();
        ctx.moveTo(x, groundY - 28 * z);
        ctx.quadraticCurveTo(x + 14 * z, groundY - 82 * z, x + 36 * z, groundY - 28 * z);
        ctx.quadraticCurveTo(x + 50 * z, groundY - 94 * z, x + 76 * z, groundY - 28 * z);
        ctx.quadraticCurveTo(x + 88 * z, groundY - 68 * z, x + 104 * z, groundY - 28 * z);
        ctx.closePath();
        ctx.fill();
      } else if (country.landmark === 'japan') {
        ctx.fillStyle = 'rgba(65, 86, 130, 0.58)';
        ctx.beginPath();
        ctx.moveTo(x - 65 * z, groundY - 22 * z);
        ctx.lineTo(x - 14 * z, groundY - 115 * z);
        ctx.lineTo(x + 14 * z, groundY - 115 * z);
        ctx.lineTo(x + 65 * z, groundY - 22 * z);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.88)';
        ctx.beginPath();
        ctx.moveTo(x - 24 * z, groundY - 92 * z);
        ctx.lineTo(x - 14 * z, groundY - 115 * z);
        ctx.lineTo(x + 14 * z, groundY - 115 * z);
        ctx.lineTo(x + 24 * z, groundY - 92 * z);
        ctx.lineTo(x + 10 * z, groundY - 84 * z);
        ctx.lineTo(x, groundY - 94 * z);
        ctx.lineTo(x - 10 * z, groundY - 84 * z);
        ctx.closePath();
        ctx.fill();
      } else if (country.landmark === 'europe') {
        ctx.fillStyle = 'rgba(55, 65, 82, 0.58)';
        ctx.beginPath();
        ctx.moveTo(x - 26 * z, groundY - 24 * z);
        ctx.quadraticCurveTo(x - 6 * z, groundY - 75 * z, x - 3 * z, groundY - 132 * z);
        ctx.lineTo(x + 3 * z, groundY - 132 * z);
        ctx.quadraticCurveTo(x + 6 * z, groundY - 75 * z, x + 26 * z, groundY - 24 * z);
        ctx.lineTo(x + 12 * z, groundY - 24 * z);
        ctx.quadraticCurveTo(x, groundY - 54 * z, x - 12 * z, groundY - 24 * z);
        ctx.closePath();
        ctx.fill();
      } else if (country.landmark === 'newyork') {
        ctx.fillStyle = 'rgba(42, 58, 82, 0.76)';
        ctx.fillRect(x - 45 * z, groundY - 98 * z, 22 * z, 80 * z);
        ctx.fillRect(x - 18 * z, groundY - 130 * z, 28 * z, 112 * z);
        ctx.fillRect(x - 7 * z, groundY - 156 * z, 6 * z, 28 * z);
        ctx.fillRect(x + 18 * z, groundY - 88 * z, 26 * z, 70 * z);
        ctx.fillStyle = 'rgba(255, 232, 130, 0.7)';
        for (let wy = 0; wy < 5; wy++) {
          ctx.fillRect(x - 12 * z, groundY - 120 * z + wy * 16 * z, 5 * z, 7 * z);
          ctx.fillRect(x - 2 * z, groundY - 120 * z + wy * 16 * z, 5 * z, 7 * z);
        }
        const lx = x + 78 * z;
        ctx.fillStyle = '#5eb8a2';
        ctx.fillRect(lx - 10 * z, groundY - 46 * z, 20 * z, 28 * z);
        ctx.beginPath();
        ctx.moveTo(lx - 9 * z, groundY - 46 * z);
        ctx.lineTo(lx - 4 * z, groundY - 90 * z);
        ctx.lineTo(lx + 4 * z, groundY - 90 * z);
        ctx.lineTo(lx + 9 * z, groundY - 46 * z);
        ctx.fill();
        ctx.beginPath(); ctx.arc(lx, groundY - 95 * z, 5.5 * z, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#5eb8a2';
        ctx.lineWidth = 3 * z;
        ctx.beginPath();
        ctx.moveTo(lx + 4 * z, groundY - 84 * z);
        ctx.lineTo(lx + 11 * z, groundY - 112 * z);
        ctx.stroke();
        ctx.fillStyle = '#ffbe2e';
        ctx.beginPath(); ctx.arc(lx + 11 * z, groundY - 116 * z, 4 * z, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
  }

  _drawCliffAndLauncher(ctx, physics) {
    const cliffH = physics.cliffTier.height;
    const topRight = this.worldToScreen(0, cliffH);
    const botRight = this.worldToScreen(0, 0);
    const topLeft = this.worldToScreen(-45, cliffH);

    if (topRight.x < -120) return;

    const z = this.zoom;
    ctx.save();
    // Detailed Layered Rocky Cliff
    const cliffGrad = ctx.createLinearGradient(topLeft.x, topRight.y, topRight.x, botRight.y);
    cliffGrad.addColorStop(0, '#967658');
    cliffGrad.addColorStop(0.5, '#785a3e');
    cliffGrad.addColorStop(1, '#4f3926');
    ctx.fillStyle = cliffGrad;
    ctx.beginPath();
    ctx.moveTo(topLeft.x, botRight.y + 40);
    ctx.lineTo(topLeft.x, topRight.y);
    ctx.lineTo(topRight.x, topRight.y);
    ctx.lineTo(topRight.x + 14 * z, botRight.y + 40);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#2c1810';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Rock strata lines
    ctx.strokeStyle = 'rgba(44, 24, 16, 0.25)';
    ctx.lineWidth = 2;
    for (let sy = 24 * z; sy < botRight.y - topRight.y; sy += 28 * z) {
      ctx.beginPath();
      ctx.moveTo(topLeft.x, topRight.y + sy);
      ctx.lineTo(topRight.x + sy * 0.08, topRight.y + sy + 4 * z);
      ctx.stroke();
    }

    // Lush Grass Cap + overhang tufts
    ctx.fillStyle = '#56b349';
    ctx.fillRect(topLeft.x, topRight.y - 4 * z, topRight.x - topLeft.x + 2, 13 * z);
    ctx.fillStyle = '#3c8532';
    ctx.fillRect(topLeft.x, topRight.y + 6 * z, topRight.x - topLeft.x + 2, 4 * z);

    // Draw Detailed Equipped Launcher!
    const lx = topRight.x - 16 * z;
    const ly = topRight.y;
    const lv = physics.upgradeLevels.launcher;

    if (lv === 1) {
      // Illustrated Springboard (bolted base + steel coil + wood plank)
      ctx.fillStyle = '#546e7a';
      ctx.fillRect(lx - 22 * z, ly - 5 * z, 28 * z, 5 * z);
      ctx.strokeStyle = '#ffd54f';
      ctx.lineWidth = 3 * z;
      ctx.beginPath();
      ctx.moveTo(lx + 4 * z, ly - 2 * z);
      ctx.lineTo(lx + 10 * z, ly - 6 * z);
      ctx.lineTo(lx + 2 * z, ly - 10 * z);
      ctx.lineTo(lx + 8 * z, ly - 14 * z);
      ctx.stroke();
      ctx.fillStyle = '#b07239';
      ctx.strokeStyle = '#2c1810';
      ctx.lineWidth = 2.2 * z;
      ctx.beginPath();
      ctx.roundRect(lx - 22 * z, ly - 17 * z, 40 * z, 6 * z, 2 * z);
      ctx.fill(); ctx.stroke();
    } else if (lv === 2) {
      // Illustrated Striped Trampoline
      ctx.strokeStyle = '#37474f';
      ctx.lineWidth = 3.5 * z;
      ctx.beginPath();
      ctx.moveTo(lx - 18 * z, ly); ctx.lineTo(lx - 16 * z, ly - 15 * z);
      ctx.moveTo(lx + 18 * z, ly); ctx.lineTo(lx + 16 * z, ly - 15 * z);
      ctx.stroke();
      ctx.fillStyle = '#e53935';
      ctx.strokeStyle = '#2c1810';
      ctx.lineWidth = 2.4 * z;
      ctx.beginPath();
      ctx.roundRect(lx - 22 * z, ly - 19 * z, 44 * z, 7 * z, 3 * z);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffd54f';
      ctx.fillRect(lx - 10 * z, ly - 18 * z, 20 * z, 5 * z);
    } else if (lv === 3) {
      // Giant Wood-Grain Slingshot with Leather Pouch
      ctx.strokeStyle = '#2c1810';
      ctx.lineWidth = 10 * z;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(lx, ly); ctx.lineTo(lx, ly - 18 * z);
      ctx.lineTo(lx - 11 * z, ly - 38 * z);
      ctx.moveTo(lx, ly - 18 * z); ctx.lineTo(lx + 11 * z, ly - 38 * z);
      ctx.stroke();
      ctx.strokeStyle = '#8b5a2b';
      ctx.lineWidth = 6 * z;
      ctx.stroke();
      // Stretched rubber bands
      ctx.strokeStyle = '#e53935';
      ctx.lineWidth = 3.2 * z;
      ctx.beginPath();
      ctx.moveTo(lx - 11 * z, ly - 35 * z);
      ctx.lineTo(lx - 22 * z, ly - 24 * z);
      ctx.lineTo(lx + 11 * z, ly - 35 * z);
      ctx.stroke();
    } else if (lv === 4) {
      // Medieval Timber Catapult with Spoked Wheels & Spoon
      ctx.fillStyle = '#7a4b21';
      ctx.strokeStyle = '#2c1810';
      ctx.lineWidth = 2.4 * z;
      ctx.beginPath();
      ctx.roundRect(lx - 26 * z, ly - 13 * z, 48 * z, 11 * z, 3 * z);
      ctx.fill(); ctx.stroke();
      // Throwing arm
      ctx.strokeStyle = '#8d5524';
      ctx.lineWidth = 6.5 * z;
      ctx.beginPath();
      ctx.moveTo(lx + 4 * z, ly - 11 * z);
      ctx.lineTo(lx - 24 * z, ly - 36 * z);
      ctx.stroke();
      // Spoon cup
      ctx.fillStyle = '#5d3a1a';
      ctx.beginPath();
      ctx.arc(lx - 26 * z, ly - 36 * z, 8 * z, 0, Math.PI);
      ctx.fill(); ctx.stroke();
      // Spoked wheels
      for (const wx of [lx - 15 * z, lx + 12 * z]) {
        ctx.fillStyle = '#8b5a2b';
        ctx.beginPath(); ctx.arc(wx, ly - 2 * z, 8.5 * z, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ffd54f';
        ctx.beginPath(); ctx.arc(wx, ly - 2 * z, 2.5 * z, 0, Math.PI * 2); ctx.fill();
      }
    } else if (lv >= 5) {
      // Detailed Cast-Iron MEGA CANNON with brass rings, carriage & sizzling fuse!
      ctx.save();
      ctx.translate(lx, ly - 16 * z);
      ctx.rotate(-physics.aimAngle);
      // Barrel shadow & metallic gradient
      const barGrad = ctx.createLinearGradient(0, -14 * z, 0, 14 * z);
      barGrad.addColorStop(0, '#546e7a');
      barGrad.addColorStop(0.35, '#2c3e50');
      barGrad.addColorStop(1, '#1a252f');
      ctx.fillStyle = barGrad;
      ctx.strokeStyle = '#111';
      ctx.lineWidth = 2.8 * z;
      ctx.beginPath();
      ctx.moveTo(-22 * z, -12 * z);
      ctx.lineTo(34 * z, -10 * z);
      ctx.lineTo(36 * z, -13 * z);
      ctx.lineTo(40 * z, -13 * z);
      ctx.lineTo(40 * z, 13 * z);
      ctx.lineTo(36 * z, 13 * z);
      ctx.lineTo(34 * z, 10 * z);
      ctx.lineTo(-22 * z, 12 * z);
      ctx.quadraticCurveTo(-30 * z, 0, -22 * z, -12 * z);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Brass reinforcement bands
      ctx.fillStyle = '#f1c40f';
      ctx.fillRect(14 * z, -11.5 * z, 6 * z, 23 * z);
      ctx.fillRect(-10 * z, -12 * z, 5 * z, 24 * z);
      // Sizzling fuse on back
      ctx.strokeStyle = '#d7ccc8';
      ctx.lineWidth = 2.5 * z;
      ctx.beginPath();
      ctx.moveTo(-26 * z, -4 * z);
      ctx.quadraticCurveTo(-35 * z, -12 * z, -38 * z, -6 * z);
      ctx.stroke();
      // Fuse spark
      const spk = 4 + Math.sin(this.time * 28) * 2;
      ctx.fillStyle = '#ffab00';
      ctx.beginPath(); ctx.arc(-38 * z, -6 * z, spk * z, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff59d';
      ctx.beginPath(); ctx.arc(-38 * z, -6 * z, (spk * 0.5) * z, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      // Heavy wooden spoked cannon wheel
      ctx.fillStyle = '#8b5a2b';
      ctx.strokeStyle = '#2c1810';
      ctx.lineWidth = 3 * z;
      ctx.beginPath(); ctx.arc(lx - 4 * z, ly - 8 * z, 12 * z, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffd54f';
      ctx.beginPath(); ctx.arc(lx - 4 * z, ly - 8 * z, 4 * z, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }

    ctx.restore();
  }

  _drawSpaceShuttlePad(ctx) {
    const pad = this.worldToScreen(GOAL_DISTANCE, 0);
    if (pad.x < -200 || pad.x > this.width + 250) return;

    const z = this.zoom;
    ctx.save();

    // Launch Tower
    ctx.strokeStyle = '#c0392b';
    ctx.lineWidth = 3.5 * z;
    ctx.strokeRect(pad.x - 52 * z, pad.y - 165 * z, 24 * z, 165 * z);
    for (let y = 0; y < 160; y += 26) {
      ctx.beginPath();
      ctx.moveTo(pad.x - 52 * z, pad.y - y * z);
      ctx.lineTo(pad.x - 28 * z, pad.y - (y + 26) * z);
      ctx.stroke();
    }

    // Orange external tank
    ctx.fillStyle = '#e67e22';
    ctx.strokeStyle = '#2c1810';
    ctx.lineWidth = 2.5 * z;
    ctx.beginPath();
    ctx.roundRect(pad.x - 14 * z, pad.y - 148 * z, 24 * z, 134 * z, [14 * z, 14 * z, 4 * z, 4 * z]);
    ctx.fill(); ctx.stroke();

    // White Solid Rocket Boosters
    ctx.fillStyle = '#ecf0f1';
    ctx.beginPath();
    ctx.roundRect(pad.x - 24 * z, pad.y - 126 * z, 9 * z, 114 * z, 4 * z);
    ctx.roundRect(pad.x + 12 * z, pad.y - 126 * z, 9 * z, 114 * z, 4 * z);
    ctx.fill(); ctx.stroke();

    // White Space Shuttle Orbiter
    ctx.fillStyle = '#f8f9fa';
    ctx.beginPath();
    ctx.moveTo(pad.x + 8 * z, pad.y - 132 * z);
    ctx.lineTo(pad.x + 26 * z, pad.y - 84 * z);
    ctx.lineTo(pad.x + 44 * z, pad.y - 24 * z);
    ctx.lineTo(pad.x - 24 * z, pad.y - 24 * z);
    ctx.lineTo(pad.x - 6 * z, pad.y - 84 * z);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Black thermal nose & cockpit
    ctx.fillStyle = '#1e272e';
    ctx.beginPath(); ctx.arc(pad.x + 8 * z, pad.y - 102 * z, 6 * z, 0, Math.PI * 2); ctx.fill();

    // Glowing beacon
    const pulse = 0.5 + 0.5 * Math.sin(this.time * 5);
    ctx.fillStyle = `rgba(255, 224, 70, ${0.3 + pulse * 0.45})`;
    ctx.beginPath(); ctx.arc(pad.x + 8 * z, pad.y - 168 * z, 18 * z, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#2c1810';
    ctx.lineWidth = 3;
    ctx.font = `900 ${Math.max(11, Math.round(13 * z))}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.strokeText('SPACE SHUTTLE ZIEL', pad.x + 8 * z, pad.y - 188 * z);
    ctx.fillText('SPACE SHUTTLE ZIEL', pad.x + 8 * z, pad.y - 188 * z);

    ctx.restore();
  }

  _drawAimGuide(ctx, physics) {
    const p = this.worldToScreen(0.4, physics.cliffTier.height + 1.2);
    const len = (55 + physics.aimPower * 65) * this.zoom;
    const dx = Math.cos(physics.aimAngle);
    const dy = -Math.sin(physics.aimAngle);

    ctx.save();
    for (let i = 1; i <= 7; i++) {
      const t = i / 7;
      const gx = p.x + dx * len * t;
      const gy = p.y + dy * len * t + t * t * 18 * this.zoom;
      ctx.fillStyle = `rgba(255, 240, 90, ${(1 - t * 0.65).toFixed(2)})`;
      ctx.strokeStyle = '#2c1810';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(gx, gy, (7 - t * 3) * this.zoom, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    const barX = p.x - 54 * this.zoom;
    const barY = p.y - 46 * this.zoom;
    const barW = 13 * this.zoom;
    const barH = 70 * this.zoom;
    const normPow = (physics.aimPower - 0.78) / 0.22;

    ctx.fillStyle = 'rgba(0,0,0,0.58)';
    ctx.beginPath(); ctx.roundRect(barX, barY, barW, barH, 6); ctx.fill();

    const fillH = Math.max(6, barH * normPow);
    const powColor = normPow > 0.75 ? '#2ecc71' : normPow > 0.4 ? '#f1c40f' : '#e74c3c';
    ctx.fillStyle = powColor;
    ctx.beginPath(); ctx.roundRect(barX + 2, barY + barH - fillH + 2, barW - 4, fillH - 4, 4); ctx.fill();

    ctx.restore();
  }

  _drawWorldItems(ctx, world) {
    const z = this.zoom;
    ctx.save();
    for (const it of world.items) {
      if (it.collected) continue;
      const bobY = it.y + Math.sin(this.time * 2.4 + it.bobOffset) * 1.2;
      const p = this.worldToScreen(it.x, bobY);
      if (p.x < -80 || p.x > this.width + 80 || p.y < -80 || p.y > this.height + 80) continue;

      if (it.type === 'cash') {
        // Hand-drawn cinched Burlap Money Bag
        ctx.save();
        ctx.translate(p.x, p.y);
        // Top ruffled neck
        ctx.fillStyle = '#e8c166';
        ctx.strokeStyle = '#2c1810';
        ctx.lineWidth = 2.2 * z;
        ctx.beginPath();
        ctx.moveTo(-6 * z, -12 * z);
        ctx.lineTo(0, -8 * z);
        ctx.lineTo(6 * z, -12 * z);
        ctx.lineTo(4 * z, -5 * z);
        ctx.lineTo(-4 * z, -5 * z);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        // Plump golden bag body
        const bg = ctx.createRadialGradient(-3 * z, 0, 2 * z, 0, 3 * z, 13 * z);
        bg.addColorStop(0, '#ffe885');
        bg.addColorStop(1, '#d99e26');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.ellipse(0, 3 * z, 11.5 * z, 10.5 * z, 0, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        // Red rope tie
        ctx.strokeStyle = '#d32f2f';
        ctx.lineWidth = 2.5 * z;
        ctx.beginPath(); ctx.moveTo(-5.5 * z, -6 * z); ctx.lineTo(5.5 * z, -6 * z); ctx.stroke();
        // Embossed $
        ctx.fillStyle = '#4e3400';
        ctx.font = `900 ${Math.max(10, Math.round(13 * z))}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('$', 0, 4 * z);
        ctx.restore();
      } else if (it.type === 'star') {
        // Glowing Faceted Space Star
        ctx.save();
        ctx.translate(p.x, p.y);
        const halo = ctx.createRadialGradient(0, 0, 4 * z, 0, 0, 24 * z);
        halo.addColorStop(0, 'rgba(255, 244, 140, 0.7)');
        halo.addColorStop(1, 'rgba(255, 224, 90, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath(); ctx.arc(0, 0, 24 * z, 0, Math.PI * 2); ctx.fill();

        ctx.rotate(this.time * 1.4 + it.bobOffset);
        ctx.fillStyle = '#fff066';
        ctx.strokeStyle = '#d67800';
        ctx.lineWidth = 2.2 * z;
        ctx.beginPath();
        for (let k = 0; k < 10; k++) {
          const r = (k % 2 === 0 ? 15 : 7) * z;
          const a = (k * Math.PI) / 5;
          if (k === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(0, 0, 4 * z, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      } else if (it.type === 'fuel') {
        // Hand-drawn Red Steel Jerrycan (no emoji!)
        ctx.save();
        ctx.translate(p.x, p.y);
        // Handle & yellow nozzle
        ctx.strokeStyle = '#2c1810';
        ctx.lineWidth = 2.4 * z;
        ctx.strokeRect(-7 * z, -17 * z, 11 * z, 5 * z);
        ctx.strokeStyle = '#ffd54f';
        ctx.lineWidth = 3.5 * z;
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(5 * z, -12 * z); ctx.lineTo(11 * z, -18 * z); ctx.stroke();
        // Can body
        ctx.fillStyle = '#e53935';
        ctx.strokeStyle = '#2c1810';
        ctx.lineWidth = 2.4 * z;
        ctx.beginPath();
        ctx.roundRect(-11 * z, -12 * z, 22 * z, 25 * z, 4 * z);
        ctx.fill(); ctx.stroke();
        // Stamped X-ridge
        ctx.strokeStyle = '#b71c1c';
        ctx.lineWidth = 2 * z;
        ctx.beginPath();
        ctx.moveTo(-7 * z, -6 * z); ctx.lineTo(7 * z, 8 * z);
        ctx.moveTo(7 * z, -6 * z); ctx.lineTo(-7 * z, 8 * z);
        ctx.stroke();
        // Painted yellow fuel droplet
        ctx.fillStyle = '#ffe066';
        ctx.beginPath();
        ctx.moveTo(0, -5 * z);
        ctx.quadraticCurveTo(5 * z, 2 * z, 0, 6 * z);
        ctx.quadraticCurveTo(-5 * z, 2 * z, 0, -5 * z);
        ctx.fill();
        ctx.restore();
      } else if (it.type === 'updraft') {
        // Swirling Thermal Wind Streamlines
        const pulse = 1 + Math.sin(this.time * 5 + it.bobOffset) * 0.1;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.strokeStyle = 'rgba(130, 245, 255, 0.92)';
        ctx.lineWidth = 3.4 * z;
        ctx.beginPath(); ctx.ellipse(0, 4 * z, 20 * z * pulse, 8 * z * pulse, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = 'rgba(220, 255, 255, 0.85)';
        ctx.lineWidth = 2.6 * z;
        ctx.beginPath(); ctx.ellipse(0, -4 * z, 15 * z * pulse, 6 * z * pulse, 0, 0, Math.PI * 2); ctx.stroke();
        // Rising wind chevrons
        const shift = ((this.time * 24) % 14) * z;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.8 * z;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(-6 * z, 2 * z - shift * 0.5);
        ctx.lineTo(0, -5 * z - shift * 0.5);
        ctx.lineTo(6 * z, 2 * z - shift * 0.5);
        ctx.stroke();
        ctx.restore();
      } else if (it.type === 'balloon') {
        // Detailed Multi-Gore Hot-Air Balloon with Burner & Wicker Basket
        ctx.save();
        ctx.translate(p.x, p.y);
        // Suspension ropes
        ctx.strokeStyle = '#4e342e';
        ctx.lineWidth = 1.6 * z;
        ctx.beginPath();
        ctx.moveTo(-7 * z, 11 * z); ctx.lineTo(-5 * z, 21 * z);
        ctx.moveTo(7 * z, 11 * z); ctx.lineTo(5 * z, 21 * z);
        ctx.stroke();
        // Burner flame glow
        ctx.fillStyle = '#ffab00';
        ctx.beginPath(); ctx.arc(0, 14 * z, 3.5 * z, 0, Math.PI * 2); ctx.fill();
        // Balloon teardrop envelope
        ctx.fillStyle = it.color || '#ff5252';
        ctx.strokeStyle = '#2c1810';
        ctx.lineWidth = 2.4 * z;
        ctx.beginPath();
        ctx.moveTo(-8 * z, 11 * z);
        ctx.bezierCurveTo(-24 * z, 0, -24 * z, -24 * z, 0, -24 * z);
        ctx.bezierCurveTo(24 * z, -24 * z, 24 * z, 0, 8 * z, 11 * z);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        // Center contrast gore stripe
        ctx.fillStyle = it.stripe || '#ffe066';
        ctx.beginPath();
        ctx.moveTo(-3 * z, 11 * z);
        ctx.bezierCurveTo(-9 * z, -2 * z, -9 * z, -24 * z, 0, -24 * z);
        ctx.bezierCurveTo(9 * z, -24 * z, 9 * z, -2 * z, 3 * z, 11 * z);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        // Woven Wicker Basket
        ctx.fillStyle = '#a16b3b';
        ctx.beginPath();
        ctx.roundRect(-7 * z, 20 * z, 14 * z, 10 * z, 2 * z);
        ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#6d4521';
        ctx.lineWidth = 1.2 * z;
        ctx.beginPath();
        ctx.moveTo(-7 * z, 25 * z); ctx.lineTo(7 * z, 25 * z);
        ctx.moveTo(0, 20 * z); ctx.lineTo(0, 30 * z);
        ctx.stroke();
        ctx.restore();
      }
    }
    ctx.restore();
  }

  _drawKiwi(ctx, physics) {
    const p = this.worldToScreen(physics.x, physics.y);
    const z = this.zoom * 1.12;
    const gliderLv = physics.upgradeLevels.glider;
    const boosterLv = physics.upgradeLevels.booster;
    const bounceLv = physics.upgradeLevels.bounce;
    const speed = Math.hypot(physics.vx, physics.vy);
    const inSpace = physics.y >= PHYSICS.SPACE_START_ALT || gliderLv >= 5;

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(-physics.angle);

    // 1) Detailed Bounce Gear underneath Kiwi
    this._drawBounceGear(ctx, z, bounceLv);

    // 2) Back-layer Glider (drawn behind body/harness)
    this._drawGliderBack(ctx, z, gliderLv, physics);

    // 3) Detailed Booster / Rocket / Jetpack
    this._drawBooster(ctx, z, boosterLv, physics.isBoosting);

    // 4) Articulated Orange Legs & 3-Toed Feet
    const kick = physics.phase === 'FLYING' ? Math.sin(this.time * (12 + Math.min(18, speed * 0.2))) * 4.5 * z : 0;
    const tuck = Math.min(1, speed / 55) * 4 * z;
    ctx.strokeStyle = '#2c1810';
    ctx.lineWidth = 4.6 * z;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const drawLeg = (ox, k) => {
      const fx = ox - 4 * z - tuck + k;
      const fy = 18.5 * z - tuck * 0.4;
      ctx.strokeStyle = '#2c1810';
      ctx.lineWidth = 4.6 * z;
      ctx.beginPath(); ctx.moveTo(ox, 10 * z); ctx.lineTo(fx, fy); ctx.lineTo(fx + 5 * z, fy + 1.5 * z); ctx.stroke();
      ctx.strokeStyle = bounceLv === 1 ? '#e53935' : '#f09c2b';
      ctx.lineWidth = 2.6 * z;
      ctx.beginPath(); ctx.moveTo(ox, 10 * z); ctx.lineTo(fx, fy); ctx.lineTo(fx + 5 * z, fy + 1.5 * z); ctx.stroke();
      if (bounceLv === 1) {
        // Cute Red Rubber Boot!
        ctx.fillStyle = '#e53935';
        ctx.strokeStyle = '#2c1810';
        ctx.lineWidth = 1.6 * z;
        ctx.beginPath(); ctx.roundRect(fx - 3 * z, fy - 3 * z, 9 * z, 5.5 * z, 2 * z); ctx.fill(); ctx.stroke();
      }
    };
    drawLeg(-3.5 * z, kick);
    drawLeg(4.5 * z, -kick);

    // 5) Detailed Feathered Kiwi Body
    const bodyGrad = ctx.createRadialGradient(-2 * z, -2 * z, 3 * z, 0, 2 * z, 19 * z);
    bodyGrad.addColorStop(0, '#ab6b34');
    bodyGrad.addColorStop(0.65, '#874f20');
    bodyGrad.addColorStop(1, '#5e3412');
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = '#2c1810';
    ctx.lineWidth = 2.8 * z;
    ctx.beginPath();
    // Pear-shaped feathered kiwi silhouette with tail tufts
    ctx.moveTo(-16 * z, 1 * z);
    ctx.quadraticCurveTo(-19 * z, -5 * z, -13 * z, -8 * z);
    ctx.quadraticCurveTo(-4 * z, -14 * z, 10 * z, -9 * z);
    ctx.quadraticCurveTo(17 * z, -4 * z, 15 * z, 6 * z);
    ctx.quadraticCurveTo(10 * z, 15 * z, -4 * z, 14 * z);
    ctx.quadraticCurveTo(-16 * z, 12 * z, -19 * z, 5 * z);
    ctx.lineTo(-15.5 * z, 3 * z);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Soft tan belly plumage
    ctx.fillStyle = '#be824a';
    ctx.beginPath();
    ctx.ellipse(2 * z, 6.5 * z, 9.5 * z, 5.8 * z, -0.1, 0, Math.PI * 2);
    ctx.fill();

    // Subtle hand-drawn feather texture strokes
    ctx.strokeStyle = 'rgba(65, 32, 10, 0.42)';
    ctx.lineWidth = 1.4 * z;
    for (const [fx, fy] of [[-9, 1], [-4, -3], [-2, 4], [4, 1], [-8, 7]]) {
      ctx.beginPath();
      ctx.arc(fx * z, fy * z, 3 * z, 0.2, 1.8);
      ctx.stroke();
    }

    // Leather harness straps holding gear
    if (gliderLv > 0 || boosterLv > 0) {
      ctx.strokeStyle = '#3e2723';
      ctx.lineWidth = 3.2 * z;
      ctx.beginPath();
      ctx.moveTo(-5 * z, -10 * z); ctx.quadraticCurveTo(-1 * z, 3 * z, -6 * z, 13 * z);
      ctx.moveTo(4 * z, -9 * z); ctx.quadraticCurveTo(7 * z, 2 * z, 3 * z, 13 * z);
      ctx.stroke();
      // Gold harness buckle
      ctx.fillStyle = '#ffd54f';
      ctx.fillRect(-3.5 * z, 1 * z, 4.5 * z, 4 * z);
    }

    // Tiny flapping kiwi wing if Lv 0 (adorable!)
    if (gliderLv === 0) {
      const flap = Math.sin(this.time * 24) * 0.6;
      ctx.save();
      ctx.translate(1 * z, 0);
      ctx.rotate(flap);
      ctx.fillStyle = '#754218';
      ctx.strokeStyle = '#2c1810';
      ctx.lineWidth = 2 * z;
      ctx.beginPath();
      ctx.ellipse(-2 * z, 2 * z, 6.5 * z, 3.8 * z, -0.4, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.restore();
    }

    // 6) Fluttering Red Silk Aviator Scarf (when glider or booster owned!)
    if ((gliderLv >= 1 || boosterLv >= 1) && !inSpace) {
      const wave1 = Math.sin(this.time * 16) * 4 * z;
      const wave2 = Math.cos(this.time * 19) * 5 * z;
      ctx.fillStyle = '#e53935';
      ctx.strokeStyle = '#2c1810';
      ctx.lineWidth = 2 * z;
      ctx.beginPath();
      ctx.moveTo(9 * z, -2 * z);
      ctx.quadraticCurveTo(-4 * z, -4 * z + wave1, -24 * z, -2 * z + wave2);
      ctx.lineTo(-22 * z, 4 * z + wave2);
      ctx.quadraticCurveTo(-3 * z, 2 * z + wave1, 10 * z, 3 * z);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    }

    // 7) Detailed Curved Kiwi Beak (opens excitedly on boost/dive!)
    const mouthOpen = physics.isBoosting || speed > 55;
    const beakGrad = ctx.createLinearGradient(18 * z, -6 * z, 40 * z, 5 * z);
    beakGrad.addColorStop(0, '#ffd460');
    beakGrad.addColorStop(1, '#e09a24');
    ctx.fillStyle = beakGrad;
    ctx.strokeStyle = '#2c1810';
    ctx.lineWidth = 2.3 * z;
    // Upper mandible
    ctx.beginPath();
    ctx.moveTo(18 * z, -6.5 * z);
    ctx.quadraticCurveTo(32 * z, -3.5 * z, 40 * z, 3.5 * z);
    ctx.quadraticCurveTo(30 * z, 1.5 * z, 18 * z, -0.5 * z);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    // Lower mandible (slightly parted when cheering!)
    ctx.beginPath();
    ctx.moveTo(18 * z, -0.5 * z);
    ctx.quadraticCurveTo(28 * z, (mouthOpen ? 4.2 : 1.8) * z, (mouthOpen ? 35 : 38) * z, (mouthOpen ? 6.5 : 3.5) * z);
    ctx.quadraticCurveTo(27 * z, (mouthOpen ? 6.0 : 3.2) * z, 17 * z, 2.2 * z);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    // Nostril dot near beak tip (real kiwis have nostrils at the tip!)
    ctx.fillStyle = '#2c1810';
    ctx.beginPath(); ctx.arc(34 * z, 1 * z, 1 * z, 0, Math.PI * 2); ctx.fill();

    // 8) Kiwi Head with Crown Feather Tuft
    const headGrad = ctx.createRadialGradient(12 * z, -9 * z, 2 * z, 14 * z, -6 * z, 11 * z);
    headGrad.addColorStop(0, '#b06e35');
    headGrad.addColorStop(1, '#78441a');
    ctx.fillStyle = headGrad;
    ctx.strokeStyle = '#2c1810';
    ctx.lineWidth = 2.6 * z;
    ctx.beginPath();
    ctx.arc(14 * z, -6 * z, 10.2 * z, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // Cute crown feather tuft
    if (gliderLv < 2 && !inSpace) {
      ctx.fillStyle = '#8d5524';
      ctx.beginPath();
      ctx.moveTo(11 * z, -15 * z);
      ctx.quadraticCurveTo(8 * z, -21 * z, 14 * z, -17 * z);
      ctx.quadraticCurveTo(16 * z, -22 * z, 17 * z, -15 * z);
      ctx.fill(); ctx.stroke();
    }

    // Leather Aviator Cap (glider Lv 2-4, when not in full Space Helmet)
    if (gliderLv >= 2 && !inSpace) {
      ctx.fillStyle = '#5d3a1a';
      ctx.strokeStyle = '#2c1810';
      ctx.lineWidth = 2.2 * z;
      ctx.beginPath();
      ctx.arc(13.5 * z, -6.5 * z, 10.6 * z, Math.PI * 0.92, Math.PI * 1.92);
      ctx.quadraticCurveTo(11 * z, -2 * z, 5 * z, -1 * z);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    }

    // Expressive Eye & Aviator Goggles
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = gliderLv >= 2 && !inSpace ? '#d4a017' : '#2c1810';
    ctx.lineWidth = (gliderLv >= 2 && !inSpace ? 3.0 : 2.2) * z;
    ctx.beginPath();
    ctx.arc(17.5 * z, -7.5 * z, 4.6 * z, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    if (physics.dizzy) {
      ctx.strokeStyle = '#111';
      ctx.lineWidth = 2 * z;
      ctx.beginPath();
      ctx.moveTo(15.5 * z, -9.5 * z); ctx.lineTo(19.5 * z, -5.5 * z);
      ctx.moveTo(19.5 * z, -9.5 * z); ctx.lineTo(15.5 * z, -5.5 * z);
      ctx.stroke();
      // Orbiting dizzy stars!
      for (let s = 0; s < 3; s++) {
        const a = this.time * 5 + (s * Math.PI * 2) / 3;
        ctx.fillStyle = '#ffe066';
        ctx.beginPath();
        ctx.arc(14 * z + Math.cos(a) * 12 * z, -21 * z + Math.sin(a) * 4 * z, 2.5 * z, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      ctx.fillStyle = '#1a1a1a';
      ctx.beginPath(); ctx.arc(18.7 * z, -7.5 * z, 2.3 * z, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(19.6 * z, -8.5 * z, 0.95 * z, 0, Math.PI * 2); ctx.fill();
      // Determined eyebrow when boosting or aiming
      if (physics.isBoosting || physics.phase === 'AIMING') {
        ctx.strokeStyle = '#2c1810';
        ctx.lineWidth = 2.4 * z;
        ctx.beginPath();
        ctx.moveTo(13.5 * z, -13.5 * z);
        ctx.lineTo(21.5 * z, -11.2 * z);
        ctx.stroke();
      }
    }

    // Rosy cheek blush
    ctx.fillStyle = 'rgba(255, 110, 110, 0.35)';
    ctx.beginPath(); ctx.ellipse(15 * z, -2.5 * z, 2.8 * z, 1.7 * z, 0, 0, Math.PI * 2); ctx.fill();

    // 9) Glossy Astronaut Bubble Space Helmet (Lv 5 glider OR in Stratosphere/Space!)
    if (inSpace) {
      // White space collar ring
      ctx.fillStyle = '#eceff1';
      ctx.strokeStyle = '#2c1810';
      ctx.lineWidth = 2.2 * z;
      ctx.beginPath();
      ctx.ellipse(12 * z, 3 * z, 10 * z, 3.8 * z, -0.35, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      // Glass dome
      const helmGrad = ctx.createRadialGradient(11 * z, -12 * z, 2 * z, 15 * z, -5 * z, 16 * z);
      helmGrad.addColorStop(0, 'rgba(255, 255, 255, 0.55)');
      helmGrad.addColorStop(0.55, 'rgba(130, 225, 255, 0.22)');
      helmGrad.addColorStop(1, 'rgba(80, 185, 255, 0.38)');
      ctx.fillStyle = helmGrad;
      ctx.strokeStyle = '#e0f7fa';
      ctx.lineWidth = 2.4 * z;
      ctx.beginPath(); ctx.arc(15 * z, -5.5 * z, 15.2 * z, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Curved glossy reflection arc
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 2.2 * z;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(15 * z, -5.5 * z, 11.5 * z, Math.PI * 1.15, Math.PI * 1.55); ctx.stroke();
      // Tiny helmet antenna
      ctx.strokeStyle = '#cfd8dc';
      ctx.lineWidth = 1.8 * z;
      ctx.beginPath(); ctx.moveTo(4 * z, -14 * z); ctx.lineTo(1 * z, -24 * z); ctx.stroke();
      ctx.fillStyle = '#ff5252';
      ctx.beginPath(); ctx.arc(1 * z, -24 * z, 2.2 * z, 0, Math.PI * 2); ctx.fill();
    }

    // 10) Hang Glider A-Frame Control Bar in front of Kiwi (Lv 3+)
    if (gliderLv === 3) {
      ctx.strokeStyle = '#cfd8dc';
      ctx.lineWidth = 2.2 * z;
      ctx.beginPath();
      ctx.moveTo(4 * z, -17 * z);
      ctx.lineTo(9 * z, 3 * z);
      ctx.lineTo(2 * z, 3 * z);
      ctx.stroke();
    }

    ctx.restore();
  }

  _drawBounceGear(ctx, z, bounceLv) {
    if (bounceLv <= 1) return;
    if (bounceLv === 2) {
      // Twin coiled steel heel springs
      ctx.strokeStyle = '#cfd8dc';
      ctx.lineWidth = 2.4 * z;
      for (const sx of [-4 * z, 4 * z]) {
        ctx.beginPath();
        ctx.moveTo(sx, 14 * z);
        ctx.lineTo(sx - 3 * z, 17 * z);
        ctx.lineTo(sx + 3 * z, 20 * z);
        ctx.lineTo(sx - 2 * z, 23 * z);
        ctx.stroke();
      }
    } else if (bounceLv === 3) {
      // Full Illustrated Pogo Stick!
      ctx.strokeStyle = '#2c1810';
      ctx.lineWidth = 5 * z;
      ctx.beginPath(); ctx.moveTo(1 * z, 11 * z); ctx.lineTo(1 * z, 28 * z); ctx.stroke();
      ctx.strokeStyle = '#e53935';
      ctx.lineWidth = 3 * z;
      ctx.beginPath(); ctx.moveTo(1 * z, 11 * z); ctx.lineTo(1 * z, 28 * z); ctx.stroke();
      // Coiled spring & footrests
      ctx.strokeStyle = '#ffd54f';
      ctx.lineWidth = 2.2 * z;
      ctx.beginPath();
      ctx.moveTo(-4 * z, 21 * z); ctx.lineTo(6 * z, 21 * z);
      ctx.moveTo(-3 * z, 24 * z); ctx.lineTo(5 * z, 25 * z);
      ctx.moveTo(-3 * z, 26 * z); ctx.lineTo(5 * z, 27 * z);
      ctx.stroke();
      ctx.fillStyle = '#2c1810';
      ctx.beginPath(); ctx.arc(1 * z, 29 * z, 3.2 * z, 0, Math.PI * 2); ctx.fill();
    } else if (bounceLv >= 4) {
      // Sci-Fi Super Bounce Repulsor Pad
      ctx.strokeStyle = '#00e5ff';
      ctx.lineWidth = 3 * z;
      ctx.beginPath();
      ctx.ellipse(0, 23 * z, 12 * z, 4 * z, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(0, 229, 255, 0.35)';
      ctx.fill();
    }
  }

  _drawGliderBack(ctx, z, gliderLv, physics) {
    if (gliderLv <= 0) return;

    if (gliderLv === 1) {
      // Lv 1: Hand-drawn Paper Kite with wooden cross-spars & fluttering bow tail!
      const tailWave = Math.sin(this.time * 14) * 5 * z;
      // Fluttering tail string + bows
      ctx.strokeStyle = '#2c1810';
      ctx.lineWidth = 1.6 * z;
      ctx.beginPath();
      ctx.moveTo(-28 * z, -17 * z);
      ctx.quadraticCurveTo(-40 * z, -14 * z + tailWave, -52 * z, -18 * z - tailWave);
      ctx.stroke();
      for (const [bx, by, col] of [[-36, -15.5, '#ffeb3b'], [-44, -16, '#4fc3f7'], [-51, -18, '#ff5252']]) {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(bx * z, by * z + tailWave * 0.4);
        ctx.lineTo((bx - 3) * z, (by - 3) * z + tailWave * 0.4);
        ctx.lineTo((bx + 3) * z, (by + 3) * z + tailWave * 0.4);
        ctx.closePath();
        ctx.fill();
      }
      // Kite diamond sail (2-tone red & yellow)
      ctx.strokeStyle = '#2c1810';
      ctx.lineWidth = 2.4 * z;
      ctx.fillStyle = '#ff5722';
      ctx.beginPath();
      ctx.moveTo(-29 * z, -17 * z);
      ctx.lineTo(-4 * z, -30 * z);
      ctx.lineTo(18 * z, -24 * z);
      ctx.lineTo(1 * z, -10 * z);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Yellow upper panel
      ctx.fillStyle = '#ffd54f';
      ctx.beginPath();
      ctx.moveTo(-29 * z, -17 * z);
      ctx.lineTo(-4 * z, -30 * z);
      ctx.lineTo(1 * z, -10 * z);
      ctx.closePath();
      ctx.fill();
      // Wooden cross-spars
      ctx.strokeStyle = '#6d4c41';
      ctx.lineWidth = 2.2 * z;
      ctx.beginPath();
      ctx.moveTo(-29 * z, -17 * z); ctx.lineTo(18 * z, -24 * z);
      ctx.moveTo(-4 * z, -30 * z); ctx.lineTo(1 * z, -10 * z);
      ctx.stroke();
    } else if (gliderLv === 2) {
      // Lv 2: Corrugated Cardboard Wings with silver duct tape & lightning doodle!
      ctx.fillStyle = '#c9935b';
      ctx.strokeStyle = '#2c1810';
      ctx.lineWidth = 2.4 * z;
      ctx.beginPath();
      ctx.roundRect(-28 * z, -25 * z, 46 * z, 14 * z, 3 * z);
      ctx.fill(); ctx.stroke();
      // Corrugated lines
      ctx.strokeStyle = '#9c6b3b';
      ctx.lineWidth = 1.4 * z;
      ctx.beginPath();
      ctx.moveTo(-25 * z, -20 * z); ctx.lineTo(15 * z, -20 * z);
      ctx.moveTo(-25 * z, -15 * z); ctx.lineTo(15 * z, -15 * z);
      ctx.stroke();
      // Silver duct tape strips!
      ctx.fillStyle = '#cfd8dc';
      ctx.fillRect(-16 * z, -26 * z, 6 * z, 16 * z);
      ctx.fillRect(4 * z, -26 * z, 5 * z, 16 * z);
      // Hand-drawn yellow lightning bolt
      ctx.fillStyle = '#ffe066';
      ctx.beginPath();
      ctx.moveTo(-5 * z, -23 * z); ctx.lineTo(-9 * z, -17 * z);
      ctx.lineTo(-4 * z, -17 * z); ctx.lineTo(-6 * z, -12 * z);
      ctx.lineTo(0, -19 * z); ctx.lineTo(-4 * z, -19 * z);
      ctx.closePath();
      ctx.fill();
    } else if (gliderLv === 3) {
      // Lv 3: Multi-panel Battened Hang Glider
      ctx.strokeStyle = '#2c1810';
      ctx.lineWidth = 2.5 * z;
      // Main curved airfoil wing
      ctx.fillStyle = '#ff8f00';
      ctx.beginPath();
      ctx.moveTo(-34 * z, -15 * z);
      ctx.quadraticCurveTo(-8 * z, -34 * z, 26 * z, -25 * z);
      ctx.quadraticCurveTo(6 * z, -16 * z, -34 * z, -15 * z);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Bright yellow leading panel
      ctx.fillStyle = '#ffd54f';
      ctx.beginPath();
      ctx.moveTo(-18 * z, -22 * z);
      ctx.quadraticCurveTo(-4 * z, -32 * z, 26 * z, -25 * z);
      ctx.lineTo(2 * z, -20 * z);
      ctx.closePath();
      ctx.fill();
      // Wing batten ribs
      ctx.strokeStyle = '#b7410e';
      ctx.lineWidth = 1.6 * z;
      for (const rx of [-18, -6, 6]) {
        ctx.beginPath(); ctx.moveTo(rx * z, -26 * z); ctx.lineTo((rx - 4) * z, -17 * z); ctx.stroke();
      }
      // Aluminum support mast
      ctx.strokeStyle = '#b0bec5';
      ctx.lineWidth = 2.6 * z;
      ctx.beginPath(); ctx.moveTo(-4 * z, -18 * z); ctx.lineTo(-2 * z, -8 * z); ctx.stroke();
    } else if (gliderLv === 4) {
      // Lv 4: Sleek Aerodynamic Carbon-Fiber Glider with Cyan Winglets
      ctx.strokeStyle = '#2c1810';
      ctx.lineWidth = 2.4 * z;
      const cg = ctx.createLinearGradient(-36 * z, -28 * z, 28 * z, -14 * z);
      cg.addColorStop(0, '#1c2833');
      cg.addColorStop(0.5, '#34495e');
      cg.addColorStop(1, '#1c2833');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.moveTo(-38 * z, -14 * z);
      ctx.quadraticCurveTo(-8 * z, -33 * z, 28 * z, -24 * z);
      ctx.lineTo(14 * z, -15 * z);
      ctx.quadraticCurveTo(-12 * z, -18 * z, -38 * z, -14 * z);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Cyan aero accent stripe
      ctx.strokeStyle = '#00e5ff';
      ctx.lineWidth = 2.4 * z;
      ctx.beginPath(); ctx.moveTo(-30 * z, -17 * z); ctx.quadraticCurveTo(-4 * z, -27 * z, 24 * z, -23 * z); ctx.stroke();
      // Swept vertical winglet + glowing tip LED
      ctx.fillStyle = '#00e5ff';
      ctx.beginPath();
      ctx.moveTo(-38 * z, -14 * z); ctx.lineTo(-43 * z, -24 * z); ctx.lineTo(-32 * z, -18 * z); ctx.closePath();
      ctx.fill(); ctx.stroke();
    } else if (gliderLv >= 5) {
      // Lv 5: NASA Space-Shuttle Ceramic Delta Wings with Heat Shield Tiles & Gold Foil!
      ctx.strokeStyle = '#2c1810';
      ctx.lineWidth = 2.5 * z;
      ctx.fillStyle = '#f8f9fa';
      ctx.beginPath();
      ctx.moveTo(-42 * z, -12 * z);
      ctx.quadraticCurveTo(-10 * z, -36 * z, 32 * z, -26 * z);
      ctx.lineTo(18 * z, -13 * z);
      ctx.quadraticCurveTo(-12 * z, -16 * z, -42 * z, -12 * z);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Black ceramic thermal leading-edge tiles
      ctx.strokeStyle = '#263238';
      ctx.lineWidth = 3.5 * z;
      ctx.beginPath(); ctx.moveTo(-36 * z, -16 * z); ctx.quadraticCurveTo(-8 * z, -34 * z, 30 * z, -25 * z); ctx.stroke();
      // Gold thermal foil emblem
      ctx.fillStyle = '#ffd54f';
      ctx.beginPath(); ctx.roundRect(-14 * z, -24 * z, 18 * z, 6 * z, 2 * z); ctx.fill();
      // Vertical space stabilizer fin
      ctx.fillStyle = '#eceff1';
      ctx.strokeStyle = '#2c1810';
      ctx.lineWidth = 2 * z;
      ctx.beginPath();
      ctx.moveTo(-40 * z, -13 * z); ctx.lineTo(-47 * z, -28 * z); ctx.lineTo(-30 * z, -19 * z); ctx.closePath();
      ctx.fill(); ctx.stroke();
    }
  }

  _drawBooster(ctx, z, boosterLv, isBoosting) {
    if (boosterLv <= 0) return;

    ctx.save();
    if (boosterLv === 1) {
      // Lv 1: Bundle of 3 red Firecrackers tied with twine
      for (const oy of [-5, -1, 3]) {
        ctx.fillStyle = '#e53935';
        ctx.strokeStyle = '#2c1810';
        ctx.lineWidth = 1.8 * z;
        ctx.beginPath(); ctx.roundRect(-24 * z, oy * z, 15 * z, 4.5 * z, 2 * z); ctx.fill(); ctx.stroke();
      }
      ctx.strokeStyle = '#ffe082';
      ctx.lineWidth = 2 * z;
      ctx.beginPath(); ctx.moveTo(-17 * z, -6 * z); ctx.lineTo(-17 * z, 8 * z); ctx.stroke();
    } else if (boosterLv === 2) {
      // Lv 2: Striped Firework Rockets with pointed nose cones
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#2c1810';
      ctx.lineWidth = 2.2 * z;
      ctx.beginPath(); ctx.roundRect(-25 * z, -5 * z, 18 * z, 10 * z, 2 * z); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e53935';
      ctx.fillRect(-21 * z, -4.5 * z, 4 * z, 9 * z);
      ctx.fillRect(-13 * z, -4.5 * z, 4 * z, 9 * z);
      // Pointed nose cone
      ctx.beginPath(); ctx.moveTo(-7 * z, -6 * z); ctx.lineTo(1 * z, 0); ctx.lineTo(-7 * z, 6 * z); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (boosterLv === 3) {
      // Lv 3: Twin Riveted Steel Rockets with Hazard Stripes
      ctx.fillStyle = '#90a4ae';
      ctx.strokeStyle = '#2c1810';
      ctx.lineWidth = 2.2 * z;
      ctx.beginPath(); ctx.roundRect(-26 * z, -6 * z, 20 * z, 12 * z, 3 * z); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffd54f';
      ctx.fillRect(-22 * z, -5 * z, 5 * z, 10 * z);
      ctx.fillStyle = '#d32f2f';
      ctx.beginPath(); ctx.moveTo(-6 * z, -6 * z); ctx.lineTo(1 * z, 0); ctx.lineTo(-6 * z, 6 * z); ctx.closePath(); ctx.fill(); ctx.stroke();
      // Flared nozzle
      ctx.fillStyle = '#37474f';
      ctx.beginPath(); ctx.moveTo(-26 * z, -4 * z); ctx.lineTo(-31 * z, -7 * z); ctx.lineTo(-31 * z, 7 * z); ctx.lineTo(-26 * z, 4 * z); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (boosterLv === 4) {
      // Lv 4: Retro-Chrome Twin-Turbine Turbo Jetpack
      const jg = ctx.createLinearGradient(-28 * z, -8 * z, -28 * z, 8 * z);
      jg.addColorStop(0, '#eceff1');
      jg.addColorStop(0.5, '#90a4ae');
      jg.addColorStop(1, '#546e7a');
      ctx.fillStyle = jg;
      ctx.strokeStyle = '#2c1810';
      ctx.lineWidth = 2.3 * z;
      ctx.beginPath(); ctx.roundRect(-27 * z, -7 * z, 22 * z, 14 * z, 6 * z); ctx.fill(); ctx.stroke();
      // Brass pressure gauge + orange stripe
      ctx.fillStyle = '#ff6f00';
      ctx.fillRect(-19 * z, -6.5 * z, 5 * z, 13 * z);
      ctx.fillStyle = '#fff9c4';
      ctx.beginPath(); ctx.arc(-11 * z, 0, 3.2 * z, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Nozzle bell
      ctx.fillStyle = '#263238';
      ctx.beginPath(); ctx.moveTo(-27 * z, -5 * z); ctx.lineTo(-33 * z, -8 * z); ctx.lineTo(-33 * z, 8 * z); ctx.lineTo(-27 * z, 5 * z); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (boosterLv >= 5) {
      // Lv 5: Orbital Plasma Space Thruster with Gold Foil & Glowing Ion Core!
      ctx.fillStyle = '#f5f6fa';
      ctx.strokeStyle = '#2c1810';
      ctx.lineWidth = 2.4 * z;
      ctx.beginPath(); ctx.roundRect(-28 * z, -8 * z, 24 * z, 16 * z, 6 * z); ctx.fill(); ctx.stroke();
      // Gold foil ring
      ctx.fillStyle = '#ffb300';
      ctx.fillRect(-20 * z, -7.5 * z, 6 * z, 15 * z);
      // Glowing cyan plasma window
      ctx.fillStyle = '#00e5ff';
      ctx.beginPath(); ctx.roundRect(-12 * z, -3.5 * z, 6 * z, 7 * z, 2 * z); ctx.fill();
      // Wide orbital bell nozzle
      ctx.fillStyle = '#37474f';
      ctx.beginPath(); ctx.moveTo(-28 * z, -6 * z); ctx.lineTo(-36 * z, -10 * z); ctx.lineTo(-36 * z, 10 * z); ctx.lineTo(-28 * z, 6 * z); ctx.closePath(); ctx.fill(); ctx.stroke();
    }

    // Active Flame / Plasma Exhaust Plume
    if (isBoosting) {
      const nozX = boosterLv >= 5 ? -36 * z : boosterLv >= 3 ? -31 * z : -25 * z;
      const flicker = 0.8 + Math.random() * 0.45;
      const plumeLen = (24 + boosterLv * 7) * z * flicker;
      const isPlasma = boosterLv >= 5;

      ctx.fillStyle = isPlasma ? 'rgba(0, 229, 255, 0.85)' : '#ff6f00';
      ctx.beginPath();
      ctx.moveTo(nozX, -6 * z);
      ctx.quadraticCurveTo(nozX - plumeLen * 0.55, -8 * z, nozX - plumeLen, 0);
      ctx.quadraticCurveTo(nozX - plumeLen * 0.55, 8 * z, nozX, 6 * z);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = isPlasma ? '#ffffff' : '#fff59d';
      ctx.beginPath();
      ctx.moveTo(nozX, -3 * z);
      ctx.lineTo(nozX - plumeLen * 0.62, 0);
      ctx.lineTo(nozX, 3 * z);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  _drawParticles(ctx) {
    ctx.save();
    for (const p of this.particles) {
      const sp = this.worldToScreen(p.x, p.y);
      const alpha = clamp01(p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      if (p.kind === 'feather') {
        ctx.save();
        ctx.translate(sp.x, sp.y);
        ctx.rotate(p.rot);
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size * this.zoom * 1.1, p.size * this.zoom * 0.45, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, p.size * this.zoom * (0.4 + 0.6 * alpha), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  _drawSpeedLines(ctx, w, h, intensity) {
    ctx.save();
    ctx.strokeStyle = `rgba(255, 255, 255, ${(intensity * 0.35).toFixed(2)})`;
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      const y = ((i * 97 + this.time * 40) % h);
      const x = ((w - ((this.time * 950 + i * 190) % (w + 200))) + 100);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 70 + intensity * 60, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawPopups(ctx) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const pop of this.popups) {
      const sp = this.worldToScreen(pop.x, pop.y);
      const alpha = Math.min(1, (pop.life / pop.maxLife) * 1.6);
      ctx.globalAlpha = alpha;
      const size = Math.round(18 * pop.scale);
      ctx.font = `900 ${size}px system-ui, -apple-system, sans-serif`;
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#2c1810';
      ctx.strokeText(pop.text, sp.x, sp.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, sp.x, sp.y);
    }
    ctx.restore();
  }
}
