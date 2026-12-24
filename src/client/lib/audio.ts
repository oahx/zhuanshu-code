import type { BgmPreset } from "../../shared/types";

interface ChordStep {
  melody: number;
  bass?: number;
  harmony?: number;
  dur: number;
}

// Rich polyphonic music-box & dreamy pad arrangements (100% Web Audio, zero dead MP3 links)
const MELODIES: Record<Exclude<BgmPreset, "none">, ChordStep[]> = {
  christmas: [
    // Silent Night (平安夜) celesta & warm pad arrangement in C major
    { melody: 392.0, bass: 130.81, harmony: 261.63, dur: 0.72 }, // G4.
    { melody: 440.0, harmony: 329.63, dur: 0.28 }, // A4
    { melody: 392.0, harmony: 261.63, dur: 0.52 }, // G4
    { melody: 329.63, bass: 130.81, harmony: 261.63, dur: 1.12 }, // E4
    { melody: 392.0, bass: 130.81, harmony: 261.63, dur: 0.72 }, // G4.
    { melody: 440.0, harmony: 329.63, dur: 0.28 }, // A4
    { melody: 392.0, harmony: 261.63, dur: 0.52 }, // G4
    { melody: 329.63, bass: 130.81, harmony: 261.63, dur: 1.12 }, // E4
    { melody: 587.33, bass: 196.0, harmony: 392.0, dur: 0.88 }, // D5
    { melody: 587.33, harmony: 392.0, dur: 0.46 }, // D5
    { melody: 493.88, bass: 196.0, harmony: 392.0, dur: 1.08 }, // B4
    { melody: 523.25, bass: 130.81, harmony: 329.63, dur: 0.88 }, // C5
    { melody: 523.25, harmony: 329.63, dur: 0.46 }, // C5
    { melody: 392.0, bass: 130.81, harmony: 261.63, dur: 1.08 }, // G4
    { melody: 440.0, bass: 174.61, harmony: 349.23, dur: 0.88 }, // A4
    { melody: 440.0, harmony: 349.23, dur: 0.46 }, // A4
    { melody: 523.25, bass: 174.61, harmony: 349.23, dur: 0.68 }, // C5.
    { melody: 493.88, harmony: 349.23, dur: 0.28 }, // B4
    { melody: 440.0, harmony: 349.23, dur: 0.48 }, // A4
    { melody: 392.0, bass: 130.81, harmony: 329.63, dur: 0.72 }, // G4.
    { melody: 440.0, harmony: 329.63, dur: 0.28 }, // A4
    { melody: 392.0, harmony: 261.63, dur: 0.52 }, // G4
    { melody: 329.63, bass: 130.81, harmony: 261.63, dur: 1.18 }, // E4
    { melody: 587.33, bass: 196.0, harmony: 392.0, dur: 0.84 }, // D5
    { melody: 698.46, harmony: 493.88, dur: 0.68 }, // F5.
    { melody: 587.33, harmony: 392.0, dur: 0.28 }, // D5
    { melody: 493.88, harmony: 392.0, dur: 0.52 }, // B4
    { melody: 523.25, bass: 130.81, harmony: 329.63, dur: 1.12 }, // C5
    { melody: 659.25, bass: 130.81, harmony: 392.0, dur: 1.18 }, // E5
    { melody: 523.25, bass: 196.0, harmony: 392.0, dur: 0.54 }, // C5
    { melody: 392.0, harmony: 329.63, dur: 0.54 }, // G4
    { melody: 329.63, bass: 196.0, harmony: 261.63, dur: 0.58 }, // E4
    { melody: 392.0, bass: 196.0, harmony: 293.66, dur: 0.64 }, // G4.
    { melody: 349.23, harmony: 293.66, dur: 0.28 }, // F4
    { melody: 293.66, harmony: 246.94, dur: 0.52 }, // D4
    { melody: 261.63, bass: 130.81, harmony: 329.63, dur: 1.48 }, // C4
  ],
  musicbox: [
    { melody: 659.25, bass: 130.81, harmony: 329.63, dur: 0.62 },
    { melody: 587.33, harmony: 392.0, dur: 0.62 },
    { melody: 523.25, bass: 110.0, harmony: 329.63, dur: 0.62 },
    { melody: 493.88, harmony: 392.0, dur: 0.62 },
    { melody: 440.0, bass: 174.61, harmony: 261.63, dur: 0.62 },
    { melody: 392.0, harmony: 261.63, dur: 0.62 },
    { melody: 440.0, bass: 174.61, harmony: 349.23, dur: 0.62 },
    { melody: 493.88, bass: 196.0, harmony: 392.0, dur: 0.72 },
    { melody: 523.25, bass: 130.81, harmony: 329.63, dur: 0.48 },
    { melody: 659.25, harmony: 392.0, dur: 0.48 },
    { melody: 783.99, bass: 196.0, harmony: 493.88, dur: 0.62 },
    { melody: 659.25, harmony: 392.0, dur: 0.62 },
    { melody: 587.33, bass: 146.83, harmony: 349.23, dur: 0.62 },
    { melody: 523.25, bass: 130.81, harmony: 329.63, dur: 0.96 },
  ],
  birthday: [
    { melody: 392.0, bass: 130.81, dur: 0.34 },
    { melody: 392.0, dur: 0.24 },
    { melody: 440.0, bass: 130.81, harmony: 329.63, dur: 0.56 },
    { melody: 392.0, harmony: 261.63, dur: 0.56 },
    { melody: 523.25, bass: 174.61, harmony: 329.63, dur: 0.56 },
    { melody: 493.88, bass: 196.0, harmony: 392.0, dur: 1.02 },
    { melody: 392.0, bass: 196.0, dur: 0.34 },
    { melody: 392.0, dur: 0.24 },
    { melody: 440.0, bass: 196.0, harmony: 349.23, dur: 0.56 },
    { melody: 392.0, harmony: 293.66, dur: 0.56 },
    { melody: 587.33, bass: 196.0, harmony: 392.0, dur: 0.56 },
    { melody: 523.25, bass: 130.81, harmony: 329.63, dur: 1.02 },
    { melody: 392.0, bass: 130.81, dur: 0.34 },
    { melody: 392.0, dur: 0.24 },
    { melody: 783.99, bass: 130.81, harmony: 523.25, dur: 0.56 },
    { melody: 659.25, harmony: 392.0, dur: 0.56 },
    { melody: 523.25, bass: 174.61, harmony: 349.23, dur: 0.56 },
    { melody: 493.88, harmony: 329.63, dur: 0.56 },
    { melody: 440.0, bass: 174.61, harmony: 349.23, dur: 0.92 },
  ],
  starlight: [
    { melody: 523.25, bass: 130.81, harmony: 329.63, dur: 0.56 },
    { melody: 659.25, harmony: 392.0, dur: 0.56 },
    { melody: 783.99, bass: 164.81, harmony: 493.88, dur: 0.56 },
    { melody: 987.77, harmony: 659.25, dur: 0.78 },
    { melody: 880.0, bass: 174.61, harmony: 523.25, dur: 0.56 },
    { melody: 783.99, harmony: 440.0, dur: 0.56 },
    { melody: 659.25, bass: 196.0, harmony: 392.0, dur: 0.76 },
    { melody: 587.33, bass: 146.83, harmony: 349.23, dur: 0.56 },
    { melody: 659.25, harmony: 392.0, dur: 0.56 },
    { melody: 783.99, bass: 130.81, harmony: 523.25, dur: 0.96 },
  ],
};

export class BgmPlayer {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private delayNode: DelayNode | null = null;
  private timer: number | null = null;
  private htmlAudio: HTMLAudioElement | null = null;
  private playing = false;
  private noteIndex = 0;
  private preset: BgmPreset = "musicbox";
  private customUrl = "";

  configure(preset: BgmPreset, customUrl?: string) {
    const nextUrl = (customUrl || "").trim();
    const changed = this.preset !== preset || this.customUrl !== nextUrl;
    this.preset = preset;
    this.customUrl = nextUrl;
    if (changed && this.playing) {
      this.stop();
      this.start();
    }
  }

  isPlaying() {
    return this.playing;
  }

  private ensureContext() {
    if (this.ctx) return this.ctx;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;

    const ctx = new AudioCtx();
    const master = ctx.createGain();
    master.gain.value = 0.72;

    // Gentle stereo-like echo feedback for dreamy music-box hall shimmer
    const delay = ctx.createDelay(1.0);
    delay.delayTime.value = 0.28;
    const fb = ctx.createGain();
    fb.gain.value = 0.26;
    const wet = ctx.createGain();
    wet.gain.value = 0.24;

    delay.connect(fb);
    fb.connect(delay);
    delay.connect(wet);
    wet.connect(master);
    master.connect(ctx.destination);

    this.ctx = ctx;
    this.masterGain = master;
    this.delayNode = delay;
    return ctx;
  }

  start() {
    if (this.playing) return;
    if (this.customUrl) {
      this.htmlAudio = new Audio(this.customUrl);
      this.htmlAudio.loop = true;
      this.htmlAudio.volume = 0.62;
      this.htmlAudio
        .play()
        .then(() => {
          this.playing = true;
        })
        .catch(() => {
          this.playing = false;
        });
      return;
    }

    if (this.preset === "none") return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === "suspended") {
      void ctx.resume();
    }

    this.playing = true;
    this.scheduleNext();
  }

  private scheduleNext() {
    if (!this.playing || !this.ctx || this.preset === "none") return;
    const notes = MELODIES[this.preset];
    const step = notes[this.noteIndex % notes.length];
    this.noteIndex += 1;

    this.playBellNote(step.melody, step.dur, 0.08);
    if (step.harmony) {
      this.playBellNote(step.harmony, step.dur * 1.2, 0.036);
    }
    if (step.bass) {
      this.playWarmPad(step.bass, step.dur * 2.2, 0.045);
    }

    this.timer = window.setTimeout(
      () => this.scheduleNext(),
      Math.round(step.dur * 1000)
    );
  }

  private playBellNote(freq: number, dur: number, peak: number) {
    if (!this.ctx || !this.masterGain || !this.delayNode) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const sparkle = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const sparkleGain = this.ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now);

    sparkle.type = "triangle";
    sparkle.frequency.setValueAtTime(freq * 2, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur * 1.65);

    sparkleGain.gain.setValueAtTime(0.0001, now);
    sparkleGain.gain.exponentialRampToValueAtTime(peak * 0.22, now + 0.015);
    sparkleGain.gain.exponentialRampToValueAtTime(0.0001, now + dur * 0.75);

    osc.connect(gain);
    sparkle.connect(sparkleGain);
    gain.connect(this.masterGain);
    gain.connect(this.delayNode);
    sparkleGain.connect(this.masterGain);

    osc.start(now);
    sparkle.start(now);
    osc.stop(now + dur * 1.7);
    sparkle.stop(now + dur * 0.8);
  }

  private playWarmPad(freq: number, dur: number, peak: number) {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(420, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.25);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + dur + 0.05);
  }

  stop() {
    this.playing = false;
    if (this.timer !== null) {
      window.clearTimeout(this.timer);
      this.timer = null;
    }
    if (this.htmlAudio) {
      this.htmlAudio.pause();
      this.htmlAudio.currentTime = 0;
      this.htmlAudio = null;
    }
  }

  toggle(): boolean {
    if (this.playing) {
      this.stop();
      return false;
    }
    this.start();
    return this.playing;
  }

  dispose() {
    this.stop();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
      this.masterGain = null;
      this.delayNode = null;
    }
  }
}
