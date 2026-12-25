import type { CardSnapPack, PowerFxPack } from '../engine/types';

export type MusicMode = 'menu' | 'arena' | 'results';

export const CARD_SNAP_PACKS: Array<{ id: CardSnapPack; name: string; desc: string }> = [
  { id: 'classic', name: 'Classic Flick', desc: 'Crisp paper snap & table slap' },
  { id: 'wooden', name: 'Wooden Table', desc: 'Warm hollow knock on felt wood' },
  { id: 'crisp_foil', name: 'Foil Snap', desc: 'Bright metallic holographic whip' },
  { id: 'arcade_pop', name: 'Arcade Pop', desc: 'Punchy bouncy synth click' },
];

export const POWER_FX_PACKS: Array<{ id: PowerFxPack; name: string; desc: string }> = [
  { id: 'arcade', name: 'Arcade Surge', desc: 'Bright rising energy sweep' },
  { id: 'cosmic', name: 'Cosmic Zap', desc: 'Shimmering sci-fi laser chime' },
  { id: 'cinematic', name: 'Deep Impact', desc: 'Heavy sub-bass drop & whoosh' },
  { id: 'retro_8bit', name: 'Retro 8-Bit', desc: 'Chiptune square-wave power-up' },
];

class SoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private sfxVolume = 0.65;
  private musicVolume = 0.25;
  private cardSnapPack: CardSnapPack = 'classic';
  private powerFxPack: PowerFxPack = 'arcade';
  private haptics = true;
  private unlocked = false;

  // Background music engine state
  private musicMode: MusicMode = 'menu';
  private musicGain: GainNode | null = null;
  private musicTimer: number | null = null;
  private musicStep = 0;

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

      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          this.stopMusicLoop();
        } else if (this.unlocked && this.musicVolume > 0.01) {
          this.startMusicLoop();
        }
      });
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
      this.syncMusicGain();
      if (this.musicVolume > 0.01 && !document.hidden) {
        this.startMusicLoop();
      }
    } catch {
      // Ignore Web Audio restriction errors
    }
  }

  configure(opts: {
    sfxVolume?: number;
    musicVolume?: number;
    cardSnapPack?: CardSnapPack;
    powerFxPack?: PowerFxPack;
    haptics?: boolean;
  }) {
    if (opts.sfxVolume !== undefined) this.sfxVolume = opts.sfxVolume;
    if (opts.cardSnapPack !== undefined) this.cardSnapPack = opts.cardSnapPack;
    if (opts.powerFxPack !== undefined) this.powerFxPack = opts.powerFxPack;
    if (opts.musicVolume !== undefined) {
      this.musicVolume = Math.max(0, Math.min(1, opts.musicVolume));
      this.syncMusicGain();
      if (this.musicVolume <= 0.01) {
        this.stopMusicLoop();
      } else if (this.unlocked && typeof document !== 'undefined' && !document.hidden) {
        this.startMusicLoop();
      }
    }
    if (opts.haptics !== undefined) this.haptics = opts.haptics;
  }

  setMusicMode(mode: MusicMode) {
    if (this.musicMode === mode) return;
    this.musicMode = mode;
    this.musicStep = 0;
    if (this.musicTimer !== null) {
      this.stopMusicLoop();
      if (this.unlocked && this.musicVolume > 0.01 && !document.hidden) {
        this.startMusicLoop();
      }
    }
  }

  private getMusicGain(ctx: AudioContext): GainNode {
    if (!this.musicGain || this.musicGain.context !== ctx) {
      const g = ctx.createGain();
      g.gain.value = this.musicVolume * 0.22;
      g.connect(ctx.destination);
      this.musicGain = g;
    }
    return this.musicGain;
  }

  private syncMusicGain() {
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;
    try {
      this.musicGain.gain.cancelScheduledValues(now);
      this.musicGain.gain.setTargetAtTime(this.musicVolume * 0.22, now, 0.08);
    } catch {
      // Ignore gain automation error
    }
  }

  private stopMusicLoop() {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private startMusicLoop() {
    if (this.musicTimer !== null) return;
    // Tempo per mode: chill groove in menu, energetic pulse in arena, triumphant shimmer in results
    const stepMs =
      this.musicMode === 'arena' ? 215 : this.musicMode === 'results' ? 260 : 285;

    const triggerStep = () => {
      if (!this.unlocked || this.musicVolume <= 0.01 || document.hidden) return;
      const ctx = this.ensureMusicCtx();
      if (!ctx) return;
      const bus = this.getMusicGain(ctx);
      const now = ctx.currentTime;
      const step = this.musicStep++;
      const bar = Math.floor(step / 8) % 4;
      const beat = step % 8;

      if (this.musicMode === 'arena') {
        // Energetic arcade card-table synth groove (A minor -> F -> C -> G)
        const bassRoots = [110.0, 87.31, 130.81, 98.0];
        const arpChords: number[][] = [
          [220.0, 261.63, 329.63, 440.0],
          [174.61, 220.0, 261.63, 349.23],
          [196.0, 261.63, 329.63, 392.0],
          [196.0, 246.94, 293.66, 392.0],
        ];
        const root = bassRoots[bar];
        const chord = arpChords[bar];

        // Punchy warm bass pulse on even steps
        if (beat % 2 === 0) {
          this.musicNote(ctx, bus, root, 0.19, 'triangle', beat === 0 ? 0.36 : 0.24, now, root * 0.99);
        }
        // Bright playful pluck arpeggio
        const note = chord[(beat + bar) % chord.length] * (beat >= 4 ? 2 : 1);
        this.musicNote(ctx, bus, note, 0.17, 'sine', 0.14, now);
        // Subtle crisp shaker hat on off-beats
        if (beat % 2 === 1) {
          this.musicHat(ctx, bus, 0.04, 0.06, now);
        }
      } else if (this.musicMode === 'results') {
        // Warm celebratory major chord shimmer (C -> G -> Am -> F)
        const padChords: number[][] = [
          [261.63, 329.63, 392.0, 523.25],
          [246.94, 293.66, 392.0, 493.88],
          [220.0, 261.63, 329.63, 440.0],
          [174.61, 261.63, 349.23, 440.0],
        ];
        const chord = padChords[bar];
        if (beat === 0) {
          chord.slice(0, 3).forEach((f) => {
            this.musicNote(ctx, bus, f, 1.45, 'sine', 0.11, now);
          });
        }
        const chime = chord[beat % chord.length] * 2;
        if (beat % 2 === 0) {
          this.musicNote(ctx, bus, chime, 0.32, 'triangle', 0.09, now);
        }
      } else {
        // Chill neon arcade lobby/menu lo-fi pulse (Fmaj7 -> Em7 -> Dm7 -> Cmaj7)
        const chords: number[][] = [
          [174.61, 220.0, 261.63, 329.63],
          [164.81, 196.0, 246.94, 293.66],
          [146.83, 174.61, 220.0, 261.63],
          [130.81, 164.81, 196.0, 246.94],
        ];
        const chord = chords[bar];
        if (beat === 0) {
          chord.forEach((f) => {
            this.musicNote(ctx, bus, f, 1.9, 'sine', 0.095, now);
          });
        }
        if (beat === 0 || beat === 4) {
          this.musicNote(ctx, bus, chord[0] * 0.5, 0.45, 'triangle', 0.25, now);
        }
        if (beat === 2 || beat === 5 || beat === 7) {
          const mel = chord[beat % chord.length] * 2;
          this.musicNote(ctx, bus, mel, 0.34, 'sine', 0.09, now);
        }
      }
    };

    triggerStep();
    this.musicTimer = window.setInterval(triggerStep, stepMs);
  }

  private ensureMusicCtx(): AudioContext | null {
    if (!this.unlocked || this.musicVolume <= 0.01) return null;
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

  private musicNote(
    ctx: AudioContext,
    bus: GainNode,
    freq: number,
    dur: number,
    type: OscillatorType,
    peak: number,
    startTime: number,
    slideTo?: number,
  ) {
    try {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, startTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), startTime + dur);

      g.gain.setValueAtTime(0.0001, startTime);
      g.gain.linearRampToValueAtTime(peak, startTime + Math.min(0.03, dur * 0.2));
      g.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

      osc.connect(g);
      g.connect(bus);
      osc.start(startTime);
      osc.stop(startTime + dur + 0.03);
    } catch {
      // Ignore audio node scheduling errors
    }
  }

  private musicHat(ctx: AudioContext, bus: GainNode, dur: number, peak: number, startTime: number) {
    try {
      const src = ctx.createBufferSource();
      src.buffer = this.getNoiseBuffer(ctx);
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 6200;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, startTime);
      g.gain.linearRampToValueAtTime(peak, startTime + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);
      src.connect(hp);
      hp.connect(g);
      g.connect(bus);
      src.start(startTime);
      src.stop(startTime + dur + 0.02);
    } catch {
      // Ignore hat error
    }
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

  /** Tactile card snap tailored to the selected Card Snap Audio Pack */
  playCard(packOverride?: CardSnapPack) {
    const pack = packOverride ?? this.cardSnapPack;
    if (pack === 'wooden') {
      this.noiseBurst(0.065, 'lowpass', 1200, 420, 1.0, 0.2, 0);
      this.tone(165, 0.09, 'triangle', 0.24, 0.015, 78);
      this.tone(290, 0.045, 'sine', 0.14, 0.01, 140);
      this.vibrate(18);
    } else if (pack === 'crisp_foil') {
      this.noiseBurst(0.075, 'highpass', 3200, 6400, 1.4, 0.22, 0);
      this.noiseBurst(0.06, 'bandpass', 4800, 2200, 2.2, 0.14, 0.025);
      this.tone(980, 0.065, 'sine', 0.08, 0.015, 1680);
      this.vibrate(14);
    } else if (pack === 'arcade_pop') {
      this.tone(360, 0.06, 'sine', 0.19, 0, 740);
      this.tone(620, 0.055, 'triangle', 0.12, 0.03, 980);
      this.noiseBurst(0.04, 'bandpass', 2600, 1800, 1.8, 0.1, 0);
      this.vibrate(12);
    } else {
      // Classic Flick
      this.noiseBurst(0.085, 'bandpass', 2400, 900, 1.4, 0.22, 0);
      this.tone(210, 0.075, 'triangle', 0.18, 0.025, 95);
      this.noiseBurst(0.055, 'lowpass', 700, 260, 0.9, 0.14, 0.055);
      this.vibrate(16);
    }
  }

  /** Soft rising paper slide when pulling from the Draw Pile */
  drawCard() {
    if (this.cardSnapPack === 'crisp_foil') {
      this.noiseBurst(0.1, 'highpass', 2600, 5200, 1.3, 0.15, 0);
      this.tone(540, 0.08, 'sine', 0.06, 0.01, 880);
    } else if (this.cardSnapPack === 'arcade_pop') {
      this.tone(290, 0.075, 'sine', 0.1, 0, 520);
      this.tone(440, 0.06, 'triangle', 0.06, 0.03, 660);
    } else if (this.cardSnapPack === 'wooden') {
      this.noiseBurst(0.09, 'bandpass', 750, 1600, 1.1, 0.15, 0);
      this.tone(190, 0.07, 'triangle', 0.09, 0.01, 260);
    } else {
      this.noiseBurst(0.11, 'bandpass', 950, 2800, 1.6, 0.17, 0);
      this.tone(300, 0.08, 'sine', 0.075, 0.01, 460);
    }
    this.vibrate(10);
  }

  /** Rapid card cascade for match start */
  shuffle() {
    for (let i = 0; i < 4; i++) {
      this.noiseBurst(0.06, 'bandpass', 1800 + i * 250, 1100, 1.8, 0.13, i * 0.065);
    }
  }

  /** High-impact sweep for action & power cards tailored to selected Power FX Pack */
  powerCard(packOverride?: PowerFxPack) {
    const pack = packOverride ?? this.powerFxPack;
    if (pack === 'cosmic') {
      this.tone(880, 0.16, 'sine', 0.15, 0, 1760);
      this.tone(440, 0.22, 'triangle', 0.12, 0.03, 1320);
      this.tone(1320, 0.26, 'sine', 0.08, 0.08, 2093);
      this.noiseBurst(0.14, 'highpass', 3000, 6500, 1.5, 0.12, 0.02);
      this.vibrate([18, 22, 26]);
    } else if (pack === 'cinematic') {
      this.tone(130, 0.34, 'sine', 0.28, 0, 44);
      this.tone(196, 0.28, 'sawtooth', 0.1, 0.02, 72);
      this.noiseBurst(0.26, 'lowpass', 1800, 320, 0.85, 0.24, 0);
      this.tone(392, 0.22, 'triangle', 0.11, 0.09, 261);
      this.vibrate([32, 26, 36]);
    } else if (pack === 'retro_8bit') {
      const notes = [330, 440, 554.37, 659.25, 880];
      notes.forEach((f, idx) => {
        this.tone(f, 0.065, 'square', 0.095, idx * 0.045);
      });
      this.vibrate([16, 16, 20]);
    } else {
      // Arcade Surge
      this.noiseBurst(0.18, 'bandpass', 600, 3200, 1.1, 0.2, 0);
      this.tone(190, 0.18, 'sawtooth', 0.11, 0, 560);
      this.tone(520, 0.24, 'triangle', 0.15, 0.07, 940);
      this.tone(130, 0.16, 'sine', 0.2, 0.02, 58);
      this.vibrate([22, 28, 22]);
    }
  }

  /** Instant preview triggers for Settings Sound Pack picker */
  previewCardSnap(pack: CardSnapPack) {
    this.unlock();
    this.playCard(pack);
  }

  previewPowerFx(pack: PowerFxPack) {
    this.unlock();
    this.powerCard(pack);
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

  /** Crisp confetti cannon pop + fluttering paper burst */
  confettiPop(delay = 0) {
    this.tone(150, 0.09, 'sine', 0.2, delay, 52);
    this.noiseBurst(0.14, 'bandpass', 1800, 3800, 0.9, 0.16, delay + 0.01);
    this.noiseBurst(0.24, 'highpass', 3600, 6200, 0.7, 0.09, delay + 0.04);
  }

  /** Soft celebratory firework burst sparkle */
  fireworkPop(delay = 0) {
    this.tone(120, 0.11, 'sine', 0.12, delay, 42);
    this.noiseBurst(0.18, 'highpass', 2800, 5600, 0.85, 0.085, delay + 0.01);
    const shimmerNotes = [1567.98, 2093.0, 2637.02];
    shimmerNotes.forEach((freq, idx) => {
      this.tone(freq, 0.18, 'sine', 0.032, delay + 0.03 + idx * 0.035);
    });
  }

  /** Celebratory triumph fanfare with confetti cannons, brassy chord swell & sparkling chimes */
  victory() {
    // 1. Opening confetti cannon burst
    this.confettiPop(0);
    this.confettiPop(0.22);

    // 2. Classic triumphant ascending fanfare melody (C5 -> E5 -> G5 -> C6)
    const melody: Array<{ freq: number; dur: number; delay: number; gain: number }> = [
      { freq: 523.25, dur: 0.16, delay: 0.04, gain: 0.13 },
      { freq: 659.25, dur: 0.16, delay: 0.16, gain: 0.13 },
      { freq: 783.99, dur: 0.18, delay: 0.28, gain: 0.14 },
      { freq: 1046.5, dur: 0.62, delay: 0.42, gain: 0.16 },
    ];
    for (const n of melody) {
      this.tone(n.freq, n.dur, 'triangle', n.gain, n.delay);
      this.tone(n.freq * 1.004, n.dur * 0.9, 'sawtooth', n.gain * 0.34, n.delay);
    }

    // 3. Warm C-major celebratory chord swell resolving on the high C6
    const chord = [261.63, 329.63, 392.0, 523.25, 659.25];
    chord.forEach((f, i) => {
      this.tone(f, 0.72, 'triangle', 0.075, 0.42 + i * 0.012);
    });

    // 4. Shimmering golden bell arpeggio sparkles
    const sparkles = [1046.5, 1318.51, 1567.98, 2093.0, 2637.02];
    sparkles.forEach((f, i) => {
      this.tone(f, 0.28, 'sine', 0.055, 0.56 + i * 0.065);
    });

    // 5. Staggered distant firework pops echoing during confetti rain
    this.fireworkPop(0.88);
    this.fireworkPop(1.36);

    // 6. Joyful victory haptic pattern
    this.vibrate([30, 35, 50, 40, 80]);
  }

  defeat() {
    this.tone(340, 0.24, 'sawtooth', 0.08, 0, 240);
    this.tone(240, 0.36, 'sawtooth', 0.08, 0.18, 150);
  }

  join() {
    this.tone(480, 0.08, 'sine', 0.1, 0, 640);
    this.tone(640, 0.12, 'sine', 0.1, 0.06, 780);
  }
}

export const sound = new SoundEngine();
