import { UPGRADES } from './config.js';

const STORAGE_KEY = 'fly_kiwi_fly_save_v1';

export function createDefaultSave() {
  return {
    money: 0,
    flights: 0,
    bestDistance: 0,
    bestAltitude: 0,
    totalDistance: 0,
    totalLoops: 0,
    introSeen: false,
    victorySeen: false,
    upgrades: {
      launcher: 0,
      glider: 0,
      booster: 0,
      fuel: 0,
      cliff: 0,
      bounce: 0
    },
    countriesReached: ['nz'],
    achievements: [],
    settings: {
      tiltEnabled: true,
      tiltSensitivity: 1.0,
      tiltInvert: false,
      tiltZeroOffset: 0,
      showTouchPitch: false,
      soundEnabled: true
    }
  };
}

export function loadSave() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultSave();
    const parsed = JSON.parse(raw);
    const def = createDefaultSave();
    return {
      ...def,
      ...parsed,
      upgrades: { ...def.upgrades, ...(parsed.upgrades || {}) },
      settings: { ...def.settings, ...(parsed.settings || {}) },
      countriesReached: Array.isArray(parsed.countriesReached) ? parsed.countriesReached : ['nz'],
      achievements: Array.isArray(parsed.achievements) ? parsed.achievements : []
    };
  } catch (e) {
    return createDefaultSave();
  }
}

export function writeSave(save) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
  } catch (e) {
    // Ignore storage quota / private mode issues
  }
}

export function resetSave() {
  const fresh = createDefaultSave();
  fresh.introSeen = false;
  writeSave(fresh);
  return fresh;
}

export function isFullyUpgraded(save) {
  return Object.keys(UPGRADES).every((key) => {
    const maxTier = UPGRADES[key].tiers.length - 1;
    return (save.upgrades[key] || 0) >= maxTier;
  });
}
