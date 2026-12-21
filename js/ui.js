import { UPGRADES, UPGRADE_ORDER, ACHIEVEMENTS, GOAL_DISTANCE, PHYSICS } from './config.js';
import { getCountryAtDistance } from './world.js';
import { ICONS, COMIC_PANELS, getCountryIcon, getAchievementIcon } from './icons.js';

const INTRO_SLIDES = [
  {
    art: COMIC_PANELS.intro1,
    title: 'Ein unmöglicher Traum',
    text: 'In Neuseeland sitzt ein kleiner, flugunfähiger Kiwi mit seinem Onkel vor dem Fernseher – und sieht einen gigantischen Space-Shuttle-Start in den USA.'
  },
  {
    art: COMIC_PANELS.intro2,
    title: '„Kiwis können nicht fliegen!“',
    text: '„Vergiss es, Kleiner!“, schimpft der Onkel. Doch der kleine Kiwi lässt sich nicht aufhalten: Er will quer über die ganze Welt bis nach New York und zum Space Shuttle fliegen!'
  },
  {
    art: COMIC_PANELS.intro3,
    title: 'Ab zur Klippe!',
    text: 'Schnapp dir immer verrücktere Abschussrampen, Gleiter und Raketen – und steuere den Kiwi durch Neigen deines Handys bis tief ins Weltall!'
  }
];

export class UIController {
  constructor(callbacks) {
    this.cb = callbacks;
    this.introIndex = 0;
    this.portraitDismissed = false;
    this.bannerTimeout = null;
    this.toastTimeout = null;
    this.lastCountryChipId = '';

    this.el = {
      portraitOverlay: document.getElementById('portrait-overlay'),
      btnDismissPortrait: document.getElementById('btn-dismiss-portrait'),

      hud: document.getElementById('hud'),
      hudDist: document.getElementById('hud-dist'),
      hudAlt: document.getElementById('hud-alt'),
      hudSpeed: document.getElementById('hud-speed'),
      hudCountry: document.getElementById('hud-country'),
      hudProgressFill: document.getElementById('hud-progress-fill'),
      hudProgressKiwi: document.getElementById('hud-progress-kiwi'),
      hudCash: document.getElementById('hud-cash'),
      hudTiltWrap: document.getElementById('hud-tilt-indicator'),
      hudTiltDot: document.getElementById('hud-tilt-dot'),
      hudFuelWrap: document.getElementById('hud-fuel-wrap'),
      hudFuelFill: document.getElementById('hud-fuel-fill'),
      btnHudSettings: document.getElementById('btn-hud-settings'),
      btnHudMenu: document.getElementById('btn-hud-menu'),

      aimControls: document.getElementById('aim-controls'),
      btnLaunch: document.getElementById('btn-launch'),
      flightControls: document.getElementById('flight-controls'),
      touchPitchGroup: document.getElementById('touch-pitch-group'),
      btnPitchUp: document.getElementById('btn-pitch-up'),
      btnPitchDown: document.getElementById('btn-pitch-down'),
      btnBoost: document.getElementById('btn-boost'),

      countryBanner: document.getElementById('country-banner'),
      achToast: document.getElementById('achievement-toast'),

      introOverlay: document.getElementById('intro-overlay'),
      introArt: document.getElementById('intro-art'),
      introTitle: document.getElementById('intro-title'),
      introText: document.getElementById('intro-text'),
      btnIntroSkip: document.getElementById('btn-intro-skip'),
      btnIntroNext: document.getElementById('btn-intro-next'),

      menuOverlay: document.getElementById('menu-overlay'),
      menuMoney: document.getElementById('menu-money'),
      menuBest: document.getElementById('menu-best'),
      menuAch: document.getElementById('menu-ach'),
      menuTiltBanner: document.getElementById('menu-tilt-banner'),
      btnEnableTiltMenu: document.getElementById('btn-enable-tilt-menu'),
      btnPlay: document.getElementById('btn-play'),
      btnOpenShop: document.getElementById('btn-open-shop'),
      btnOpenAch: document.getElementById('btn-open-ach'),
      btnOpenSettings: document.getElementById('btn-open-settings'),

      summaryOverlay: document.getElementById('summary-overlay'),
      sumFlag: document.getElementById('sum-flag'),
      sumTitle: document.getElementById('sum-title'),
      sumCountry: document.getElementById('sum-country'),
      sumDist: document.getElementById('sum-dist'),
      sumAlt: document.getElementById('sum-alt'),
      sumDistCash: document.getElementById('sum-dist-cash'),
      sumLoops: document.getElementById('sum-loops'),
      sumStuntCash: document.getElementById('sum-stunt-cash'),
      sumPickupCash: document.getElementById('sum-pickup-cash'),
      sumCountryCash: document.getElementById('sum-country-cash'),
      sumTotalCash: document.getElementById('sum-total-cash'),
      sumNewAch: document.getElementById('sum-new-ach'),
      sumWallet: document.getElementById('sum-wallet'),
      btnSumShop: document.getElementById('btn-sum-shop'),
      btnSumRetry: document.getElementById('btn-sum-retry'),

      shopOverlay: document.getElementById('shop-overlay'),
      shopMoney: document.getElementById('shop-money'),
      shopGrid: document.getElementById('shop-grid'),
      btnCloseShop: document.getElementById('btn-close-shop'),
      btnShopFly: document.getElementById('btn-shop-fly'),

      achOverlay: document.getElementById('ach-overlay'),
      achCount: document.getElementById('ach-count'),
      achList: document.getElementById('ach-list'),
      btnCloseAch: document.getElementById('btn-close-ach'),

      settingsOverlay: document.getElementById('settings-overlay'),
      btnCloseSettings: document.getElementById('btn-close-settings'),
      tiltStatusText: document.getElementById('tilt-status-text'),
      btnRequestTilt: document.getElementById('btn-request-tilt'),
      liveTiltDeg: document.getElementById('live-tilt-deg'),
      liveTiltDot: document.getElementById('live-tilt-dot'),
      btnCalibrateTilt: document.getElementById('btn-calibrate-tilt'),
      btnResetCal: document.getElementById('btn-reset-cal'),
      optTiltEnabled: document.getElementById('opt-tilt-enabled'),
      optTiltSens: document.getElementById('opt-tilt-sens'),
      optTiltSensVal: document.getElementById('opt-tilt-sens-val'),
      optTiltInvert: document.getElementById('opt-tilt-invert'),
      optTouchPitch: document.getElementById('opt-touch-pitch'),
      optSound: document.getElementById('opt-sound'),
      btnReplayIntro: document.getElementById('btn-replay-intro'),
      btnResetSave: document.getElementById('btn-reset-save'),

      victoryOverlay: document.getElementById('victory-overlay'),
      victoryArt: document.getElementById('victory-art'),
      btnVictoryContinue: document.getElementById('btn-victory-continue')
    };

    this._hydrateStaticIcons();
    this._bindEvents();
  }

  _hydrateStaticIcons() {
    document.querySelectorAll('[data-ico]').forEach((node) => {
      const key = node.getAttribute('data-ico');
      if (ICONS[key]) {
        node.innerHTML = ICONS[key];
      }
    });
    if (this.el.victoryArt) {
      this.el.victoryArt.innerHTML = COMIC_PANELS.victory;
    }
  }

  _bindEvents() {
    const e = this.el;

    e.btnDismissPortrait.addEventListener('click', () => {
      this.portraitDismissed = true;
      e.portraitOverlay.classList.add('hidden');
    });

    e.btnIntroSkip.addEventListener('click', () => this.cb.onFinishIntro());
    e.btnIntroNext.addEventListener('click', () => {
      this.introIndex += 1;
      if (this.introIndex >= INTRO_SLIDES.length) {
        this.cb.onFinishIntro();
      } else {
        this._renderIntroSlide();
      }
    });

    e.btnPlay.addEventListener('click', () => this.cb.onStartFlight());
    e.btnOpenShop.addEventListener('click', () => this.cb.onOpenShop());
    e.btnOpenAch.addEventListener('click', () => this.cb.onOpenAchievements());
    e.btnOpenSettings.addEventListener('click', () => this.cb.onOpenSettings());
    e.btnEnableTiltMenu.addEventListener('click', () => this.cb.onRequestTilt());

    e.btnHudSettings.addEventListener('click', () => this.cb.onOpenSettings());
    e.btnHudMenu.addEventListener('click', () => this.cb.onReturnMenu());
    e.btnLaunch.addEventListener('click', (ev) => {
      ev.stopPropagation();
      this.cb.onLaunch();
    });

    const bindHold = (btn, onDown, onUp) => {
      btn.addEventListener('pointerdown', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        btn.setPointerCapture?.(ev.pointerId);
        onDown();
      });
      const release = (ev) => {
        ev.preventDefault();
        onUp();
      };
      btn.addEventListener('pointerup', release);
      btn.addEventListener('pointercancel', release);
      btn.addEventListener('lostpointercapture', onUp);
    };

    bindHold(
      e.btnBoost,
      () => {
        this.cb.onBoostChange(true);
        e.btnBoost.classList.add('active');
      },
      () => {
        this.cb.onBoostChange(false);
        e.btnBoost.classList.remove('active');
      }
    );

    bindHold(
      e.btnPitchUp,
      () => this.cb.onTouchPitch(1),
      () => this.cb.onTouchPitch(0)
    );

    bindHold(
      e.btnPitchDown,
      () => this.cb.onTouchPitch(-1),
      () => this.cb.onTouchPitch(0)
    );

    e.btnSumShop.addEventListener('click', () => this.cb.onOpenShop());
    e.btnSumRetry.addEventListener('click', () => this.cb.onStartFlight());

    e.btnCloseShop.addEventListener('click', () => this.cb.onCloseModal());
    e.btnShopFly.addEventListener('click', () => this.cb.onStartFlight());

    e.btnCloseAch.addEventListener('click', () => this.cb.onCloseModal());

    e.btnCloseSettings.addEventListener('click', () => this.cb.onCloseSettings());
    e.btnRequestTilt.addEventListener('click', () => this.cb.onRequestTilt());
    e.btnCalibrateTilt.addEventListener('click', () => this.cb.onCalibrateTilt());
    e.btnResetCal.addEventListener('click', () => this.cb.onResetCalibration());

    e.optTiltEnabled.addEventListener('change', () => this.cb.onSettingChange('tiltEnabled', e.optTiltEnabled.checked));
    e.optTiltSens.addEventListener('input', () => {
      const v = parseFloat(e.optTiltSens.value);
      e.optTiltSensVal.textContent = `${v.toFixed(1)}×`;
      this.cb.onSettingChange('tiltSensitivity', v);
    });
    e.optTiltInvert.addEventListener('change', () => this.cb.onSettingChange('tiltInvert', e.optTiltInvert.checked));
    e.optTouchPitch.addEventListener('change', () => this.cb.onSettingChange('showTouchPitch', e.optTouchPitch.checked));
    e.optSound.addEventListener('change', () => this.cb.onSettingChange('soundEnabled', e.optSound.checked));

    e.btnReplayIntro.addEventListener('click', () => this.cb.onReplayIntro());
    e.btnResetSave.addEventListener('click', () => {
      if (window.confirm('Wirklich den gesamten Spielstand löschen und neu starten?')) {
        this.cb.onResetSave();
      }
    });

    e.btnVictoryContinue.addEventListener('click', () => this.cb.onCloseVictory());
  }

  checkOrientation() {
    const isNarrowPortrait = window.innerHeight > window.innerWidth && window.innerWidth < 760;
    if (isNarrowPortrait && !this.portraitDismissed) {
      this.el.portraitOverlay.classList.remove('hidden');
    } else {
      this.el.portraitOverlay.classList.add('hidden');
    }
  }

  hideAllOverlays() {
    this.el.introOverlay.classList.add('hidden');
    this.el.menuOverlay.classList.add('hidden');
    this.el.summaryOverlay.classList.add('hidden');
    this.el.shopOverlay.classList.add('hidden');
    this.el.achOverlay.classList.add('hidden');
    this.el.settingsOverlay.classList.add('hidden');
    this.el.victoryOverlay.classList.add('hidden');
  }

  showIntro() {
    this.hideAllOverlays();
    this.el.hud.classList.add('hidden');
    this.introIndex = 0;
    this._renderIntroSlide();
    this.el.introOverlay.classList.remove('hidden');
  }

  _renderIntroSlide() {
    const slide = INTRO_SLIDES[this.introIndex];
    this.el.introArt.innerHTML = slide.art;
    this.el.introTitle.textContent = slide.title;
    this.el.introText.textContent = slide.text;
    this.el.btnIntroNext.innerHTML =
      this.introIndex === INTRO_SLIDES.length - 1
        ? `${ICONS.rocket}<span>Los geht's!</span>`
        : 'Weiter';
    const dots = this.el.introOverlay.querySelectorAll('.dot');
    dots.forEach((d, idx) => d.classList.toggle('active', idx === this.introIndex));
  }

  showMenu(save, controls) {
    this.hideAllOverlays();
    this.el.hud.classList.add('hidden');
    this.el.menuMoney.textContent = save.money.toLocaleString('de-DE');
    this.el.menuBest.textContent = save.bestDistance.toLocaleString('de-DE');
    this.el.menuAch.textContent = `${save.achievements.length}/${ACHIEVEMENTS.length}`;

    const showTiltBanner = controls.needsPermission && controls.permissionState !== 'granted';
    this.el.menuTiltBanner.classList.toggle('hidden', !showTiltBanner);

    this.el.menuOverlay.classList.remove('hidden');
  }

  showFlightHUD(save, controls) {
    this.hideAllOverlays();
    this.lastCountryChipId = '';
    this.el.hud.classList.remove('hidden');
    this.el.hudCash.textContent = save.money.toLocaleString('de-DE');

    const hasBooster = (save.upgrades.booster || 0) > 0;
    this.el.hudFuelWrap.classList.toggle('hidden', !hasBooster);
    this.el.btnBoost.classList.toggle('hidden', !hasBooster);

    const showTouchPitch = save.settings.showTouchPitch || !controls.hasSensorData;
    this.el.touchPitchGroup.classList.toggle('hidden', !showTouchPitch);
    this.el.hudTiltWrap.classList.toggle('hidden', !controls.hasSensorData || !save.settings.tiltEnabled);
  }

  updateFlightHUD(physics, save, controls) {
    const dist = Math.max(0, Math.round(physics.x));
    const alt = Math.max(0, Math.round(physics.y));
    const spd = Math.round(Math.hypot(physics.vx, physics.vy));

    this.el.hudDist.textContent = `${dist.toLocaleString('de-DE')} m`;
    if (alt >= PHYSICS.OUTER_SPACE_ALT) {
      this.el.hudAlt.innerHTML = `${ICONS.space}<span>${alt.toLocaleString('de-DE')} m</span>`;
    } else {
      this.el.hudAlt.textContent = `${alt.toLocaleString('de-DE')} m`;
    }
    this.el.hudSpeed.textContent = `${spd} m/s`;

    const country = getCountryAtDistance(dist);
    if (country.id !== this.lastCountryChipId) {
      this.lastCountryChipId = country.id;
      this.el.hudCountry.innerHTML = `${getCountryIcon(country.id)}<span>${country.name}</span>`;
    }

    const prog = Math.min(100, (dist / GOAL_DISTANCE) * 100);
    this.el.hudProgressFill.style.width = `${prog}%`;
    this.el.hudProgressKiwi.style.left = `${prog}%`;

    const isAiming = physics.phase === 'AIMING';
    const isFlying = physics.phase === 'FLYING';
    this.el.aimControls.classList.toggle('hidden', !isAiming);
    this.el.flightControls.classList.toggle('hidden', !isFlying);

    if ((save.upgrades.booster || 0) > 0) {
      const pct = physics.maxFuel > 0 ? Math.max(0, Math.min(100, (physics.fuel / physics.maxFuel) * 100)) : 0;
      this.el.hudFuelFill.style.width = `${pct}%`;
      this.el.btnBoost.classList.toggle('empty', physics.fuel <= 0.02);
    }

    const tiltActive = controls.hasSensorData && save.settings.tiltEnabled;
    this.el.hudTiltWrap.classList.toggle('hidden', !tiltActive);
    if (tiltActive) {
      const pct = 50 + controls.tiltInput * 44;
      this.el.hudTiltDot.style.left = `${pct}%`;
    }

    const showTouchPitch = save.settings.showTouchPitch || !controls.hasSensorData;
    this.el.touchPitchGroup.classList.toggle('hidden', !showTouchPitch);
  }

  showSummary(summary, save, newlyUnlocked) {
    this.hideAllOverlays();
    this.el.hud.classList.add('hidden');
    this.el.sumFlag.innerHTML = getCountryIcon(summary.country.id);
    this.el.sumTitle.textContent = summary.reachedGoal ? 'Space Center erreicht!' : 'Flug beendet!';
    this.el.sumCountry.textContent = `Gelandet in ${summary.country.name}`;
    this.el.sumDist.textContent = `${summary.distance.toLocaleString('de-DE')} m`;
    this.el.sumAlt.textContent = `${summary.maxAltitude.toLocaleString('de-DE')} m`;
    this.el.sumDistCash.textContent = `+$${summary.distCash + summary.altCash}`;
    this.el.sumLoops.textContent = String(summary.loops);
    this.el.sumStuntCash.textContent = `+$${summary.stuntCash}`;
    this.el.sumPickupCash.textContent = `+$${summary.pickupCash}`;
    this.el.sumCountryCash.textContent = `+$${summary.countryBonus}`;
    this.el.sumTotalCash.textContent = `+$${summary.totalCash}`;
    this.el.sumWallet.textContent = `$${save.money.toLocaleString('de-DE')}`;

    if (newlyUnlocked.length > 0) {
      this.el.sumNewAch.innerHTML = newlyUnlocked
        .map((a) => `<div class="sum-ach-row">${ICONS.trophy}<span><strong>${a.title}</strong> (+$${a.reward})</span></div>`)
        .join('');
      this.el.sumNewAch.classList.remove('hidden');
    } else {
      this.el.sumNewAch.classList.add('hidden');
    }

    this.el.summaryOverlay.classList.remove('hidden');
  }

  showShop(save) {
    this.hideAllOverlays();
    this.el.hud.classList.add('hidden');
    this.el.shopMoney.textContent = save.money.toLocaleString('de-DE');

    this.el.shopGrid.innerHTML = '';
    for (const key of UPGRADE_ORDER) {
      const cat = UPGRADES[key];
      const lv = save.upgrades[key] || 0;
      const maxLv = cat.tiers.length - 1;
      const cur = cat.tiers[lv];
      const next = lv < maxLv ? cat.tiers[lv + 1] : null;
      const canAfford = next && save.money >= next.cost;

      const pips = cat.tiers
        .slice(1)
        .map((_, idx) => `<div class="tier-pip ${idx < lv ? 'filled' : ''}"></div>`)
        .join('');

      const card = document.createElement('div');
      card.className = 'shop-item';
      card.innerHTML = `
        <div class="shop-item-head">
          <span class="shop-item-title">${ICONS[cat.iconKey] || ''}<span>${cat.title}</span></span>
          <span>Lv ${lv}/${maxLv}</span>
        </div>
        <div class="tier-pips">${pips}</div>
        <div class="shop-item-name">Aktiv: ${cur.name}</div>
        <div class="shop-item-desc">${next ? `Nächstes: <strong>${next.name}</strong> – ${next.info}` : 'Maximal ausgebaut!'}</div>
      `;

      const btn = document.createElement('button');
      btn.className = next ? (canAfford ? 'btn btn-green btn-small' : 'btn btn-secondary btn-small') : 'btn btn-gold btn-small';
      btn.disabled = !next || !canAfford;
      btn.innerHTML = next
        ? `Kaufen – $${next.cost.toLocaleString('de-DE')}`
        : `${ICONS.check}<span>MAX LEVEL</span>`;
      if (next && canAfford) {
        btn.addEventListener('click', () => this.cb.onBuyUpgrade(key));
      }
      card.appendChild(btn);
      this.el.shopGrid.appendChild(card);
    }

    this.el.shopOverlay.classList.remove('hidden');
  }

  showAchievements(save) {
    this.hideAllOverlays();
    this.el.achCount.textContent = `${save.achievements.length}/${ACHIEVEMENTS.length}`;
    this.el.achList.innerHTML = '';
    for (const a of ACHIEVEMENTS) {
      const unlocked = save.achievements.includes(a.id);
      const row = document.createElement('div');
      row.className = `ach-item ${unlocked ? 'unlocked' : ''}`;
      row.innerHTML = `
        <div class="ach-icon">${unlocked ? getAchievementIcon(a.id) : ICONS.lock}</div>
        <div class="ach-meta">
          <strong>${a.title}</strong>
          <span>${a.desc}</span>
        </div>
        <div class="ach-reward">${unlocked ? ICONS.check : `+$${a.reward}`}</div>
      `;
      this.el.achList.appendChild(row);
    }
    this.el.achOverlay.classList.remove('hidden');
  }

  showSettings(save, controls) {
    this.el.optTiltEnabled.checked = save.settings.tiltEnabled;
    this.el.optTiltSens.value = String(save.settings.tiltSensitivity);
    this.el.optTiltSensVal.textContent = `${save.settings.tiltSensitivity.toFixed(1)}×`;
    this.el.optTiltInvert.checked = save.settings.tiltInvert;
    this.el.optTouchPitch.checked = save.settings.showTouchPitch;
    this.el.optSound.checked = save.settings.soundEnabled;
    this.updateSettingsLive(controls);
    this.el.settingsOverlay.classList.remove('hidden');
  }

  updateSettingsLive(controls) {
    if (this.el.settingsOverlay.classList.contains('hidden')) return;

    let status = 'Aktiv – bewege dein Handy zum Testen!';
    let showBtn = false;
    if (!controls.supportsOrientation) {
      status = 'Kein Neigungssensor erkannt (Desktop? Nutze Pfeiltasten / Touch-Buttons).';
    } else if (controls.permissionState === 'prompt') {
      status = 'Auf iOS bitte einmalig die Sensor-Freigabe erteilen.';
      showBtn = true;
    } else if (controls.permissionState === 'denied') {
      status = 'Sensor blockiert. Bitte Seite neu laden oder Safari-Einstellungen prüfen.';
      showBtn = true;
    } else if (controls.permissionState === 'error') {
      status = 'Sensor benötigt HTTPS (über GitHub Pages automatisch aktiv!).';
      showBtn = true;
    } else if (!controls.hasSensorData) {
      status = 'Warte auf Sensor-Signal... (Am PC bitte Pfeiltasten / W-S nutzen)';
    }

    this.el.tiltStatusText.textContent = status;
    this.el.btnRequestTilt.classList.toggle('hidden', !showBtn);

    const deg = Math.round(controls.calibratedDeg);
    this.el.liveTiltDeg.textContent = `${deg > 0 ? '+' : ''}${deg}°`;
    const pct = 50 + controls.tiltInput * 44;
    this.el.liveTiltDot.style.left = `${pct}%`;
  }

  showVictory() {
    this.hideAllOverlays();
    this.el.hud.classList.add('hidden');
    this.el.victoryOverlay.classList.remove('hidden');
  }

  showCountryBanner(country, bonus) {
    clearTimeout(this.bannerTimeout);
    const bonusText = bonus > 0 ? `  +$${bonus}` : '';
    this.el.countryBanner.innerHTML = `${getCountryIcon(country.id)}<span>WILLKOMMEN IN ${country.name.toUpperCase()}!${bonusText}</span>`;
    this.el.countryBanner.classList.remove('hidden');
    this.bannerTimeout = setTimeout(() => {
      this.el.countryBanner.classList.add('hidden');
    }, 2700);
  }

  showToast(text, iconKey = null) {
    clearTimeout(this.toastTimeout);
    const ico = iconKey && ICONS[iconKey] ? ICONS[iconKey] : '';
    this.el.achToast.innerHTML = `${ico}<span>${text}</span>`;
    this.el.achToast.classList.remove('hidden');
    this.toastTimeout = setTimeout(() => {
      this.el.achToast.classList.add('hidden');
    }, 2800);
  }
}
