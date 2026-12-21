import { COUNTRIES, PHYSICS, GOAL_DISTANCE } from './config.js';
import { getCountryAtDistance } from './world.js';

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function lerpColor(hexA, hexB, t) {
  const clamp = Math.max(0, Math.min(1, t));
  const a = parseInt(hexA.slice(1), 16);
  const b = parseInt(hexB.slice(1), 16);
  const r = Math.round(lerp((a >> 16) & 255, (b >> 16) & 255, clamp));
  const g = Math.round(lerp((a >> 8) & 255, (b >> 8) & 255, clamp));
  const bl = Math.round(lerp(a & 255, b & 255, clamp));
  return `rgb(${r},${g},${bl})`;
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
        kind
      });
    }
  }

  update(dt, physics) {
    this.time += dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 24);

    // Emit continuous rocket particles while boosting
    if (physics.isBoosting && physics.phase === 'FLYING') {
      const cosA = Math.cos(physics.angle);
      const sinA = Math.sin(physics.angle);
      const bx = physics.x - cosA * 1.6;
      const by = physics.y - sinA * 1.6;
      const isSpaceEngine = physics.upgradeLevels.booster >= 5;

      for (let i = 0; i < 2; i++) {
        this.particles.push({
          x: bx + (Math.random() - 0.5) * 0.6,
          y: by + (Math.random() - 0.5) * 0.6,
          vx: -cosA * (16 + Math.random() * 10) + (Math.random() - 0.5) * 3,
          vy: -sinA * (16 + Math.random() * 10) + (Math.random() - 0.5) * 3,
          color: isSpaceEngine
            ? (i === 0 ? '#5ce1ff' : '#ffffff')
            : (i === 0 ? '#ff7b00' : '#fff066'),
          size: 5 + Math.random() * 5,
          gravity: -1.5,
          life: 0.28 + Math.random() * 0.16,
          maxLife: 0.44,
          kind: 'flame'
        });
      }
      if (Math.random() < 0.65) {
        this.particles.push({
          x: bx - cosA * 0.8,
          y: by - sinA * 0.8,
          vx: -cosA * 6,
          vy: -sinA * 6 + 1.5,
          color: 'rgba(240,245,255,0.65)',
          size: 7 + Math.random() * 6,
          gravity: -2,
          life: 0.55,
          maxLife: 0.55,
          kind: 'smoke'
        });
      }
    }

    // Update particles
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
    }

    // Update popups
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const pop = this.popups[i];
      pop.life -= dt;
      pop.y += 5.5 * dt;
      if (pop.life <= 0) this.popups.splice(i, 1);
    }

    // Smooth dynamic camera following Kiwi
    const speed = Math.hypot(physics.vx, physics.vy);
    const minDim = Math.min(this.width, this.height);
    const baseZoom = Math.max(0.68, Math.min(1.15, minDim / 410));

    let targetZoom = baseZoom;
    if (physics.phase === 'AIMING') {
      targetZoom = baseZoom * 0.96;
    } else {
      const speedZoom = Math.min(0.32, speed / 210);
      const altZoom = Math.min(0.24, physics.y / 800);
      targetZoom = baseZoom * Math.max(0.55, 1.0 - speedZoom - altZoom);
    }
    this.zoom += (targetZoom - this.zoom) * Math.min(1, dt * 4.5);

    const lookAheadX = physics.phase === 'AIMING' ? 14 : Math.min(26, Math.max(8, physics.vx * 0.42));
    const targetCamX = physics.x + lookAheadX;
    const minVisibleY = (this.height * 0.25) / (PHYSICS.PIXELS_PER_METER * this.zoom);
    const targetCamY = Math.max(minVisibleY, physics.y + 4);

    if (physics.phase === 'AIMING') {
      this.camX += (targetCamX - this.camX) * Math.min(1, dt * 8);
      this.camY += (targetCamY - this.camY) * Math.min(1, dt * 8);
    } else {
      this.camX += (targetCamX - this.camX) * Math.min(1, dt * 10);
      this.camY += (targetCamY - this.camY) * Math.min(1, dt * 8);
    }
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

    const spaceFactor = physics.getSpaceFactor(this.camY);
    const stratoFactor = Math.max(0, Math.min(1, (this.camY - 120) / (PHYSICS.SPACE_START_ALT - 120)));

    // 1) Sky -> Stratosphere -> Outer Space Gradient
    const topCol = lerpColor(lerpColor('#1d74d1', '#0b1e59', stratoFactor), '#020412', spaceFactor);
    const midCol = lerpColor(lerpColor('#58b6f7', '#1c4da1', stratoFactor), '#091233', spaceFactor);
    const botCol = lerpColor(lerpColor('#b5e8ff', '#539de0', stratoFactor), '#15295c', spaceFactor);

    const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
    skyGrad.addColorStop(0, topCol);
    skyGrad.addColorStop(0.58, midCol);
    skyGrad.addColorStop(1, botCol);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);

    // 2) Sun or Outer Space Stars, Moon & Earth Curve
    this._drawCelestial(ctx, w, h, stratoFactor, spaceFactor, world);

    // 3) Clouds (fade out in space)
    if (spaceFactor < 0.92 && world) {
      this._drawClouds(ctx, world, 1 - spaceFactor);
    }

    // 4) Parallax Country Hills & Landmarks + Ground/Ocean
    this._drawLandscape(ctx, w, h, physics);

    // 5) Starting Cliff & Launcher in New Zealand
    this._drawCliffAndLauncher(ctx, physics);

    // 6) Space Shuttle at Goal (8500m)
    this._drawSpaceShuttlePad(ctx);

    // 7) Interactive World Pickups (Cash, Fuel, Updrafts, Balloons, Space Stars)
    if (world && !isMenuBackdrop) {
      this._drawWorldItems(ctx, world);
    }

    // 8) Particles behind/around Kiwi
    this._drawParticles(ctx);

    // 9) Aiming guide arc
    if (physics.phase === 'AIMING' && !isMenuBackdrop) {
      this._drawAimGuide(ctx, physics);
    }

    // 10) Speed lines when flying super fast
    const speed = Math.hypot(physics.vx, physics.vy);
    if (speed > 48 && physics.phase === 'FLYING') {
      this._drawSpeedLines(ctx, w, h, Math.min(1, (speed - 48) / 55));
    }

    // 11) The Kiwi Bird with all visible upgrades!
    if (!isMenuBackdrop) {
      this._drawKiwi(ctx, physics);
    }

    // 12) Floating Comic Popups
    this._drawPopups(ctx);

    ctx.restore();
  }

  _drawCelestial(ctx, w, h, strato, space, world) {
    // Twinkling stars appear from stratosphere upwards
    const starAlpha = Math.max(0, Math.min(1, strato * 0.45 + space * 0.95));
    if (starAlpha > 0.02 && world) {
      ctx.save();
      for (const s of world.stars) {
        const tw = 0.55 + 0.45 * Math.sin(this.time * s.speed + s.twinkle);
        ctx.fillStyle = `rgba(255,255,240,${(starAlpha * tw).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(s.rx * w, s.ry * h, s.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Bright comic Sun (fades out into moon/planet in deep space)
    if (space < 0.8) {
      const sunX = w * 0.82;
      const sunY = h * 0.18 + space * h * 0.25;
      ctx.save();
      ctx.globalAlpha = 1 - space;
      const sunGlow = ctx.createRadialGradient(sunX, sunY, 12, sunX, sunY, 72);
      sunGlow.addColorStop(0, 'rgba(255, 245, 160, 0.95)');
      sunGlow.addColorStop(0.5, 'rgba(255, 224, 90, 0.35)');
      sunGlow.addColorStop(1, 'rgba(255, 224, 90, 0)');
      ctx.fillStyle = sunGlow;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 72, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fff185';
      ctx.beginPath();
      ctx.arc(sunX, sunY, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Space Moon & Ringed Planet + Earth Glow at bottom when in space!
    if (space > 0.15) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, (space - 0.15) * 1.4);

      // Crescent Moon
      const mx = w * 0.18;
      const my = h * 0.22;
      ctx.fillStyle = '#f4f2d8';
      ctx.beginPath();
      ctx.arc(mx, my, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#060c24';
      ctx.beginPath();
      ctx.arc(mx + 11, my - 5, 24, 0, Math.PI * 2);
      ctx.fill();

      // Ringed Planet
      const px = w * 0.78;
      const py = h * 0.24;
      ctx.fillStyle = '#e08b55';
      ctx.beginPath();
      ctx.arc(px, py, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 220, 170, 0.75)';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(px, py, 32, 8, -0.22, 0, Math.PI * 2);
      ctx.stroke();

      // Glowing blue Earth atmospheric horizon below
      const earthGrad = ctx.createRadialGradient(w * 0.5, h * 2.15, h * 1.1, w * 0.5, h * 2.15, h * 1.42);
      earthGrad.addColorStop(0, 'rgba(56, 165, 255, 0.45)');
      earthGrad.addColorStop(0.65, 'rgba(30, 120, 230, 0.18)');
      earthGrad.addColorStop(1, 'rgba(30, 120, 230, 0)');
      ctx.fillStyle = earthGrad;
      ctx.fillRect(0, h * 0.55, w, h * 0.45);
      ctx.restore();
    }
  }

  _drawClouds(ctx, world, alpha) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(0.88, alpha * 0.88));
    for (const c of world.clouds) {
      const p = this.worldToScreen(c.x, c.y);
      if (p.x < -140 || p.x > this.width + 140 || p.y < -90 || p.y > this.height + 90) continue;
      const r = 18 * c.scale * this.zoom;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.arc(p.x + r * 0.85, p.y - r * 0.25, r * 1.15, 0, Math.PI * 2);
      ctx.arc(p.x + r * 1.85, p.y, r * 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawLandscape(ctx, w, h, physics) {
    const groundPt = this.worldToScreen(this.camX, 0);
    const groundY = groundPt.y;
    if (groundY > h + 280) return; // High up in space, ground is far below

    const country = getCountryAtDistance(Math.max(0, this.camX));

    // Distant Parallax Hills
    ctx.save();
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

    // Country-specific silhouette landmarks in the background!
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

    // Actual Ground / Ocean Surface segmented per country across visible viewport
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

      // Ground body
      const grad = ctx.createLinearGradient(0, groundY, 0, Math.max(groundY + 120, h));
      grad.addColorStop(0, c.groundTop);
      grad.addColorStop(1, c.groundDark);
      ctx.fillStyle = grad;
      ctx.fillRect(x1 - 1, groundY, x2 - x1 + 2, h - groundY + 30);

      // Top edge accent (waves for ocean, grass/asphalt strip for land)
      if (c.water) {
        ctx.strokeStyle = 'rgba(255,255,255,0.65)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (let wx = x1; wx <= x2; wx += 14) {
          const wy = groundY + Math.sin(wx * 0.06 + this.time * 4) * 3;
          if (wx === x1) ctx.moveTo(wx, wy);
          else ctx.lineTo(wx, wy);
        }
        ctx.stroke();
      } else {
        ctx.fillStyle = 'rgba(255,255,255,0.18)';
        ctx.fillRect(x1 - 1, groundY, x2 - x1 + 2, 5);
      }

      // Country Border Signpost
      if (i > 0 && segStart >= minWorldX && segStart <= maxWorldX) {
        const sp = this.worldToScreen(segStart, 0);
        ctx.fillStyle = '#5d3a1a';
        ctx.fillRect(sp.x - 3, sp.y - 54 * this.zoom, 6, 54 * this.zoom);
        ctx.fillStyle = '#fff7d6';
        ctx.strokeStyle = '#2c1810';
        ctx.lineWidth = 2.5;
        const bw = 110 * this.zoom;
        const bh = 28 * this.zoom;
        ctx.beginPath();
        ctx.roundRect(sp.x - bw / 2, sp.y - 68 * this.zoom, bw, bh, 6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#2c1810';
        ctx.font = `800 ${Math.max(10, Math.round(11 * this.zoom))}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${c.flag} ${c.name}`, sp.x, sp.y - 54 * this.zoom);
      }
    }

    // Distance ruler posts every 100m
    const firstMark = Math.max(100, Math.floor(minWorldX / 100) * 100);
    ctx.font = `700 ${Math.max(9, Math.round(10 * this.zoom))}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    for (let m = firstMark; m <= maxWorldX; m += 100) {
      if (m <= 0) continue;
      const p = this.worldToScreen(m, 0);
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.fillRect(p.x - 1, p.y, 2, 10);
      ctx.fillText(`${m}m`, p.x, p.y + 22);
    }

    ctx.restore();
  }

  _drawCountryLandmarks(ctx, groundY, country) {
    const z = this.zoom;
    ctx.save();
    ctx.fillStyle = 'rgba(20, 35, 55, 0.22)';

    const spacing = 420;
    const parallax = this.camX * 2.2;
    const offset = -((parallax % spacing) + spacing) % spacing;

    for (let x = offset - 100; x < this.width + 250; x += spacing) {
      if (country.landmark === 'nz') {
        // Cute fluffy sheep silhouettes on NZ hills
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.beginPath();
        ctx.arc(x, groundY - 26 * z, 7 * z, 0, Math.PI * 2);
        ctx.arc(x + 7 * z, groundY - 27 * z, 6 * z, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#333';
        ctx.beginPath();
        ctx.arc(x + 12 * z, groundY - 27 * z, 3.5 * z, 0, Math.PI * 2);
        ctx.fill();
      } else if (country.landmark === 'pacific') {
        // Palm island
        ctx.fillStyle = '#e8c474';
        ctx.beginPath();
        ctx.arc(x, groundY - 12 * z, 28 * z, Math.PI, 0);
        ctx.fill();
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
        // Sydney Opera House sails silhouette
        ctx.fillStyle = 'rgba(255,248,235,0.65)';
        ctx.beginPath();
        ctx.moveTo(x, groundY - 28 * z);
        ctx.quadraticCurveTo(x + 14 * z, groundY - 82 * z, x + 36 * z, groundY - 28 * z);
        ctx.quadraticCurveTo(x + 50 * z, groundY - 94 * z, x + 76 * z, groundY - 28 * z);
        ctx.quadraticCurveTo(x + 88 * z, groundY - 68 * z, x + 104 * z, groundY - 28 * z);
        ctx.closePath();
        ctx.fill();
      } else if (country.landmark === 'japan') {
        // Mount Fuji
        ctx.fillStyle = 'rgba(65, 86, 130, 0.55)';
        ctx.beginPath();
        ctx.moveTo(x - 65 * z, groundY - 22 * z);
        ctx.lineTo(x - 14 * z, groundY - 115 * z);
        ctx.lineTo(x + 14 * z, groundY - 115 * z);
        ctx.lineTo(x + 65 * z, groundY - 22 * z);
        ctx.closePath();
        ctx.fill();
        // Snow cap
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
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
        // Eiffel Tower silhouette
        ctx.fillStyle = 'rgba(55, 65, 82, 0.55)';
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
        // Manhattan Skyline + Empire State + Statue of Liberty!
        ctx.fillStyle = 'rgba(42, 58, 82, 0.72)';
        // Skyscrapers
        ctx.fillRect(x - 45 * z, groundY - 98 * z, 22 * z, 80 * z);
        ctx.fillRect(x - 18 * z, groundY - 130 * z, 28 * z, 112 * z);
        ctx.fillRect(x - 7 * z, groundY - 156 * z, 6 * z, 28 * z); // Empire State spire
        ctx.fillRect(x + 18 * z, groundY - 88 * z, 26 * z, 70 * z);
        // Glowing windows
        ctx.fillStyle = 'rgba(255, 232, 130, 0.65)';
        for (let wy = 0; wy < 5; wy++) {
          ctx.fillRect(x - 12 * z, groundY - 120 * z + wy * 16 * z, 5 * z, 7 * z);
          ctx.fillRect(x - 2 * z, groundY - 120 * z + wy * 16 * z, 5 * z, 7 * z);
        }
        // Statue of Liberty!
        const lx = x + 78 * z;
        ctx.fillStyle = '#5eb8a2';
        ctx.fillRect(lx - 10 * z, groundY - 46 * z, 20 * z, 28 * z); // pedestal
        ctx.beginPath();
        ctx.moveTo(lx - 9 * z, groundY - 46 * z);
        ctx.lineTo(lx - 4 * z, groundY - 90 * z);
        ctx.lineTo(lx + 4 * z, groundY - 90 * z);
        ctx.lineTo(lx + 9 * z, groundY - 46 * z);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(lx, groundY - 95 * z, 5.5 * z, 0, Math.PI * 2);
        ctx.fill();
        // Raised Torch arm
        ctx.strokeStyle = '#5eb8a2';
        ctx.lineWidth = 3 * z;
        ctx.beginPath();
        ctx.moveTo(lx + 4 * z, groundY - 84 * z);
        ctx.lineTo(lx + 11 * z, groundY - 112 * z);
        ctx.stroke();
        ctx.fillStyle = '#ffbe2e';
        ctx.beginPath();
        ctx.arc(lx + 11 * z, groundY - 116 * z, 4 * z, 0, Math.PI * 2);
        ctx.fill();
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

    ctx.save();
    // Rocky cliff body
    const cliffGrad = ctx.createLinearGradient(topLeft.x, topRight.y, topRight.x, botRight.y);
    cliffGrad.addColorStop(0, '#8b6f52');
    cliffGrad.addColorStop(1, '#59422e');
    ctx.fillStyle = cliffGrad;
    ctx.beginPath();
    ctx.moveTo(topLeft.x, botRight.y + 40);
    ctx.lineTo(topLeft.x, topRight.y);
    ctx.lineTo(topRight.x, topRight.y);
    ctx.lineTo(topRight.x + 12 * this.zoom, botRight.y + 40);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#2c1810';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Lush NZ grass cap on top of cliff
    ctx.fillStyle = '#56b349';
    ctx.fillRect(topLeft.x, topRight.y - 4, topRight.x - topLeft.x + 2, 12 * this.zoom);

    // Draw Equipped Launcher at the edge of the cliff!
    const lx = topRight.x - 16 * this.zoom;
    const ly = topRight.y;
    const z = this.zoom;
    const lv = physics.upgradeLevels.launcher;

    if (lv === 1) {
      // Springboard
      ctx.fillStyle = '#8b5a2b';
      ctx.fillRect(lx - 18 * z, ly - 5 * z, 34 * z, 6 * z);
      ctx.strokeStyle = '#555';
      ctx.lineWidth = 3 * z;
      ctx.beginPath();
      ctx.moveTo(lx + 6 * z, ly);
      ctx.lineTo(lx + 6 * z, ly - 10 * z);
      ctx.stroke();
    } else if (lv === 2) {
      // Trampoline
      ctx.strokeStyle = '#2c1810';
      ctx.lineWidth = 3 * z;
      ctx.beginPath();
      ctx.moveTo(lx - 16 * z, ly);
      ctx.lineTo(lx - 16 * z, ly - 12 * z);
      ctx.moveTo(lx + 16 * z, ly);
      ctx.lineTo(lx + 16 * z, ly - 12 * z);
      ctx.stroke();
      ctx.fillStyle = '#ff5252';
      ctx.fillRect(lx - 20 * z, ly - 16 * z, 40 * z, 6 * z);
    } else if (lv === 3) {
      // Giant Wooden Slingshot
      ctx.strokeStyle = '#6e4219';
      ctx.lineWidth = 7 * z;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(lx, ly - 18 * z);
      ctx.lineTo(lx - 10 * z, ly - 34 * z);
      ctx.moveTo(lx, ly - 18 * z);
      ctx.lineTo(lx + 10 * z, ly - 34 * z);
      ctx.stroke();
      // Rubber band
      ctx.strokeStyle = '#e74c3c';
      ctx.lineWidth = 3 * z;
      ctx.beginPath();
      ctx.moveTo(lx - 10 * z, ly - 32 * z);
      ctx.lineTo(lx - 20 * z, ly - 22 * z);
      ctx.lineTo(lx + 10 * z, ly - 32 * z);
      ctx.stroke();
    } else if (lv === 4) {
      // Catapult
      ctx.fillStyle = '#6e4219';
      ctx.fillRect(lx - 22 * z, ly - 10 * z, 42 * z, 10 * z);
      ctx.strokeStyle = '#8b5a2b';
      ctx.lineWidth = 6 * z;
      ctx.beginPath();
      ctx.moveTo(lx + 4 * z, ly - 10 * z);
      ctx.lineTo(lx - 22 * z, ly - 34 * z);
      ctx.stroke();
      ctx.fillStyle = '#333';
      ctx.beginPath();
      ctx.arc(lx - 14 * z, ly, 7 * z, 0, Math.PI * 2);
      ctx.arc(lx + 12 * z, ly, 7 * z, 0, Math.PI * 2);
      ctx.fill();
    } else if (lv >= 5) {
      // MEGA CANNON!
      ctx.save();
      ctx.translate(lx, ly - 14 * z);
      ctx.rotate(-physics.aimAngle);
      ctx.fillStyle = '#2c3e50';
      ctx.strokeStyle = '#111';
      ctx.lineWidth = 3 * z;
      ctx.beginPath();
      ctx.roundRect(-20 * z, -12 * z, 52 * z, 24 * z, 8 * z);
      ctx.fill();
      ctx.stroke();
      // Gold cannon rings
      ctx.fillStyle = '#f1c40f';
      ctx.fillRect(16 * z, -13 * z, 7 * z, 26 * z);
      ctx.fillRect(-10 * z, -13 * z, 5 * z, 26 * z);
      ctx.restore();
      // Cannon wheel
      ctx.fillStyle = '#8b5a2b';
      ctx.strokeStyle = '#2c1810';
      ctx.lineWidth = 3 * z;
      ctx.beginPath();
      ctx.arc(lx - 4 * z, ly - 8 * z, 11 * z, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }

  _drawSpaceShuttlePad(ctx) {
    const pad = this.worldToScreen(GOAL_DISTANCE, 0);
    if (pad.x < -200 || pad.x > this.width + 250) return;

    const z = this.zoom;
    ctx.save();

    // Launch Tower (red steel truss)
    ctx.strokeStyle = '#c0392b';
    ctx.lineWidth = 3.5 * z;
    ctx.strokeRect(pad.x - 52 * z, pad.y - 160 * z, 24 * z, 160 * z);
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
    ctx.roundRect(pad.x - 14 * z, pad.y - 145 * z, 24 * z, 130 * z, [14 * z, 14 * z, 4 * z, 4 * z]);
    ctx.fill();
    ctx.stroke();

    // White Space Shuttle Orbiter!
    ctx.fillStyle = '#f8f9fa';
    ctx.beginPath();
    ctx.moveTo(pad.x + 8 * z, pad.y - 130 * z);
    ctx.lineTo(pad.x + 26 * z, pad.y - 82 * z);
    ctx.lineTo(pad.x + 42 * z, pad.y - 25 * z);
    ctx.lineTo(pad.x - 22 * z, pad.y - 25 * z);
    ctx.lineTo(pad.x - 6 * z, pad.y - 82 * z);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cockpit window
    ctx.fillStyle = '#1e272e';
    ctx.beginPath();
    ctx.arc(pad.x + 8 * z, pad.y - 102 * z, 6 * z, 0, Math.PI * 2);
    ctx.fill();

    // Glowing beacon
    const pulse = 0.5 + 0.5 * Math.sin(this.time * 5);
    ctx.fillStyle = `rgba(255, 224, 70, ${0.3 + pulse * 0.4})`;
    ctx.beginPath();
    ctx.arc(pad.x + 8 * z, pad.y - 165 * z, 18 * z, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fff';
    ctx.font = `900 ${Math.max(11, Math.round(13 * z))}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('🚀 SPACE SHUTTLE ZIEL!', pad.x + 8 * z, pad.y - 185 * z);

    ctx.restore();
  }

  _drawAimGuide(ctx, physics) {
    const p = this.worldToScreen(0.4, physics.cliffTier.height + 1.2);
    const len = (55 + physics.aimPower * 65) * this.zoom;
    const dx = Math.cos(physics.aimAngle);
    const dy = -Math.sin(physics.aimAngle);

    ctx.save();
    // Dotted trajectory arc preview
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

    // Power bar right next to Kiwi
    const barX = p.x - 52 * this.zoom;
    const barY = p.y - 44 * this.zoom;
    const barW = 12 * this.zoom;
    const barH = 68 * this.zoom;
    const normPow = (physics.aimPower - 0.78) / 0.22;

    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW, barH, 6);
    ctx.fill();

    const fillH = Math.max(6, barH * normPow);
    const powColor = normPow > 0.75 ? '#2ecc71' : normPow > 0.4 ? '#f1c40f' : '#e74c3c';
    ctx.fillStyle = powColor;
    ctx.beginPath();
    ctx.roundRect(barX + 2, barY + barH - fillH + 2, barW - 4, fillH - 4, 4);
    ctx.fill();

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
        // Golden Money Bag
        ctx.fillStyle = '#ffd54f';
        ctx.strokeStyle = '#5c3c00';
        ctx.lineWidth = 2.5 * z;
        ctx.beginPath();
        ctx.arc(p.x, p.y + 2 * z, 12 * z, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#5c3c00';
        ctx.font = `900 ${Math.max(10, Math.round(13 * z))}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('$', p.x, p.y + 3 * z);
      } else if (it.type === 'star') {
        // Glowing Space Star
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(this.time * 1.5 + it.bobOffset);
        ctx.fillStyle = '#fff066';
        ctx.strokeStyle = '#ff9800';
        ctx.lineWidth = 2.5 * z;
        ctx.beginPath();
        for (let k = 0; k < 10; k++) {
          const r = (k % 2 === 0 ? 15 : 7) * z;
          const a = (k * Math.PI) / 5;
          if (k === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      } else if (it.type === 'fuel') {
        // Red Fuel Can
        ctx.fillStyle = '#e53935';
        ctx.strokeStyle = '#2c1810';
        ctx.lineWidth = 2.5 * z;
        ctx.beginPath();
        ctx.roundRect(p.x - 11 * z, p.y - 13 * z, 22 * z, 26 * z, 5 * z);
        ctx.fill();
        ctx.stroke();
        // Nozzle
        ctx.fillStyle = '#ffd54f';
        ctx.fillRect(p.x + 2 * z, p.y - 18 * z, 6 * z, 6 * z);
        ctx.fillStyle = '#ffffff';
        ctx.font = `900 ${Math.max(9, Math.round(12 * z))}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('⛽', p.x, p.y + 1 * z);
      } else if (it.type === 'updraft') {
        // Glowing Updraft Wind Ring
        const pulse = 1 + Math.sin(this.time * 5 + it.bobOffset) * 0.1;
        ctx.strokeStyle = 'rgba(130, 245, 255, 0.9)';
        ctx.lineWidth = 4 * z;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, 20 * z * pulse, 10 * z * pulse, 0, 0, Math.PI * 2);
        ctx.stroke();
        // Up arrows
        ctx.fillStyle = '#e0ffff';
        ctx.font = `900 ${Math.max(11, Math.round(16 * z))}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('▲', p.x, p.y - 2 * z);
      } else if (it.type === 'balloon') {
        // Striped Hot-Air Balloon
        ctx.fillStyle = it.color || '#ff5252';
        ctx.strokeStyle = '#2c1810';
        ctx.lineWidth = 2.5 * z;
        ctx.beginPath();
        ctx.arc(p.x, p.y - 4 * z, 20 * z, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Highlight stripe
        ctx.fillStyle = 'rgba(255,255,255,0.38)';
        ctx.beginPath();
        ctx.ellipse(p.x, p.y - 4 * z, 8 * z, 19 * z, 0, 0, Math.PI * 2);
        ctx.fill();
        // Basket
        ctx.fillStyle = '#8b5a2b';
        ctx.fillRect(p.x - 6 * z, p.y + 18 * z, 12 * z, 9 * z);
        ctx.strokeRect(p.x - 6 * z, p.y + 18 * z, 12 * z, 9 * z);
      }
    }
    ctx.restore();
  }

  _drawKiwi(ctx, physics) {
    const p = this.worldToScreen(physics.x, physics.y);
    const z = this.zoom * 1.05;
    const gliderLv = physics.upgradeLevels.glider;
    const boosterLv = physics.upgradeLevels.booster;
    const bounceLv = physics.upgradeLevels.bounce;

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(-physics.angle);

    // 1) Bounce Gear under feet
    if (bounceLv >= 3) {
      // Pogo Stick / Spring
      ctx.strokeStyle = '#e74c3c';
      ctx.lineWidth = 3.5 * z;
      ctx.beginPath();
      ctx.moveTo(0, 12 * z);
      ctx.lineTo(0, 26 * z);
      ctx.stroke();
      ctx.strokeStyle = '#ffd54f';
      ctx.lineWidth = 2.5 * z;
      ctx.beginPath();
      ctx.moveTo(-6 * z, 26 * z);
      ctx.lineTo(6 * z, 26 * z);
      ctx.stroke();
    } else if (bounceLv >= 1) {
      // Little spring coils
      ctx.strokeStyle = '#f1c40f';
      ctx.lineWidth = 2.5 * z;
      ctx.beginPath();
      ctx.moveTo(-4 * z, 14 * z);
      ctx.lineTo(-4 * z, 20 * z);
      ctx.moveTo(4 * z, 14 * z);
      ctx.lineTo(4 * z, 20 * z);
      ctx.stroke();
    }

    // 2) Glider / Wings on back
    if (gliderLv === 1) {
      // Paper Kite + tail
      ctx.fillStyle = '#ff6b4a';
      ctx.strokeStyle = '#2c1810';
      ctx.lineWidth = 2.5 * z;
      ctx.beginPath();
      ctx.moveTo(-26 * z, -14 * z);
      ctx.lineTo(14 * z, -24 * z);
      ctx.lineTo(4 * z, -6 * z);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (gliderLv === 2) {
      // Cardboard Wings
      ctx.fillStyle = '#d4a36a';
      ctx.strokeStyle = '#2c1810';
      ctx.lineWidth = 2.5 * z;
      ctx.beginPath();
      ctx.roundRect(-24 * z, -22 * z, 38 * z, 12 * z, 4 * z);
      ctx.fill();
      ctx.stroke();
    } else if (gliderLv === 3) {
      // Hang Glider Delta Wing
      ctx.fillStyle = '#ff9800';
      ctx.strokeStyle = '#2c1810';
      ctx.lineWidth = 2.5 * z;
      ctx.beginPath();
      ctx.moveTo(-30 * z, -16 * z);
      ctx.lineTo(22 * z, -24 * z);
      ctx.lineTo(6 * z, -8 * z);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (gliderLv === 4) {
      // Carbon Glider
      ctx.fillStyle = '#2c3e50';
      ctx.strokeStyle = '#00e5ff';
      ctx.lineWidth = 2.5 * z;
      ctx.beginPath();
      ctx.moveTo(-34 * z, -15 * z);
      ctx.lineTo(26 * z, -25 * z);
      ctx.lineTo(8 * z, -7 * z);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (gliderLv >= 5) {
      // Space Wings!
      ctx.fillStyle = '#f5f6fa';
      ctx.strokeStyle = '#ffd54f';
      ctx.lineWidth = 3 * z;
      ctx.beginPath();
      ctx.moveTo(-38 * z, -14 * z);
      ctx.lineTo(28 * z, -26 * z);
      ctx.lineTo(12 * z, -6 * z);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // 3) Booster / Rocket Pack
    if (boosterLv >= 1) {
      const bCol = boosterLv >= 5 ? '#3498db' : boosterLv >= 4 ? '#95a5a6' : '#d63031';
      ctx.fillStyle = bCol;
      ctx.strokeStyle = '#2c1810';
      ctx.lineWidth = 2.4 * z;
      ctx.beginPath();
      ctx.roundRect(-24 * z, -4 * z, 18 * z, 11 * z, 4 * z);
      ctx.fill();
      ctx.stroke();

      // Active Flame Cone
      if (physics.isBoosting) {
        const flicker = 0.8 + Math.random() * 0.45;
        ctx.fillStyle = boosterLv >= 5 ? '#5ce1ff' : '#ff7b00';
        ctx.beginPath();
        ctx.moveTo(-24 * z, -3 * z);
        ctx.lineTo(-24 * z - (22 + boosterLv * 5) * z * flicker, 1.5 * z);
        ctx.lineTo(-24 * z, 6 * z);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#fff59d';
        ctx.beginPath();
        ctx.moveTo(-24 * z, -1 * z);
        ctx.lineTo(-24 * z - (12 + boosterLv * 3) * z * flicker, 1.5 * z);
        ctx.lineTo(-24 * z, 4 * z);
        ctx.closePath();
        ctx.fill();
      }
    }

    // 4) Kicking Kiwi Feet
    const kick = physics.phase === 'FLYING' ? Math.sin(this.time * 18) * 4 * z : 0;
    ctx.strokeStyle = '#e69b35';
    ctx.lineWidth = 3 * z;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-3 * z, 10 * z);
    ctx.lineTo(-7 * z + kick, 18 * z);
    ctx.moveTo(4 * z, 10 * z);
    ctx.lineTo(2 * z - kick, 18 * z);
    ctx.stroke();

    // 5) Kiwi Round Fuzzy Body
    ctx.fillStyle = '#8d5524';
    ctx.strokeStyle = '#2c1810';
    ctx.lineWidth = 2.8 * z;
    ctx.beginPath();
    ctx.ellipse(0, 2 * z, 16 * z, 13 * z, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Belly highlight
    ctx.fillStyle = '#aa6c36';
    ctx.beginPath();
    ctx.ellipse(0, 5 * z, 10 * z, 7.5 * z, 0, 0, Math.PI * 2);
    ctx.fill();

    // 6) Long Curved Kiwi Beak
    ctx.fillStyle = '#f3b63a';
    ctx.strokeStyle = '#2c1810';
    ctx.lineWidth = 2.4 * z;
    ctx.beginPath();
    ctx.moveTo(19 * z, -5 * z);
    ctx.quadraticCurveTo(32 * z, -2 * z, 38 * z, 4 * z);
    ctx.quadraticCurveTo(30 * z, 3 * z, 18 * z, 1 * z);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 7) Kiwi Head
    ctx.fillStyle = '#8d5524';
    ctx.beginPath();
    ctx.arc(14 * z, -5 * z, 10 * z, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 8) Eye (Expressive!)
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(17 * z, -7 * z, 4.4 * z, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (physics.dizzy) {
      // X-eyes on dizzy crash
      ctx.strokeStyle = '#111';
      ctx.lineWidth = 2 * z;
      ctx.beginPath();
      ctx.moveTo(15 * z, -9 * z);
      ctx.lineTo(19 * z, -5 * z);
      ctx.moveTo(19 * z, -9 * z);
      ctx.lineTo(15 * z, -5 * z);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#1a1a1a';
      ctx.beginPath();
      ctx.arc(18.2 * z, -7 * z, 2.2 * z, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(19 * z, -7.8 * z, 0.9 * z, 0, Math.PI * 2);
      ctx.fill();
    }

    // 9) Aviator Goggles or Space Helmet!
    const inSpace = physics.y >= PHYSICS.SPACE_START_ALT || gliderLv >= 5;
    if (inSpace) {
      // Translucent Astronaut Bubble Helmet!
      ctx.fillStyle = 'rgba(180, 240, 255, 0.28)';
      ctx.strokeStyle = '#e0f7fa';
      ctx.lineWidth = 2.2 * z;
      ctx.beginPath();
      ctx.arc(15 * z, -5 * z, 14.5 * z, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (gliderLv >= 2) {
      // Aviator goggle strap
      ctx.strokeStyle = '#2c1810';
      ctx.lineWidth = 3 * z;
      ctx.beginPath();
      ctx.moveTo(4 * z, -7 * z);
      ctx.lineTo(13 * z, -7 * z);
      ctx.stroke();
    }

    ctx.restore();
  }

  _drawParticles(ctx) {
    ctx.save();
    for (const p of this.particles) {
      const sp = this.worldToScreen(p.x, p.y);
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, p.size * this.zoom * (0.4 + 0.6 * alpha), 0, Math.PI * 2);
      ctx.fill();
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
