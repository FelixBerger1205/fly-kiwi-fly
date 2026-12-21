// Mobile-first Tilt (DeviceOrientation), Touch, and Keyboard Controller

export class Controls {
  constructor(settings, onSettingsChange) {
    this.settings = settings;
    this.onSettingsChange = onSettingsChange;

    // Raw & processed tilt values
    this.rawTiltDeg = 0;        // Raw steering axis angle in degrees
    this.calibratedDeg = 0;     // Offset-adjusted degrees
    this.tiltInput = 0;         // Normalized [-1, 1], +1 = nose UP, -1 = nose DOWN
    this.smoothedTilt = 0;

    // Sensor availability & permission
    this.supportsOrientation = typeof window !== 'undefined' && 'DeviceOrientationEvent' in window;
    this.needsPermission =
      this.supportsOrientation &&
      typeof DeviceOrientationEvent.requestPermission === 'function';
    this.permissionState = this.needsPermission ? 'prompt' : (this.supportsOrientation ? 'granted' : 'unsupported');
    this.hasSensorData = false;
    this.listenerAttached = false;

    // Keyboard & touch pitch/boost state
    this.keys = { up: false, down: false, boost: false };
    this.touchPitch = 0;        // -1, 0, +1
    this.touchBoost = false;

    this._onOrientation = this._onOrientation.bind(this);
    this._onKeyDown = this._onKeyDown.bind(this);
    this._onKeyUp = this._onKeyUp.bind(this);

    this._initKeyboard();
    // If browser doesn't require explicit permission (e.g. Android Chrome), attach immediately
    if (this.supportsOrientation && !this.needsPermission) {
      this._attachOrientationListener();
    }
  }

  _initKeyboard() {
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
  }

  _onKeyDown(e) {
    if (e.code === 'ArrowUp' || e.code === 'ArrowLeft' || e.code === 'KeyW' || e.code === 'KeyA') {
      this.keys.up = true;
    }
    if (e.code === 'ArrowDown' || e.code === 'ArrowRight' || e.code === 'KeyS' || e.code === 'KeyD') {
      this.keys.down = true;
    }
    if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
      this.keys.boost = true;
    }
  }

  _onKeyUp(e) {
    if (e.code === 'ArrowUp' || e.code === 'ArrowLeft' || e.code === 'KeyW' || e.code === 'KeyA') {
      this.keys.up = false;
    }
    if (e.code === 'ArrowDown' || e.code === 'ArrowRight' || e.code === 'KeyS' || e.code === 'KeyD') {
      this.keys.down = false;
    }
    if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
      this.keys.boost = false;
    }
  }

  async requestTiltPermission() {
    if (!this.supportsOrientation) {
      this.permissionState = 'unsupported';
      return false;
    }
    if (!this.needsPermission) {
      this._attachOrientationListener();
      this.permissionState = 'granted';
      return true;
    }
    try {
      const result = await DeviceOrientationEvent.requestPermission();
      if (result === 'granted') {
        this.permissionState = 'granted';
        this.settings.tiltEnabled = true;
        this._attachOrientationListener();
        if (this.onSettingsChange) this.onSettingsChange();
        return true;
      } else {
        this.permissionState = 'denied';
        return false;
      }
    } catch (err) {
      // Happens if not over HTTPS or not triggered by user gesture
      this.permissionState = 'error';
      return false;
    }
  }

  _attachOrientationListener() {
    if (this.listenerAttached) return;
    window.addEventListener('deviceorientation', this._onOrientation, true);
    this.listenerAttached = true;
  }

  _getScreenAngle() {
    if (window.screen && window.screen.orientation && typeof window.screen.orientation.angle === 'number') {
      return window.screen.orientation.angle;
    }
    if (typeof window.orientation === 'number') {
      return window.orientation;
    }
    // Heuristic fallback from viewport aspect
    return window.innerWidth >= window.innerHeight ? 90 : 0;
  }

  _onOrientation(event) {
    if (event.beta === null && event.gamma === null) return;
    this.hasSensorData = true;

    const beta = event.beta ?? 0;   // [-180, 180]
    const gamma = event.gamma ?? 0; // [-90, 90]
    const angle = ((this._getScreenAngle() % 360) + 360) % 360;

    // Steering-wheel tilt:
    // In landscape (kiwi flies left -> right):
    // Tilting RIGHT side UP / LEFT side DOWN should pitch the Kiwi nose UP (+).
    // Tilting RIGHT side DOWN / LEFT side UP should pitch the Kiwi nose DOWN (-).
    let raw = 0;
    if (angle === 90) {
      // Top of phone is on the LEFT -> raising top = +beta -> nose DOWN -> steer = -beta
      raw = -beta;
    } else if (angle === 270) {
      // Top of phone is on the RIGHT -> raising top = +beta -> nose UP -> steer = +beta
      raw = beta;
    } else if (angle === 180) {
      raw = gamma;
    } else {
      // Portrait fallback: tilt right side up = -gamma
      raw = -gamma;
    }

    // Clamp extreme wrap-around values when phone is upside-down
    raw = Math.max(-75, Math.min(75, raw));
    this.rawTiltDeg = raw;
  }

  calibrateZero() {
    this.settings.tiltZeroOffset = this.rawTiltDeg;
    if (this.onSettingsChange) this.onSettingsChange();
  }

  resetCalibration() {
    this.settings.tiltZeroOffset = 0;
    if (this.onSettingsChange) this.onSettingsChange();
  }

  update(dt) {
    // Compute tilt input from rawTiltDeg
    const offset = this.settings.tiltZeroOffset || 0;
    let deg = this.rawTiltDeg - offset;
    if (this.settings.tiltInvert) deg = -deg;
    this.calibratedDeg = deg;

    // Gentle deadzone of 2.8 degrees for steady straight flight
    const deadzone = 2.8;
    const maxAngle = 32 / Math.max(0.4, this.settings.tiltSensitivity || 1.0);
    let normalized = 0;
    if (Math.abs(deg) > deadzone) {
      const sign = Math.sign(deg);
      normalized = sign * Math.min(1, (Math.abs(deg) - deadzone) / maxAngle);
      // Slight curve for fine control near center & snappy loops at full tilt
      normalized = sign * (0.65 * Math.abs(normalized) + 0.35 * normalized * normalized);
    }

    // Low-pass smoothing (fast response, zero jitter)
    const alpha = Math.min(1, dt * 16);
    this.smoothedTilt += (normalized - this.smoothedTilt) * alpha;
    this.tiltInput = this.smoothedTilt;
  }

  getPitchInput() {
    // Keyboard overrides if actively pressed
    if (this.keys.up && !this.keys.down) return 1;
    if (this.keys.down && !this.keys.up) return -1;

    // Touch pitch buttons override if actively held
    if (this.touchPitch !== 0) return this.touchPitch;

    // Otherwise use Tilt Sensor if enabled & receiving data
    if (this.settings.tiltEnabled && this.hasSensorData) {
      return this.tiltInput;
    }

    return 0;
  }

  isBoostPressed() {
    return this.keys.boost || this.touchBoost;
  }

  resetTransient() {
    this.touchPitch = 0;
    this.touchBoost = false;
  }
}
