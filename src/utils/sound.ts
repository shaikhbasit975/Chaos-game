class SoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private sfxVolume = 0.65;
  private haptics = true;
  private unlocked = false;

  constructor() {
    if (typeof window !== 'undefined') {
      const unlock = () => {
        this.unlock();
        window.removeEventListener('pointerdown', unlock);
        window.removeEventListener('keydown', unlock);
        window.removeEventListener('touchstart', unlock);
      };
      window.addEventListener('pointerdown', unlock, { passive: true });
      window.addEventListener('keydown', unlock, { passive: true });
      window.addEventListener('touchstart', unlock, { passive: true });
    }
  }

  unlock() {
    this.unlocked = true;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    } catch {
      // Ignore Web Audio restriction errors
    }
  }

  configure(opts: { sfxVolume?: number; haptics?: boolean }) {
    if (opts.sfxVolume !== undefined) this.sfxVolume = opts.sfxVolume;
    if (opts.haptics !== undefined) this.haptics = opts.haptics;
  }

  private ensureCtx(): AudioContext | null {
    if (!this.unlocked || this.sfxVolume <= 0.01) return null;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const len = Math.floor(ctx.sampleRate * 0.35);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  private noiseBurst(
    dur: number,
    filterType: BiquadFilterType,
    freqStart: number,
    freqEnd: number,
    q = 1.2,
    gainPeak = 0.16,
    delay = 0,
  ) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(freqStart, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(80, freqEnd), now + dur);
    filter.Q.setValueAtTime(q, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak * this.sfxVolume, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + dur + 0.02);
  }

  private tone(
    freq: number,
    dur: number,
    type: OscillatorType = 'triangle',
    gainPeak = 0.14,
    delay = 0,
    slideTo?: number,
  ) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + dur);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak * this.sfxVolume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  vibrate(ms: number | number[]) {
    if (!this.unlocked || !this.haptics) return;
    try {
      navigator.vibrate?.(ms);
    } catch {
      // Unsupported on desktop/iOS
    }
  }

  select() {
    this.tone(520, 0.045, 'sine', 0.075, 0, 680);
  }

  invalid() {
    this.tone(175, 0.08, 'triangle', 0.12, 0, 120);
    this.tone(140, 0.09, 'triangle', 0.1, 0.06, 95);
    this.vibrate(12);
  }

  /** Crisp tactile card flick + table slap */
  playCard() {
    this.noiseBurst(0.085, 'bandpass', 2400, 900, 1.4, 0.22, 0);
    this.tone(210, 0.075, 'triangle', 0.18, 0.025, 95);
    this.noiseBurst(0.055, 'lowpass', 700, 260, 0.9, 0.14, 0.055);
    this.vibrate(16);
  }

  /** Soft rising paper slide when pulling from the Draw Pile */
  drawCard() {
    this.noiseBurst(0.11, 'bandpass', 950, 2800, 1.6, 0.17, 0);
    this.tone(300, 0.08, 'sine', 0.075, 0.01, 460);
    this.vibrate(10);
  }

  /** Rapid card cascade for match start */
  shuffle() {
    for (let i = 0; i < 4; i++) {
      this.noiseBurst(0.06, 'bandpass', 1800 + i * 250, 1100, 1.8, 0.13, i * 0.065);
    }
  }

  /** High-impact sweep for action & power cards */
  powerCard() {
    this.noiseBurst(0.18, 'bandpass', 600, 3200, 1.1, 0.2, 0);
    this.tone(190, 0.18, 'sawtooth', 0.11, 0, 560);
    this.tone(520, 0.24, 'triangle', 0.15, 0.07, 940);
    this.tone(130, 0.16, 'sine', 0.2, 0.02, 58);
    this.vibrate([22, 28, 22]);
  }

  block() {
    this.tone(620, 0.09, 'triangle', 0.16, 0, 920);
    this.tone(920, 0.15, 'sine', 0.14, 0.045, 1240);
    this.noiseBurst(0.09, 'highpass', 2400, 4200, 1.2, 0.1, 0);
    this.vibrate(28);
  }

  yourTurn() {
    this.tone(587.33, 0.09, 'sine', 0.1, 0);
    this.tone(880, 0.14, 'triangle', 0.09, 0.07);
  }

  chaosCall() {
    this.noiseBurst(0.1, 'bandpass', 1400, 3600, 1.3, 0.15, 0);
    this.tone(440, 0.1, 'square', 0.085, 0, 660);
    this.tone(660, 0.16, 'square', 0.095, 0.08, 880);
    this.tone(880, 0.22, 'triangle', 0.12, 0.15, 1174);
    this.vibrate([25, 25, 45]);
  }

  tick(urgent = false) {
    this.tone(urgent ? 1020 : 780, 0.04, 'sine', urgent ? 0.1 : 0.065);
  }

  victory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => this.tone(n, 0.28, 'triangle', 0.14, i * 0.09));
    this.noiseBurst(0.22, 'highpass', 3000, 5200, 0.8, 0.08, 0.25);
    this.vibrate([30, 40, 60]);
  }

  defeat() {
    this.tone(340, 0.24, 'sawtooth', 0.08, 0, 240);
    this.tone(240, 0.36, 'sawtooth', 0.08, 0.18, 150);
  }

  /** Heavy table slam when a thrown card lands */
  slam() {
    this.tone(120, 0.16, 'sine', 0.3, 0, 45);
    this.noiseBurst(0.09, 'lowpass', 1800, 300, 0.8, 0.2, 0);
  }

  join() {
    this.tone(480, 0.08, 'sine', 0.1, 0, 640);
    this.tone(640, 0.12, 'sine', 0.1, 0.06, 780);
  }
}

export const sound = new SoundEngine();
