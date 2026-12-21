// Hand-drawn comic-style SVG icons, country badges, and story illustrations (zero emojis!)

const S = (content, vb = '0 0 32 32', cls = 'svg-ico') =>
  `<svg class="${cls}" viewBox="${vb}" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${content}</svg>`;

export const ICONS = {
  // Core UI Icons
  kiwi: S(`
    <ellipse cx="14" cy="18" rx="8" ry="6.5" fill="#8d5524" stroke="#2c1810" stroke-width="2.2"/>
    <ellipse cx="14" cy="20" rx="5" ry="3.5" fill="#b3743b"/>
    <circle cx="20.5" cy="13" r="5" fill="#8d5524" stroke="#2c1810" stroke-width="2.2"/>
    <path d="M24.5 13.2 Q28.5 14 30.5 16.5 Q27 16.3 24 15.2 Z" fill="#f3b63a" stroke="#2c1810" stroke-width="1.8" stroke-linejoin="round"/>
    <circle cx="21.6" cy="12" r="2.1" fill="#fff" stroke="#2c1810" stroke-width="1.4"/>
    <circle cx="22.1" cy="11.9" r="1" fill="#1a1a1a"/>
    <path d="M12 24.5 L10.5 28.5 M16 24.5 L15.5 28.5" stroke="#e69b35" stroke-width="2.2" stroke-linecap="round"/>
  `),

  rocket: S(`
    <path d="M6 25 Q3 29 7 29 Q11 28 12 23 Z" fill="#ff7043"/>
    <path d="M11 21 L23 9 C26 6 29 4 29 4 C29 4 27 7 24 10 L12 22 Z" fill="#f5f6fa" stroke="#2c1810" stroke-width="2" stroke-linejoin="round"/>
    <path d="M9 17 C13 10 21 5 28 4 C27 11 22 19 15 23 Z" fill="#ffffff" stroke="#2c1810" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M22 6 L26 10 L28 4 Z" fill="#e53935" stroke="#2c1810" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M10 16 L5 17 L8 21 Z M16 22 L15 27 L11 24 Z" fill="#e53935" stroke="#2c1810" stroke-width="1.8" stroke-linejoin="round"/>
    <circle cx="19" cy="13" r="3" fill="#4fc3f7" stroke="#2c1810" stroke-width="1.8"/>
  `),

  flame: S(`
    <path d="M16 3 C20 9 25 13 24 20 C23.5 25.5 20 29 16 29 C11.5 29 8 25.5 8 20 C8 15 11.5 11 13 8 C13 12 15 13 16 3 Z" fill="#ff6f00" stroke="#2c1810" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M16 12 C18.5 16 20.5 18.5 20 22 C19.5 25 18 26.5 16 26.5 C13.8 26.5 12 24.8 12 22 C12 19 14.5 16 16 12 Z" fill="#ffeb3b"/>
  `),

  coin: S(`
    <circle cx="16" cy="16" r="12" fill="#ffd54f" stroke="#2c1810" stroke-width="2.4"/>
    <circle cx="16" cy="16" r="8.5" fill="#ffb300" stroke="#8c5800" stroke-width="1.5"/>
    <path d="M16 9.5 V22.5 M19 12.5 C19 11 13 11 13 13.5 C13 16 19 15.5 19 18.5 C19 21 13 21 13 19" stroke="#2c1810" stroke-width="2.2" stroke-linecap="round"/>
  `),

  shop: S(`
    <path d="M4 7 H8 L11 20 H24 L27 10 H9.5" stroke="#2c1810" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" fill="#ffca28"/>
    <circle cx="13" cy="25" r="2.6" fill="#2c1810"/>
    <circle cx="22.5" cy="25" r="2.6" fill="#2c1810"/>
  `),

  trophy: S(`
    <path d="M9 6 H23 V13 C23 17.5 19.8 20 16 20 C12.2 20 9 17.5 9 13 Z" fill="#ffd54f" stroke="#2c1810" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M9 8 H5 C5 13 7 15 9.5 15 M23 8 H27 C27 13 25 15 22.5 15" stroke="#2c1810" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M16 20 V25 M11 26 H21" stroke="#2c1810" stroke-width="2.6" stroke-linecap="round"/>
    <rect x="10" y="24.5" width="12" height="3.5" rx="1.5" fill="#8d5524" stroke="#2c1810" stroke-width="1.8"/>
  `),

  gear: S(`
    <path d="M14 4 H18 L19 7.2 L22 8.4 L25 6.8 L27.6 9.4 L26 12.4 L27.2 15.2 L30 16.2 V19.8 L27.2 20.8 L26 23.6 L27.6 26.6 L25 29.2 L22 27.6 L19 28.8 L18 31 H14 L13 28.8 L10 27.6 L7 29.2 L4.4 26.6 L6 23.6 L4.8 20.8 L2 19.8 V16.2 L4.8 15.2 L6 12.4 L4.4 9.4 L7 6.8 L10 8.4 L13 7.2 Z" transform="scale(0.88) translate(2 1)" fill="#b0bec5" stroke="#2c1810" stroke-width="2.2" stroke-linejoin="round"/>
    <circle cx="16" cy="16.8" r="4.5" fill="#fffdf5" stroke="#2c1810" stroke-width="2.2"/>
  `),

  home: S(`
    <path d="M4 15 L16 5 L28 15" stroke="#2c1810" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M7 14 V26 H25 V14 L16 6.5 Z" fill="#ffcc80" stroke="#2c1810" stroke-width="2.2" stroke-linejoin="round"/>
    <rect x="13" y="18" width="6" height="8" rx="1" fill="#8d5524" stroke="#2c1810" stroke-width="1.8"/>
  `),

  fuel: S(`
    <rect x="7" y="8" width="17" height="20" rx="3" fill="#e53935" stroke="#2c1810" stroke-width="2.2"/>
    <path d="M11 8 V5 H18 V8" stroke="#2c1810" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M21 8 L25 4" stroke="#ffd54f" stroke-width="3" stroke-linecap="round"/>
    <path d="M11 14 L20 23 M20 14 L11 23" stroke="#b71c1c" stroke-width="2.2" stroke-linecap="round"/>
  `),

  ruler: S(`
    <rect x="4" y="11" width="24" height="10" rx="2" fill="#ffe082" stroke="#2c1810" stroke-width="2.2"/>
    <path d="M9 11 V15 M13.5 11 V17 M18 11 V15 M22.5 11 V17" stroke="#2c1810" stroke-width="2" stroke-linecap="round"/>
  `),

  phoneTilt: S(`
    <rect x="6" y="9" width="20" height="14" rx="3" fill="#455a64" stroke="#2c1810" stroke-width="2.2" transform="rotate(-14 16 16)"/>
    <rect x="9" y="11.5" width="14" height="9" rx="1" fill="#4fc3f7" transform="rotate(-14 16 16)"/>
    <path d="M4 11 A13 13 0 0 1 11 4" stroke="#2e7d32" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M28 21 A13 13 0 0 1 21 28" stroke="#2e7d32" stroke-width="2.4" stroke-linecap="round"/>
  `),

  rotatePhone: S(`
    <rect x="7" y="4" width="12" height="20" rx="2.5" fill="#546e7a" stroke="#2c1810" stroke-width="2.2"/>
    <rect x="9" y="7" width="8" height="13" fill="#81d4fa"/>
    <path d="M22 9 A9 9 0 0 1 26 22" stroke="#ff7043" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M23 22 L27 23 L27 18.5" stroke="#ff7043" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
  `, '0 0 32 32', 'svg-ico svg-ico-xl'),

  target: S(`
    <circle cx="16" cy="16" r="11" fill="#fff" stroke="#e53935" stroke-width="3"/>
    <circle cx="16" cy="16" r="6" fill="#fff" stroke="#e53935" stroke-width="3"/>
    <circle cx="16" cy="16" r="2.3" fill="#2c1810"/>
  `),

  book: S(`
    <path d="M5 7 C9 6 13 7 16 9 C19 7 23 6 27 7 V24 C23 23 19 24 16 26 C13 24 9 23 5 24 Z" fill="#fff8e1" stroke="#2c1810" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M16 9 V26" stroke="#2c1810" stroke-width="2"/>
  `),

  trash: S(`
    <path d="M7 10 H25 L23 27 H9 Z" fill="#ef9a9a" stroke="#2c1810" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M5 10 H27 M12 10 V7 H20 V10 M13 15 V22 M19 15 V22" stroke="#2c1810" stroke-width="2.2" stroke-linecap="round"/>
  `),

  check: S(`
    <circle cx="16" cy="16" r="12" fill="#43a047" stroke="#2c1810" stroke-width="2.2"/>
    <path d="M10 16.5 L14.2 20.5 L22.5 11.5" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
  `),

  lock: S(`
    <rect x="8" y="14" width="16" height="13" rx="3" fill="#b0bec5" stroke="#2c1810" stroke-width="2.2"/>
    <path d="M11 14 V10 A5 5 0 0 1 21 10 V14" stroke="#2c1810" stroke-width="2.4" stroke-linecap="round"/>
    <circle cx="16" cy="20.5" r="2" fill="#2c1810"/>
  `),

  arrowUp: S(`<path d="M16 6 L27 22 H5 Z" fill="#2c1810" stroke="#2c1810" stroke-width="2" stroke-linejoin="round"/>`),
  arrowDown: S(`<path d="M16 26 L27 10 H5 Z" fill="#2c1810" stroke="#2c1810" stroke-width="2" stroke-linejoin="round"/>`),
  close: S(`<path d="M8 8 L24 24 M24 8 L8 24" stroke="#2c1810" stroke-width="3.2" stroke-linecap="round"/>`),

  // Upgrade Category Icons
  up_launcher: S(`
    <rect x="6" y="12" width="19" height="9" rx="4" transform="rotate(-24 15 16)" fill="#37474f" stroke="#2c1810" stroke-width="2.2"/>
    <rect x="17" y="10" width="3.5" height="9.5" transform="rotate(-24 18 15)" fill="#ffd54f"/>
    <circle cx="13" cy="23" r="5" fill="#8d5524" stroke="#2c1810" stroke-width="2.2"/>
    <circle cx="13" cy="23" r="1.8" fill="#ffd54f"/>
    <path d="M24 7 L28 4 M26 10 L30 9" stroke="#ff7043" stroke-width="2.2" stroke-linecap="round"/>
  `),

  up_glider: S(`
    <path d="M3 19 L16 7 L29 19 L16 15 Z" fill="#ff7043" stroke="#2c1810" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M16 7 V15 M11 17 L16 25 L21 17" stroke="#2c1810" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
  `),

  up_booster: S(`
    <rect x="10" y="6" width="12" height="16" rx="4" fill="#d63031" stroke="#2c1810" stroke-width="2.2"/>
    <path d="M10 11 H22 M10 17 H22" stroke="#fff" stroke-width="2"/>
    <path d="M12 22 L16 29 L20 22 Z" fill="#ff9800" stroke="#2c1810" stroke-width="1.8" stroke-linejoin="round"/>
  `),

  up_fuel: S(`
    <rect x="7" y="8" width="17" height="20" rx="3" fill="#e53935" stroke="#2c1810" stroke-width="2.2"/>
    <path d="M11 8 V5 H18 V8" stroke="#2c1810" stroke-width="2.2"/>
    <path d="M21 8 L25 4" stroke="#ffd54f" stroke-width="3" stroke-linecap="round"/>
    <circle cx="15.5" cy="18" r="4" fill="#ffd54f" stroke="#2c1810" stroke-width="1.6"/>
  `),

  up_cliff: S(`
    <path d="M3 27 L11 8 L17 16 L22 10 L29 27 Z" fill="#8d6e63" stroke="#2c1810" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M8.5 14 L11 8 L14.5 13 L12 12 L10 14 Z" fill="#ffffff"/>
    <path d="M19.5 14 L22 10 L24.5 14 Z" fill="#ffffff"/>
  `),

  up_bounce: S(`
    <path d="M9 7 H23 M10 11 L22 14 L10 17 L22 20 L10 23 M8 26 H24" stroke="#2c1810" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M10 11 L22 14 L10 17 L22 20 L10 23" stroke="#ffd54f" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>
  `),

  // Space & Achievement Icons
  space: S(`
    <circle cx="16" cy="16" r="7.5" fill="#e08b55" stroke="#2c1810" stroke-width="2.2"/>
    <ellipse cx="16" cy="16" rx="14" ry="4.5" transform="rotate(-22 16 16)" stroke="#ffd54f" stroke-width="2.6"/>
    <circle cx="6" cy="7" r="1.5" fill="#fff59d"/>
    <circle cx="26" cy="8" r="1.2" fill="#fff59d"/>
  `),

  loop: S(`
    <path d="M23 11 A8 8 0 1 0 23 21" stroke="#1e88e5" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M19 11 H25 V5" stroke="#1e88e5" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
  `),

  balloon: S(`
    <circle cx="16" cy="12" r="9" fill="#ff5252" stroke="#2c1810" stroke-width="2.2"/>
    <ellipse cx="16" cy="12" rx="4" ry="8.5" fill="#ffd54f" stroke="#2c1810" stroke-width="1.5"/>
    <rect x="13" y="23" width="6" height="5" rx="1" fill="#8d5524" stroke="#2c1810" stroke-width="1.8"/>
    <path d="M13 20 L14 23 M19 20 L18 23" stroke="#2c1810" stroke-width="1.5"/>
  `),

  cloud: S(`
    <path d="M8 23 H23 A5 5 0 0 0 24 13.5 A6.5 6.5 0 0 0 11.5 11.5 A5 5 0 0 0 8 23 Z" fill="#ffffff" stroke="#2c1810" stroke-width="2.2" stroke-linejoin="round"/>
  `),

  bolt: S(`
    <path d="M18 4 L8 17 H15 L13 28 L24 14 H17 Z" fill="#ffd54f" stroke="#2c1810" stroke-width="2.2" stroke-linejoin="round"/>
  `),

  crown: S(`
    <path d="M5 23 L7 10 L12.5 16 L16 8 L19.5 16 L25 10 L27 23 Z" fill="#ffd54f" stroke="#2c1810" stroke-width="2.2" stroke-linejoin="round"/>
    <rect x="5" y="23" width="22" height="3.5" rx="1" fill="#ffb300" stroke="#2c1810" stroke-width="1.8"/>
  `),

  boom: S(`
    <path d="M16 3 L19 10 L27 7 L23 14 L29 18 L22 20 L24 28 L16 23 L10 29 L11 21 L4 19 L10 14 L6 7 L13 10 Z" fill="#ff7043" stroke="#2c1810" stroke-width="2" stroke-linejoin="round"/>
    <circle cx="16" cy="16" r="4" fill="#fff176"/>
  `),

  // Country Mini Flag Badges
  flag_nz: S(`
    <rect x="3" y="7" width="26" height="18" rx="3" fill="#1a3b8c" stroke="#2c1810" stroke-width="2"/>
    <path d="M3 12 H15 M9 7 V17" stroke="#fff" stroke-width="2.5"/>
    <path d="M3 12 H15 M9 7 V17" stroke="#e53935" stroke-width="1.3"/>
    <circle cx="22" cy="11" r="1.4" fill="#ff5252"/><circle cx="25" cy="15" r="1.4" fill="#ff5252"/>
    <circle cx="22" cy="20" r="1.4" fill="#ff5252"/><circle cx="19" cy="15" r="1.2" fill="#ff5252"/>
  `),

  flag_pacific: S(`
    <rect x="3" y="7" width="26" height="18" rx="3" fill="#29b6f6" stroke="#2c1810" stroke-width="2"/>
    <path d="M3 19 Q10 16 16 19 T29 19 V25 H3 Z" fill="#0277bd"/>
    <circle cx="21" cy="13" r="3.2" fill="#ffe066"/>
  `),

  flag_australia: S(`
    <rect x="3" y="7" width="26" height="18" rx="3" fill="#0d47a1" stroke="#2c1810" stroke-width="2"/>
    <path d="M3 12 H14 M8.5 7 V17" stroke="#fff" stroke-width="2.2"/>
    <path d="M3 12 H14 M8.5 7 V17" stroke="#e53935" stroke-width="1.2"/>
    <circle cx="22" cy="11" r="1.3" fill="#fff"/><circle cx="25" cy="15" r="1.3" fill="#fff"/>
    <circle cx="22" cy="20" r="1.3" fill="#fff"/><circle cx="9" cy="21" r="2" fill="#fff"/>
  `),

  flag_japan: S(`
    <rect x="3" y="7" width="26" height="18" rx="3" fill="#ffffff" stroke="#2c1810" stroke-width="2"/>
    <circle cx="16" cy="16" r="5.2" fill="#d32f2f"/>
  `),

  flag_europe: S(`
    <rect x="3" y="7" width="26" height="18" rx="3" fill="#1565c0" stroke="#2c1810" stroke-width="2"/>
    <circle cx="16" cy="16" r="5.5" stroke="#ffd54f" stroke-width="2" stroke-dasharray="2 2.4"/>
  `),

  flag_atlantic: S(`
    <rect x="3" y="7" width="26" height="18" rx="3" fill="#0277bd" stroke="#2c1810" stroke-width="2"/>
    <path d="M5 15 Q10 11 16 15 T27 15 M5 20 Q10 16 16 20 T27 20" stroke="#b3e5fc" stroke-width="2" stroke-linecap="round"/>
  `),

  flag_newyork: S(`
    <rect x="3" y="7" width="26" height="18" rx="3" fill="#ffffff" stroke="#2c1810" stroke-width="2"/>
    <path d="M3 10 H29 M3 14 H29 M3 18 H29 M3 22 H29" stroke="#d32f2f" stroke-width="2"/>
    <rect x="3" y="7" width="12" height="10" fill="#1565c0"/>
    <circle cx="7" cy="10.5" r="1" fill="#fff"/><circle cx="11" cy="10.5" r="1" fill="#fff"/>
    <circle cx="9" cy="14" r="1" fill="#fff"/>
  `),

  flag_spacecenter: S(`
    <rect x="3" y="7" width="26" height="18" rx="3" fill="#0d1b3e" stroke="#2c1810" stroke-width="2"/>
    <path d="M16 9 L19 17 L22 21 H10 L13 17 Z" fill="#ffffff"/>
    <circle cx="8" cy="11" r="1.1" fill="#ffe066"/><circle cx="24" cy="12" r="1.2" fill="#ffe066"/>
  `)
};

export function getCountryIcon(countryId) {
  return ICONS[`flag_${countryId}`] || ICONS.flag_nz;
}

export function getAchievementIcon(id) {
  const map = {
    first_flight: ICONS.kiwi,
    kamikaze: ICONS.boom,
    frigate_bird: ICONS.up_glider,
    loop_1: ICONS.loop,
    loop_3: ICONS.loop,
    balloon_hop: ICONS.balloon,
    fuel_saver: ICONS.fuel,
    cloud_nine: ICONS.cloud,
    stratosphere: ICONS.space,
    outer_space: ICONS.space,
    supersonic: ICONS.bolt,
    australia: ICONS.flag_australia,
    europe: ICONS.flag_europe,
    new_york: ICONS.flag_newyork,
    space_shuttle: ICONS.rocket,
    maxed_out: ICONS.crown
  };
  return map[id] || ICONS.trophy;
}

// Hand-drawn SVG Comic Story Panels for Intro & Victory!
export const COMIC_PANELS = {
  intro1: `
    <svg class="comic-svg" viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
      <rect width="360" height="150" rx="12" fill="#f7e7c8"/>
      <!-- Living room window -->
      <rect x="22" y="16" width="76" height="58" rx="6" fill="#6cc5ff" stroke="#2c1810" stroke-width="3"/>
      <path d="M22 56 Q55 44 98 56 V74 H22 Z" fill="#56b349"/>
      <path d="M60 16 V74 M22 45 H98" stroke="#2c1810" stroke-width="2.5"/>
      <!-- Retro TV with Space Shuttle launch -->
      <rect x="230" y="34" width="106" height="82" rx="12" fill="#5d4037" stroke="#2c1810" stroke-width="3.5"/>
      <rect x="240" y="44" width="74" height="62" rx="6" fill="#0d1e4c" stroke="#2c1810" stroke-width="2.5"/>
      <circle cx="255" cy="56" r="1.5" fill="#fff"/><circle cx="300" cy="54" r="1.5" fill="#fff"/>
      <!-- Mini Space Shuttle on TV -->
      <path d="M277 52 L285 74 L291 84 H263 L269 74 Z" fill="#fff" stroke="#2c1810" stroke-width="1.8"/>
      <path d="M272 84 L277 101 L282 84 Z" fill="#ff7043"/>
      <circle cx="324" cy="58" r="4" fill="#ffd54f" stroke="#2c1810" stroke-width="1.5"/>
      <circle cx="324" cy="72" r="4" fill="#ffd54f" stroke="#2c1810" stroke-width="1.5"/>
      <path d="M266 34 L254 14 M294 34 L308 12" stroke="#2c1810" stroke-width="3" stroke-linecap="round"/>
      <!-- Couch -->
      <rect x="38" y="88" width="152" height="44" rx="12" fill="#c64b3b" stroke="#2c1810" stroke-width="3.5"/>
      <rect x="30" y="102" width="168" height="32" rx="10" fill="#d85b4a" stroke="#2c1810" stroke-width="3.5"/>
      <!-- Uncle Kiwi (bigger, grumpy glasses) -->
      <ellipse cx="88" cy="96" rx="22" ry="18" fill="#6e421c" stroke="#2c1810" stroke-width="3"/>
      <circle cx="102" cy="82" r="13" fill="#6e421c" stroke="#2c1810" stroke-width="3"/>
      <path d="M113 83 L128 89 L112 88 Z" fill="#e6a832" stroke="#2c1810" stroke-width="2"/>
      <circle cx="105" cy="80" r="4.5" fill="#fff" stroke="#2c1810" stroke-width="2"/>
      <circle cx="106.5" cy="80" r="1.8" fill="#111"/>
      <path d="M99 75 L111 77" stroke="#2c1810" stroke-width="2.5" stroke-linecap="round"/>
      <!-- Little Kiwi (excited stars in eyes!) -->
      <ellipse cx="146" cy="100" rx="16" ry="13" fill="#8d5524" stroke="#2c1810" stroke-width="3"/>
      <circle cx="158" cy="90" r="10.5" fill="#8d5524" stroke="#2c1810" stroke-width="3"/>
      <path d="M167 91 Q178 93 183 97 Q175 97 166 95 Z" fill="#f3b63a" stroke="#2c1810" stroke-width="2"/>
      <circle cx="161" cy="88" r="4" fill="#fff" stroke="#2c1810" stroke-width="2"/>
      <circle cx="162.5" cy="88" r="2" fill="#111"/>
    </svg>
  `,
  intro2: `
    <svg class="comic-svg" viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="g2" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#369bf0"/><stop offset="100%" stop-color="#b5e8ff"/>
        </linearGradient>
      </defs>
      <rect width="360" height="150" rx="12" fill="url(#g2)"/>
      <!-- Dream Cloud showing New York & Space Shuttle -->
      <path d="M160 112 H316 A24 24 0 0 0 320 64 A34 34 0 0 0 256 32 A36 36 0 0 0 186 48 A26 26 0 0 0 160 112 Z" fill="#ffffff" stroke="#2c1810" stroke-width="3.5"/>
      <!-- Mini NYC Skyline inside dream -->
      <rect x="192" y="64" width="16" height="36" fill="#4f6d8a" stroke="#2c1810" stroke-width="2"/>
      <rect x="212" y="48" width="20" height="52" fill="#3a546e" stroke="#2c1810" stroke-width="2"/>
      <rect x="220" y="36" width="4" height="12" fill="#3a546e"/>
      <rect x="236" y="70" width="16" height="30" fill="#5c7d9e" stroke="#2c1810" stroke-width="2"/>
      <!-- Mini Shuttle in dream -->
      <path d="M286 42 L296 68 L304 82 H268 L276 68 Z" fill="#f5f6fa" stroke="#2c1810" stroke-width="2.5"/>
      <path d="M280 82 L286 98 L292 82 Z" fill="#ff7043"/>
      <!-- Dream bubbles -->
      <circle cx="144" cy="96" r="8" fill="#fff" stroke="#2c1810" stroke-width="2.5"/>
      <circle cx="126" cy="108" r="5" fill="#fff" stroke="#2c1810" stroke-width="2.2"/>
      <!-- Determined Little Kiwi -->
      <ellipse cx="68" cy="114" rx="26" ry="20" fill="#8d5524" stroke="#2c1810" stroke-width="3.5"/>
      <circle cx="88" cy="94" r="16" fill="#8d5524" stroke="#2c1810" stroke-width="3.5"/>
      <path d="M102 95 Q120 99 128 106 Q116 106 101 102 Z" fill="#f3b63a" stroke="#2c1810" stroke-width="2.5"/>
      <circle cx="92" cy="91" r="6" fill="#fff" stroke="#2c1810" stroke-width="2.2"/>
      <circle cx="94" cy="91" r="2.8" fill="#111"/>
      <path d="M84 82 L99 86" stroke="#2c1810" stroke-width="3" stroke-linecap="round"/>
    </svg>
  `,
  intro3: `
    <svg class="comic-svg" viewBox="0 0 360 150" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="g3" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#1e7de0"/><stop offset="100%" stop-color="#9ee0ff"/>
        </linearGradient>
      </defs>
      <rect width="360" height="150" rx="12" fill="url(#g3)"/>
      <!-- Sun -->
      <circle cx="308" cy="36" r="20" fill="#fff176"/>
      <!-- Cliff -->
      <path d="M0 92 H152 L176 150 H0 Z" fill="#7c5c3e" stroke="#2c1810" stroke-width="3.5"/>
      <rect x="0" y="88" width="154" height="12" fill="#56b349" stroke="#2c1810" stroke-width="2.5"/>
      <!-- Kiwi with aviator scarf & kite ready to jump -->
      <path d="M84 54 L144 38 L124 72 Z" fill="#ff7043" stroke="#2c1810" stroke-width="3" stroke-linejoin="round"/>
      <path d="M110 64 Q82 60 66 70 Q84 74 108 72 Z" fill="#e53935" stroke="#2c1810" stroke-width="2.2"/>
      <ellipse cx="118" cy="74" rx="18" ry="14" fill="#8d5524" stroke="#2c1810" stroke-width="3"/>
      <circle cx="134" cy="63" r="11" fill="#8d5524" stroke="#2c1810" stroke-width="3"/>
      <path d="M144 64 Q158 67 164 73 Q154 73 143 69 Z" fill="#f3b63a" stroke="#2c1810" stroke-width="2.2"/>
      <circle cx="137" cy="61" r="4.5" fill="#fff" stroke="#2c1810" stroke-width="2.2"/>
      <circle cx="138.5" cy="61" r="2" fill="#111"/>
      <!-- Dotted flight arc -->
      <path d="M174 68 Q236 32 308 62" stroke="#ffe066" stroke-width="4" stroke-dasharray="8 8" fill="none" stroke-linecap="round"/>
    </svg>
  `,
  victory: `
    <svg class="comic-svg" viewBox="0 0 360 155" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="gv" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#03071c"/><stop offset="100%" stop-color="#143578"/>
        </linearGradient>
      </defs>
      <rect width="360" height="155" rx="12" fill="url(#gv)"/>
      <!-- Stars & Ringed Planet -->
      <circle cx="44" cy="30" r="2" fill="#fff"/><circle cx="96" cy="22" r="1.6" fill="#ffe082"/>
      <circle cx="290" cy="36" r="2" fill="#fff"/><circle cx="326" cy="74" r="1.5" fill="#fff"/>
      <circle cx="70" cy="68" r="16" fill="#e08b55" stroke="#2c1810" stroke-width="2.5"/>
      <ellipse cx="70" cy="68" rx="32" ry="8" transform="rotate(-18 70 68)" stroke="#ffd54f" stroke-width="3.5" fill="none"/>
      <!-- Curved Earth below -->
      <ellipse cx="180" cy="215" rx="220" ry="86" fill="#2994ff" stroke="#80d8ff" stroke-width="5"/>
      <!-- Space Shuttle blasting upward -->
      <g transform="translate(185 78) rotate(22)">
        <path d="M-12 36 L0 74 L12 36 Z" fill="#ff7043"/>
        <path d="M-6 36 L0 58 L6 36 Z" fill="#fff176"/>
        <path d="M0 -44 C12 -24 16 0 16 32 L34 42 H-34 L-16 32 C-16 0 -12 -24 0 -44 Z" fill="#f8f9fa" stroke="#2c1810" stroke-width="3" stroke-linejoin="round"/>
        <circle cx="0" cy="-8" r="10" fill="#4fc3f7" stroke="#2c1810" stroke-width="2.5"/>
        <!-- Mini Kiwi smiling inside Shuttle Cockpit! -->
        <circle cx="0" cy="-6" r="6" fill="#8d5524"/>
        <path d="M4 -6 L10 -3 L4 -3 Z" fill="#f3b63a"/>
        <circle cx="2" cy="-8" r="1.8" fill="#fff"/><circle cx="2.6" cy="-8" r="0.9" fill="#111"/>
      </g>
    </svg>
  `
};
