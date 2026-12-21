// Game configuration: Countries, Upgrades, Achievements, Physics constants

export const PHYSICS = {
  GRAVITY: 14.5,
  SPACE_START_ALT: 340,     // Stratosphere begins
  OUTER_SPACE_ALT: 680,     // Full outer space (low gravity, stars)
  MIN_SPACE_GRAVITY: 0.36,  // Multiplier in deep space
  MAX_ALTITUDE: 1150,       // Soft orbital ceiling
  PIXELS_PER_METER: 11,     // Base scale before dynamic camera zoom
  FIXED_DT: 1 / 60,
  CASH_PER_METER: 0.24,     // Base cash earned per meter flown
  CASH_PER_MAX_ALT: 0.14    // Bonus cash for peak altitude
};

export const COUNTRIES = [
  {
    id: 'nz',
    name: 'Neuseeland',
    flag: '🇳🇿',
    startDist: 0,
    bonus: 0,
    water: false,
    groundTop: '#56b349',
    groundDark: '#3c8532',
    hillFar: '#6bb88a',
    hillNear: '#4d9f55',
    landmark: 'nz',
    subtitle: 'Heimat der Kiwis'
  },
  {
    id: 'pacific',
    name: 'Südsee',
    flag: '🏝️',
    startDist: 380,
    bonus: 85,
    water: true,
    groundTop: '#1696d2',
    groundDark: '#0e699c',
    hillFar: '#4bc6d9',
    hillNear: '#27a4cc',
    landmark: 'pacific',
    subtitle: 'Endloser Pazifik'
  },
  {
    id: 'australia',
    name: 'Australien',
    flag: '🇦🇺',
    startDist: 950,
    bonus: 180,
    water: false,
    groundTop: '#d66d34',
    groundDark: '#a54a1d',
    hillFar: '#e39b5b',
    hillNear: '#c96832',
    landmark: 'australia',
    subtitle: 'Outback & Sydney'
  },
  {
    id: 'japan',
    name: 'Japan',
    flag: '🇯🇵',
    startDist: 1900,
    bonus: 350,
    water: false,
    groundTop: '#64b359',
    groundDark: '#44823b',
    hillFar: '#8fa7d4',
    hillNear: '#6a82b5',
    landmark: 'japan',
    subtitle: 'Mount Fuji & Kirschblüten'
  },
  {
    id: 'europe',
    name: 'Europa',
    flag: '🇪🇺',
    startDist: 3200,
    bonus: 600,
    water: false,
    groundTop: '#5ca84c',
    groundDark: '#3f7c33',
    hillFar: '#8c9eb5',
    hillNear: '#667a94',
    landmark: 'europe',
    subtitle: 'Alpen & Eiffelturm'
  },
  {
    id: 'atlantic',
    name: 'Atlantik',
    flag: '🌊',
    startDist: 4800,
    bonus: 950,
    water: true,
    groundTop: '#126ca8',
    groundDark: '#0b4775',
    hillFar: '#3d8cc2',
    hillNear: '#216fa6',
    landmark: 'atlantic',
    subtitle: 'Kurs auf Amerika!'
  },
  {
    id: 'newyork',
    name: 'New York, USA',
    flag: '🗽',
    startDist: 6600,
    bonus: 1500,
    water: false,
    groundTop: '#6e7681',
    groundDark: '#495059',
    hillFar: '#597496',
    hillNear: '#3e5470',
    landmark: 'newyork',
    subtitle: 'Freiheitsstatue & Skyline!'
  },
  {
    id: 'spacecenter',
    name: 'Space Center USA',
    flag: '🚀',
    startDist: 8500,
    bonus: 2500,
    water: false,
    groundTop: '#7a8a74',
    groundDark: '#515e4d',
    hillFar: '#687f91',
    hillNear: '#4d6375',
    landmark: 'spacecenter',
    subtitle: 'Das Space Shuttle wartet!'
  }
];

export const GOAL_DISTANCE = 8500;

export const UPGRADES = {
  launcher: {
    id: 'launcher',
    title: 'Abschuss',
    icon: '💣',
    desc: 'Startgeschwindigkeit von der Klippe',
    tiers: [
      { name: 'Anlauf & Sprung', cost: 0, speed: 17, info: 'Reine Beinkraft' },
      { name: 'Sprungbrett', cost: 35, speed: 24, info: 'Federt dich höher ab' },
      { name: 'Trampolin', cost: 95, speed: 32, info: 'Ordentlich Schwung!' },
      { name: 'Riesenschleuder', cost: 240, speed: 41, info: 'Spannen & ab dafür' },
      { name: 'Katapult', cost: 540, speed: 52, info: 'Mittelalter-Power' },
      { name: 'Mega-Kanone', cost: 1180, speed: 68, info: 'Maximaler Abschuss!' }
    ]
  },
  glider: {
    id: 'glider',
    title: 'Fluggerät',
    icon: '🪁',
    desc: 'Auftrieb, Gleitflug & Steuerung',
    tiers: [
      { name: 'Nur Federn', cost: 0, lift: 0.12, drag: 0.022, turn: 1.8, info: 'Kiwis sind halt rund...' },
      { name: 'Papierdrachen', cost: 40, lift: 0.45, drag: 0.016, turn: 2.6, info: 'Erster echter Gleitflug' },
      { name: 'Papp-Flügel', cost: 120, lift: 0.68, drag: 0.0135, turn: 3.2, info: 'Überraschend stabil' },
      { name: 'Hängegleiter', cost: 300, lift: 0.88, drag: 0.0112, turn: 3.8, info: 'Sanft durch die Wolken' },
      { name: 'Carbon-Gleiter', cost: 680, lift: 1.08, drag: 0.0092, turn: 4.4, info: 'Perfekt für Loopings' },
      { name: 'Space-Wings', cost: 1450, lift: 1.32, drag: 0.0072, turn: 5.0, info: 'Stratosphären-tauglich!' }
    ]
  },
  booster: {
    id: 'booster',
    title: 'Antrieb',
    icon: '🚀',
    desc: 'Schubkraft beim Boosten in der Luft',
    tiers: [
      { name: 'Kein Antrieb', cost: 0, thrust: 0, info: 'Noch ohne Schub' },
      { name: 'Knallfrösche', cost: 55, thrust: 13, info: 'Kleine Schub-Stöße' },
      { name: 'Silvesterraketen', cost: 160, thrust: 18, info: 'Zischt ordentlich!' },
      { name: 'Doppel-Rakete', cost: 390, thrust: 24, info: 'Starker Steigflug' },
      { name: 'Turbo-Jetpack', cost: 850, thrust: 32, info: 'Ab in die Stratosphäre' },
      { name: 'Raumfahrt-Triebwerk', cost: 1800, thrust: 43, info: 'Bis in den Weltraum!' }
    ]
  },
  fuel: {
    id: 'fuel',
    title: 'Treibstoff',
    icon: '⛽',
    desc: 'Wie lange dein Booster brennt',
    tiers: [
      { name: 'Mini-Tank', cost: 0, maxFuel: 1.8, info: '1,8 Sek. Boost' },
      { name: 'Camping-Dose', cost: 45, maxFuel: 2.8, info: '2,8 Sek. Boost' },
      { name: 'Benzin-Kanister', cost: 130, maxFuel: 4.0, info: '4,0 Sek. Boost' },
      { name: 'Kerosin-Tank', cost: 310, maxFuel: 5.5, info: '5,5 Sek. Boost' },
      { name: 'Nitro-Speicher', cost: 680, maxFuel: 7.4, info: '7,4 Sek. Boost' },
      { name: 'Raketen-Tank', cost: 1350, maxFuel: 9.8, info: '9,8 Sek. Boost!' }
    ]
  },
  cliff: {
    id: 'cliff',
    title: 'Klippe & Aero',
    icon: '🏔️',
    desc: 'Höhere Startklippe & weniger Luftwiderstand',
    tiers: [
      { name: 'Kleine Klippe', cost: 0, height: 14, aero: 1.0, info: '14 m Starthöhe' },
      { name: 'Steilküste', cost: 40, height: 24, aero: 1.06, info: '24 m + 6% Aero' },
      { name: 'Felsplateau', cost: 115, height: 38, aero: 1.12, info: '38 m + 12% Aero' },
      { name: 'Berg-Rampe', cost: 270, height: 56, aero: 1.19, info: '56 m + 19% Aero' },
      { name: 'Wolken-Turm', cost: 600, height: 80, aero: 1.27, info: '80 m + 27% Aero' },
      { name: 'Mount Kiwi', cost: 1250, height: 115, aero: 1.36, info: '115 m + 36% Aero' }
    ]
  },
  bounce: {
    id: 'bounce',
    title: 'Sprung-Extras',
    icon: '🦘',
    desc: 'Abprallen statt sofort abstürzen',
    tiers: [
      { name: 'Bauchklatscher', cost: 0, bounces: 0, restitution: 0.18, info: 'Kein Abprallen' },
      { name: 'Gummistiefel', cost: 50, bounces: 1, restitution: 0.56, info: '1× Abprallen' },
      { name: 'Sprungfedern', cost: 140, bounces: 2, restitution: 0.66, info: '2× Abprallen' },
      { name: 'Pogo-Stick', cost: 340, bounces: 3, restitution: 0.74, info: '3× Hochhüpfen!' },
      { name: 'Super-Hüpfanzug', cost: 750, bounces: 4, restitution: 0.82, info: '4× Mega-Bounce!' }
    ]
  }
};

export const UPGRADE_ORDER = ['launcher', 'glider', 'booster', 'fuel', 'cliff', 'bounce'];

export const ACHIEVEMENTS = [
  { id: 'first_flight', title: 'Erster Hüpfer', desc: 'Absolviere deinen allerersten Flug', reward: 25, icon: '🐣' },
  { id: 'kamikaze', title: 'Kamikaze!', desc: 'Stürze mit über 25 m/s kopfüber ab', reward: 50, icon: '💥' },
  { id: 'frigate_bird', title: 'Fregattvogel', desc: 'Fliege über 500 Meter weit', reward: 80, icon: '🐦' },
  { id: 'loop_1', title: 'Looping-König', desc: 'Schaffe einen 360°-Looping in der Luft', reward: 75, icon: '🔄' },
  { id: 'loop_3', title: 'Kunstflieger', desc: 'Schaffe 3 Loopings in einem einzigen Flug', reward: 220, icon: '🎪' },
  { id: 'balloon_hop', title: 'Ballon-Hüpfer', desc: 'Pralle an einem Heißluftballon ab', reward: 60, icon: '🎈' },
  { id: 'fuel_saver', title: 'In letzter Sekunde', desc: 'Sammle einen Treibstoff-Kanister in der Luft', reward: 65, icon: '⛽' },
  { id: 'cloud_nine', title: 'Über den Wolken', desc: 'Erreiche eine Höhe von 200 Metern', reward: 120, icon: '☁️' },
  { id: 'stratosphere', title: 'Stratosphäre', desc: 'Erreiche 400 Meter Höhe', reward: 250, icon: '🌌' },
  { id: 'outer_space', title: 'Weltraum-Kiwi!', desc: 'Fliege bis ins Weltall (700 Meter Höhe)', reward: 500, icon: '🪐' },
  { id: 'supersonic', title: 'Überschall-Kiwi', desc: 'Erreiche eine Geschwindigkeit von 110 m/s', reward: 300, icon: '⚡' },
  { id: 'australia', title: 'G\'day Mate!', desc: 'Erreiche Australien (950 m)', reward: 150, icon: '🦘' },
  { id: 'europe', title: 'Bonjour Europa', desc: 'Erreiche Europa (3.200 m)', reward: 350, icon: '🗼' },
  { id: 'new_york', title: 'New York, New York!', desc: 'Erreiche die Skyline von New York (6.600 m)', reward: 750, icon: '🗽' },
  { id: 'space_shuttle', title: 'Space Shuttle Pilot', desc: 'Erreiche das Space Center bei 8.500 m!', reward: 1500, icon: '🚀' },
  { id: 'maxed_out', title: 'Volle Ausrüstung', desc: 'Kaufe alle maximalen Upgrades im Shop', reward: 1000, icon: '👑' }
];
