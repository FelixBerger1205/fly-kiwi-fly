import { UPGRADES } from './config.js';
import { loadSave, writeSave, resetSave } from './storage.js';
import { Controls } from './controls.js';
import { SoundEngine } from './audio.js';
import { World, evaluateAchievements } from './world.js';
import { FlightPhysics } from './physics.js';
import { Renderer } from './renderer.js';
import { UIController } from './ui.js';

let save = loadSave();

const canvas = document.getElementById('game-canvas');
const renderer = new Renderer(canvas);
const physics = new FlightPhysics();
const world = new World();
const audio = new SoundEngine(save.settings);
const controls = new Controls(save.settings, () => writeSave(save));

// App state: 'INTRO' | 'MENU' | 'PLAYING' | 'SUMMARY' | 'SHOP' | 'ACH' | 'VICTORY'
let appState = 'MENU';
let paused = false;
let stateBeforeSettings = 'MENU';

const ui = new UIController({
  onFinishIntro() {
    audio.unlock();
    save.introSeen = true;
    writeSave(save);
    openMenu();
  },
  onReplayIntro() {
    ui.el.settingsOverlay.classList.add('hidden');
    paused = false;
    appState = 'INTRO';
    ui.showIntro();
  },
  async onStartFlight() {
    audio.unlock();
    // Automatically request iOS tilt permission inside the user's "FLIEGEN!" tap if still pending
    if (save.settings.tiltEnabled && controls.needsPermission && controls.permissionState === 'prompt') {
      await controls.requestTiltPermission();
    }
    startFlight();
  },
  onLaunch() {
    audio.unlock();
    if (appState === 'PLAYING' && physics.phase === 'AIMING') {
      physics.triggerLaunch();
    }
  },
  onBoostChange(active) {
    audio.unlock();
    controls.touchBoost = active;
  },
  onTouchPitch(dir) {
    controls.touchPitch = dir;
  },
  onOpenShop() {
    audio.unlock();
    audio.setRocketActive(false);
    paused = false;
    appState = 'SHOP';
    ui.showShop(save);
  },
  onBuyUpgrade(key) {
    audio.unlock();
    const cat = UPGRADES[key];
    const lv = save.upgrades[key] || 0;
    if (lv >= cat.tiers.length - 1) return;
    const next = cat.tiers[lv + 1];
    if (save.money < next.cost) return;

    save.money -= next.cost;
    save.upgrades[key] = lv + 1;

    // Check if maxed_out achievement just unlocked
    const newly = evaluateAchievements(save, null);
    writeSave(save);
    audio.playBuy();
    if (newly.length > 0) {
      audio.playAchievement();
      ui.showToast(`🏆 ${newly[0].title} (+$${newly[0].reward})`);
    }
    ui.showShop(save);
  },
  onOpenAchievements() {
    audio.unlock();
    audio.setRocketActive(false);
    paused = false;
    appState = 'ACH';
    ui.showAchievements(save);
  },
  onCloseModal() {
    openMenu();
  },
  onOpenSettings() {
    audio.unlock();
    stateBeforeSettings = appState;
    if (appState === 'PLAYING') {
      paused = true;
      audio.setRocketActive(false);
    }
    ui.showSettings(save, controls);
  },
  onCloseSettings() {
    ui.el.settingsOverlay.classList.add('hidden');
    if (stateBeforeSettings === 'PLAYING') {
      paused = false;
    } else if (stateBeforeSettings === 'MENU') {
      ui.showMenu(save, controls);
    }
  },
  onReturnMenu() {
    audio.setRocketActive(false);
    paused = false;
    controls.resetTransient();
    openMenu();
  },
  async onRequestTilt() {
    audio.unlock();
    const ok = await controls.requestTiltPermission();
    if (ok) {
      ui.showToast('📱 Neigungssteuerung aktiviert!');
    } else {
      ui.showToast('Sensor konnte nicht aktiviert werden (HTTPS nötig).');
    }
    if (appState === 'MENU') ui.showMenu(save, controls);
    ui.updateSettingsLive(controls);
  },
  onCalibrateTilt() {
    controls.calibrateZero();
    ui.showToast('🎯 Aktuelle Haltung als Nullpunkt gespeichert!');
    ui.updateSettingsLive(controls);
  },
  onResetCalibration() {
    controls.resetCalibration();
    ui.showToast('Kalibrierung zurückgesetzt.');
    ui.updateSettingsLive(controls);
  },
  onSettingChange(key, value) {
    save.settings[key] = value;
    writeSave(save);
    if (key === 'soundEnabled' && !value) {
      audio.setRocketActive(false);
    }
  },
  onResetSave() {
    save = resetSave();
    controls.settings = save.settings;
    audio.settings = save.settings;
    audio.setRocketActive(false);
    paused = false;
    appState = 'INTRO';
    ui.showIntro();
  },
  onCloseVictory() {
    save.victorySeen = true;
    writeSave(save);
    openMenu();
  }
});

function openMenu() {
  appState = 'MENU';
  paused = false;
  controls.resetTransient();
  physics.reset(save);
  world.reset((save.upgrades.booster || 0) > 0);
  renderer.resetEffects();
  renderer.camX = 18;
  renderer.camY = 26;
  ui.showMenu(save, controls);
}

function startFlight() {
  appState = 'PLAYING';
  paused = false;
  controls.resetTransient();
  physics.reset(save);
  world.reset((save.upgrades.booster || 0) > 0);
  renderer.resetEffects();
  renderer.camX = 12;
  renderer.camY = Math.max(20, physics.cliffTier.height);
  ui.showFlightHUD(save, controls);
}

// Tap anywhere on canvas to launch during AIMING phase, or Spacebar on desktop
canvas.addEventListener('pointerdown', () => {
  audio.unlock();
  if (appState === 'PLAYING' && !paused && physics.phase === 'AIMING') {
    physics.triggerLaunch();
  }
});

window.addEventListener('keydown', (e) => {
  if (e.code === 'Space') {
    if (appState === 'PLAYING' && !paused && physics.phase === 'AIMING') {
      e.preventDefault();
      audio.unlock();
      physics.triggerLaunch();
    }
  }
});

window.addEventListener('resize', () => {
  renderer.resize();
  ui.checkOrientation();
});
window.addEventListener('orientationchange', () => {
  setTimeout(() => {
    renderer.resize();
    ui.checkOrientation();
  }, 150);
});

function handlePhysicsEvents(events) {
  for (const ev of events) {
    if (ev.type === 'launch') {
      audio.playLaunch(ev.launcherLv);
      renderer.addShake(ev.launcherLv >= 5 ? 14 : 5);
      renderer.spawnBurst(ev.x, ev.y, ev.launcherLv >= 5 ? 24 : 10, 'smoke');
      if (ev.power > 0.96) {
        renderer.spawnPopup('PERFEKTER START!', ev.x + 6, ev.y + 4, '#69f0ae', 1.15);
      }
    } else if (ev.type === 'pickup') {
      if (ev.kind === 'cash') {
        audio.playCoin(false);
        renderer.spawnBurst(ev.x, ev.y, 8, 'spark');
        renderer.spawnPopup(`+$${ev.value}`, ev.x, ev.y + 2, '#ffe066', 0.95);
      } else if (ev.kind === 'star') {
        audio.playCoin(true);
        renderer.spawnBurst(ev.x, ev.y, 14, 'spark');
        renderer.spawnPopup(`⭐ +$${ev.value}`, ev.x, ev.y + 3, '#fff066', 1.1);
      } else if (ev.kind === 'fuel') {
        audio.playFuel();
        renderer.spawnBurst(ev.x, ev.y, 10, 'spark');
        renderer.spawnPopup('⛽ TREIBSTOFF!', ev.x, ev.y + 2, '#ff8a80', 1.0);
      } else if (ev.kind === 'updraft') {
        audio.playUpdraft();
        renderer.spawnBurst(ev.x, ev.y, 12, 'updraft');
        renderer.spawnPopup('▲ AUFWIND!', ev.x, ev.y + 2, '#80f0ff', 1.0);
      } else if (ev.kind === 'balloon') {
        audio.playBalloon();
        renderer.addShake(6);
        renderer.spawnBurst(ev.x, ev.y, 14, 'confetti');
        renderer.spawnPopup(`🎈 BOUNCE +$${ev.value}`, ev.x, ev.y + 3, '#ff80ab', 1.1);
      }
    } else if (ev.type === 'stunt') {
      audio.playStunt();
      renderer.spawnBurst(ev.x, ev.y, 14, 'confetti');
      renderer.spawnPopup(ev.label, ev.x, ev.y + 4, '#69f0ae', 1.25);
    } else if (ev.type === 'country') {
      audio.playCountry();
      ui.showCountryBanner(ev.country, ev.bonus);
      renderer.spawnBurst(physics.x, physics.y + 3, 20, 'confetti');
    } else if (ev.type === 'bounce') {
      audio.playBounce();
      renderer.addShake(5);
      renderer.spawnBurst(ev.x, ev.y, 10, ev.isWater ? 'water' : 'smoke');
      renderer.spawnPopup('BOUNCE!', ev.x, ev.y + 3, '#ffd54f', 1.1);
    } else if (ev.type === 'crash') {
      audio.setRocketActive(false);
      audio.playCrash(ev.isWater);
      renderer.addShake(ev.hard ? 11 : 5);
      renderer.spawnBurst(ev.x, ev.y, ev.isWater ? 22 : 16, ev.isWater ? 'water' : 'feather');
    } else if (ev.type === 'goal') {
      audio.playVictory();
      renderer.spawnBurst(ev.x, ev.y, 40, 'confetti');
      renderer.spawnPopup('🚀 SPACE SHUTTLE ERREICHT!', ev.x, ev.y + 6, '#ffe066', 1.35);
    } else if (ev.type === 'finished') {
      onFlightFinished(ev);
    }
  }
}

function onFlightFinished(summary) {
  audio.setRocketActive(false);
  controls.resetTransient();

  save.flights += 1;
  save.money += summary.totalCash;
  save.totalDistance += summary.distance;
  save.totalLoops += summary.loops;
  if (summary.distance > save.bestDistance) save.bestDistance = summary.distance;
  if (summary.maxAltitude > save.bestAltitude) save.bestAltitude = summary.maxAltitude;
  for (const cid of summary.newCountries) {
    if (!save.countriesReached.includes(cid)) save.countriesReached.push(cid);
  }

  const newlyUnlocked = evaluateAchievements(save, summary);
  writeSave(save);

  if (newlyUnlocked.length > 0) {
    audio.playAchievement();
  }

  if (summary.reachedGoal && !save.victorySeen) {
    appState = 'VICTORY';
    ui.showVictory();
  } else {
    appState = 'SUMMARY';
    ui.showSummary(summary, save, newlyUnlocked);
  }
}

// Register Service Worker for Offline PWA support
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

// Initial Screen
ui.checkOrientation();
if (!save.introSeen) {
  appState = 'INTRO';
  physics.reset(save);
  world.reset(false);
  ui.showIntro();
} else {
  openMenu();
}

// Main 60 FPS Loop
let lastTime = performance.now();
function loop(now) {
  const rawDt = (now - lastTime) / 1000;
  lastTime = now;
  const dt = Math.min(0.05, Math.max(0.001, rawDt));

  controls.update(dt);
  ui.updateSettingsLive(controls);

  if (appState === 'PLAYING' && !paused) {
    const pitchInput = controls.getPitchInput();
    const boostPressed = controls.isBoostPressed();
    physics.update(dt, pitchInput, boostPressed, world, save.countriesReached);
    world.update(dt, physics.x);
    audio.setRocketActive(physics.isBoosting && physics.phase === 'FLYING');
    handlePhysicsEvents(physics.consumeEvents());
    renderer.update(dt, physics);
    ui.updateFlightHUD(physics, save, controls);
    renderer.render(physics, world, false);
  } else {
    // Gentle animated backdrop on Menu / Intro / Modals
    world.time += dt;
    renderer.time += dt;
    renderer.camX = 18 + Math.sin(renderer.time * 0.25) * 14;
    renderer.camY = 26 + Math.sin(renderer.time * 0.4) * 3;
    renderer.render(physics, world, true);
  }

  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
