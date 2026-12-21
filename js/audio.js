// Procedural Web Audio API sound effects & rocket loop (iOS Safari safe)

export class SoundEngine {
  constructor(settings) {
    this.settings = settings;
    this.ctx = null;
    this.noiseBuffer = null;
    this.rocketNodes = null;
    this.isRocketPlaying = false;
  }

  unlock() {
    if (!this.settings.soundEnabled) return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this._createNoiseBuffer();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  _createNoiseBuffer() {
    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * 1.5;
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
  }

  _ready() {
    if (!this.settings.soundEnabled) return false;
    if (!this.ctx) this.unlock();
    return this.ctx && this.ctx.state === 'running';
  }

  _tone(freq, endFreq, duration, type = 'sine', gainPeak = 0.18, delay = 0) {
    if (!this._ready()) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  _noise(duration, filterFreq = 800, gainPeak = 0.2, delay = 0) {
    if (!this._ready() || !this.noiseBuffer) return;
    const now = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterFreq, now);
    filter.frequency.exponentialRampToValueAtTime(160, now + duration);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(gainPeak, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  playLaunch(launcherLv) {
    if (!this._ready()) return;
    if (launcherLv >= 5) {
      // Mega Cannon BOOM!
      this._noise(0.55, 650, 0.36);
      this._tone(160, 38, 0.42, 'sawtooth', 0.24);
      this._tone(95, 32, 0.48, 'sine', 0.28);
    } else if (launcherLv >= 3) {
      // Slingshot / Catapult twang
      this._tone(160, 520, 0.24, 'triangle', 0.22);
      this._tone(240, 680, 0.18, 'sine', 0.14, 0.04);
      this._noise(0.18, 1200, 0.12);
    } else {
      // Spring / Trampoline / Jump boing!
      this._tone(220, 580, 0.22, 'sine', 0.22);
      this._tone(330, 740, 0.16, 'triangle', 0.14, 0.05);
    }
  }

  playCoin(isStar = false) {
    if (!this._ready()) return;
    if (isStar) {
      this._tone(880, 880, 0.11, 'sine', 0.16, 0);
      this._tone(1174, 1174, 0.12, 'sine', 0.16, 0.06);
      this._tone(1568, 1568, 0.18, 'triangle', 0.16, 0.12);
    } else {
      this._tone(987, 987, 0.08, 'sine', 0.15, 0);
      this._tone(1318, 1318, 0.16, 'sine', 0.15, 0.06);
    }
  }

  playFuel() {
    if (!this._ready()) return;
    this._tone(330, 495, 0.12, 'triangle', 0.18, 0);
    this._tone(495, 740, 0.16, 'triangle', 0.18, 0.08);
  }

  playUpdraft() {
    if (!this._ready()) return;
    this._tone(340, 820, 0.3, 'sine', 0.14);
    this._noise(0.28, 2200, 0.1);
  }

  playBalloon() {
    if (!this._ready()) return;
    this._tone(190, 620, 0.2, 'sine', 0.24);
    this._tone(520, 860, 0.15, 'triangle', 0.15, 0.07);
  }

  playBounce() {
    if (!this._ready()) return;
    this._tone(150, 480, 0.22, 'sine', 0.24);
    this._tone(280, 560, 0.14, 'triangle', 0.12, 0.04);
  }

  playStunt() {
    if (!this._ready()) return;
    this._tone(523, 523, 0.1, 'triangle', 0.18, 0);
    this._tone(659, 659, 0.1, 'triangle', 0.18, 0.08);
    this._tone(784, 784, 0.12, 'triangle', 0.18, 0.16);
    this._tone(1046, 1046, 0.24, 'sine', 0.2, 0.24);
  }

  playCountry() {
    if (!this._ready()) return;
    const notes = [523, 659, 784, 1046, 1318];
    notes.forEach((n, idx) => {
      this._tone(n, n, 0.16, 'triangle', 0.16, idx * 0.08);
    });
  }

  playCrash(isWater) {
    if (!this._ready()) return;
    if (isWater) {
      this._noise(0.45, 1600, 0.28);
      this._tone(380, 140, 0.25, 'sine', 0.16);
    } else {
      this._noise(0.26, 520, 0.26);
      this._tone(260, 75, 0.32, 'sawtooth', 0.16);
      // Funny cartoon slide down
      this._tone(580, 190, 0.36, 'sine', 0.11, 0.08);
    }
  }

  playBuy() {
    if (!this._ready()) return;
    this._tone(880, 880, 0.08, 'sine', 0.16, 0);
    this._tone(1320, 1320, 0.22, 'triangle', 0.18, 0.07);
  }

  playAchievement() {
    if (!this._ready()) return;
    [587, 740, 880, 1174].forEach((n, i) => {
      this._tone(n, n, 0.18, 'triangle', 0.16, i * 0.09);
    });
  }

  playVictory() {
    if (!this._ready()) return;
    this._noise(1.1, 700, 0.28);
    const fanfare = [523, 659, 784, 1046, 987, 1046, 1318];
    fanfare.forEach((n, i) => {
      this._tone(n, n, 0.22, 'triangle', 0.18, 0.15 + i * 0.11);
    });
  }

  setRocketActive(active) {
    if (!this.settings.soundEnabled || !this.ctx || this.ctx.state !== 'running') {
      active = false;
    }
    if (active === this.isRocketPlaying) return;
    this.isRocketPlaying = active;

    if (active) {
      if (!this.noiseBuffer) return;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.loop = true;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 520;
      filter.Q.value = 0.7;

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, this.ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.16, this.ctx.currentTime + 0.06);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      src.start();
      this.rocketNodes = { src, gain };
    } else if (this.rocketNodes) {
      try {
        const { src, gain } = this.rocketNodes;
        const now = this.ctx.currentTime;
        gain.gain.cancelScheduledValues(now);
        gain.gain.linearRampToValueAtTime(0.0001, now + 0.08);
        src.stop(now + 0.1);
      } catch (e) {}
      this.rocketNodes = null;
    }
  }
}
