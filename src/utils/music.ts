/** Procedural background soundtrack (Web Audio, no audio files, loops forever). */
const BPM = 104;
const STEP = 60 / BPM / 4;
// Am – F – C – G, one bar each
const BARS = [
  { bass: 55.0, chord: [220.0, 261.63, 329.63] },
  { bass: 43.65, chord: [174.61, 220.0, 261.63] },
  { bass: 65.41, chord: [196.0, 261.63, 329.63] },
  { bass: 49.0, chord: [196.0, 246.94, 293.66] },
];
const ARP = [0, 1, 2, 1, 0, 2, 1, 2];

export class Music {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private next = 0;
  private step = 0;
  private volume = 0.4;

  constructor() {
    if (typeof window === 'undefined') return;
    const start = () => this.start();
    window.addEventListener('pointerdown', start, { passive: true });
    window.addEventListener('keydown', start, { passive: true });
    document.addEventListener('visibilitychange', () => {
      if (!this.ctx) return;
      if (document.hidden) void this.ctx.suspend();
      else void this.ctx.resume();
    });
  }

  get playing(): boolean {
    return this.timer !== null && this.ctx?.state === 'running';
  }

  setVolume(v: number) {
    this.volume = v;
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(v * 1.4, this.ctx.currentTime, 0.08);
  }

  start() {
    try {
      if (!this.ctx) {
        this.ctx = new AudioContext();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.volume * 1.4;
        this.master.connect(this.ctx.destination);
        const len = Math.floor(this.ctx.sampleRate * 0.2);
        this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const d = this.noise.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      }
      if (this.ctx.state === 'suspended' && !document.hidden) void this.ctx.resume();
      if (this.timer === null) {
        this.next = this.ctx.currentTime + 0.05;
        this.timer = setInterval(() => this.schedule(), 60);
      }
    } catch {
      // Web Audio unavailable
    }
  }

  private schedule() {
    const ctx = this.ctx!;
    if (this.next < ctx.currentTime) this.next = ctx.currentTime + 0.05;
    while (this.next < ctx.currentTime + 0.25) {
      if (this.volume > 0.01) this.play(this.step, this.next);
      this.next += STEP;
      this.step = (this.step + 1) % 64;
    }
  }

  private note(freq: number, t: number, dur: number, type: OscillatorType, peak: number, cutoff = 4000, attack = 0.01) {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    lp.type = 'lowpass';
    lp.frequency.value = cutoff;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(lp).connect(g).connect(this.master!);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  private hit(t: number, dur: number, peak: number, hp: number) {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    const f = ctx.createBiquadFilter();
    const g = ctx.createGain();
    src.buffer = this.noise;
    f.type = 'highpass';
    f.frequency.value = hp;
    g.gain.setValueAtTime(peak, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(this.master!);
    src.start(t);
    src.stop(t + dur);
  }

  private play(step: number, t: number) {
    const bar = BARS[Math.floor(step / 16)];
    const s = step % 16;
    if (s === 0) bar.chord.forEach((f) => this.note(f, t, STEP * 16, 'sawtooth', 0.045, 900, 0.35));
    if (s % 4 === 0) {
      // kick
      const ctx = this.ctx!;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.setValueAtTime(140, t);
      o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
      g.gain.setValueAtTime(0.32, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
      o.connect(g).connect(this.master!);
      o.start(t);
      o.stop(t + 0.2);
    }
    if (s === 4 || s === 12) this.hit(t, 0.12, 0.12, 1800);
    if (s % 2 === 1) this.hit(t, 0.035, 0.05, 7000);
    if (s % 2 === 0 && s % 8 !== 6) this.note(bar.bass * (s % 8 === 4 ? 2 : 1), t, STEP * 1.7, 'square', 0.11, 420);
    if (s % 2 === 0 && Math.floor(step / 64) === 0) {
      this.note(bar.chord[ARP[(s / 2) % 8]] * 2, t, STEP * 2.4, 'triangle', 0.075, 3200);
    }
  }
}

export const music = new Music();
