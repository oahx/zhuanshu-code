import type { BgmPreset } from "../../shared/types";

interface NoteStep {
  freq: number;
  dur: number;
}

// Built-in gentle Web Audio melodies (zero external dead links)
const MELODIES: Record<Exclude<BgmPreset, "none">, NoteStep[]> = {
  // Canon-inspired dreamy music box
  musicbox: [
    { freq: 659.25, dur: 0.65 }, // E5
    { freq: 587.33, dur: 0.65 }, // D5
    { freq: 523.25, dur: 0.65 }, // C5
    { freq: 493.88, dur: 0.65 }, // B4
    { freq: 440.0, dur: 0.65 }, // A4
    { freq: 392.0, dur: 0.65 }, // G4
    { freq: 440.0, dur: 0.65 }, // A4
    { freq: 493.88, dur: 0.75 }, // B4
    { freq: 523.25, dur: 0.5 }, // C5
    { freq: 659.25, dur: 0.5 }, // E5
    { freq: 783.99, dur: 0.65 }, // G5
    { freq: 659.25, dur: 0.65 }, // E5
    { freq: 587.33, dur: 0.65 }, // D5
    { freq: 523.25, dur: 0.9 }, // C5
  ],
  // Happy Birthday slow music-box arrangement
  birthday: [
    { freq: 392.0, dur: 0.36 }, // G4
    { freq: 392.0, dur: 0.24 }, // G4
    { freq: 440.0, dur: 0.58 }, // A4
    { freq: 392.0, dur: 0.58 }, // G4
    { freq: 523.25, dur: 0.58 }, // C5
    { freq: 493.88, dur: 1.05 }, // B4
    { freq: 392.0, dur: 0.36 }, // G4
    { freq: 392.0, dur: 0.24 }, // G4
    { freq: 440.0, dur: 0.58 }, // A4
    { freq: 392.0, dur: 0.58 }, // G4
    { freq: 587.33, dur: 0.58 }, // D5
    { freq: 523.25, dur: 1.05 }, // C5
    { freq: 392.0, dur: 0.36 }, // G4
    { freq: 392.0, dur: 0.24 }, // G4
    { freq: 783.99, dur: 0.58 }, // G5
    { freq: 659.25, dur: 0.58 }, // E5
    { freq: 523.25, dur: 0.58 }, // C5
    { freq: 493.88, dur: 0.58 }, // B4
    { freq: 440.0, dur: 0.9 }, // A4
  ],
  // Starlight ambient piano arpeggio
  starlight: [
    { freq: 523.25, dur: 0.55 },
    { freq: 659.25, dur: 0.55 },
    { freq: 783.99, dur: 0.55 },
    { freq: 987.77, dur: 0.75 },
    { freq: 880.0, dur: 0.55 },
    { freq: 783.99, dur: 0.55 },
    { freq: 659.25, dur: 0.75 },
    { freq: 587.33, dur: 0.55 },
    { freq: 659.25, dur: 0.55 },
    { freq: 783.99, dur: 0.9 },
  ],
};

export class BgmPlayer {
  private ctx: AudioContext | null = null;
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

  start() {
    if (this.playing) return;
    if (this.customUrl) {
      this.htmlAudio = new Audio(this.customUrl);
      this.htmlAudio.loop = true;
      this.htmlAudio.volume = 0.6;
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

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume();
    }

    this.playing = true;
    this.scheduleNext();
  }

  private scheduleNext() {
    if (!this.playing || !this.ctx || this.preset === "none") return;
    const notes = MELODIES[this.preset];
    const step = notes[this.noteIndex % notes.length];
    this.noteIndex += 1;

    this.playBellNote(step.freq, step.dur);
    this.timer = window.setTimeout(
      () => this.scheduleNext(),
      Math.round(step.dur * 1000)
    );
  }

  private playBellNote(freq: number, dur: number) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const overtone = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const overGain = this.ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now);

    overtone.type = "triangle";
    overtone.frequency.setValueAtTime(freq * 2, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.085, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur * 1.45);

    overGain.gain.setValueAtTime(0.0001, now);
    overGain.gain.exponentialRampToValueAtTime(0.018, now + 0.02);
    overGain.gain.exponentialRampToValueAtTime(0.0001, now + dur * 0.8);

    osc.connect(gain);
    overtone.connect(overGain);
    gain.connect(this.ctx.destination);
    overGain.connect(this.ctx.destination);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + dur * 1.5);
    overtone.stop(now + dur * 0.9);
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
    }
  }
}
