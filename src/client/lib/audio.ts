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

type WeixinJSBridgeGlobal = {
  invoke?: (api: string, params: Record<string, unknown>, cb: () => void) => void;
};

export class BgmPlayer {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private delayNode: DelayNode | null = null;
  private timer: number | null = null;
  private htmlAudio: HTMLAudioElement | null = null;
  private htmlAudioUrl = "";
  private playing = false;
  private playSeq = 0;
  private noteIndex = 0;
  private preset: BgmPreset = "musicbox";
  private customUrl = "";
  private onStateChange: ((playing: boolean) => void) | null = null;
  private wxBridgeListener: (() => void) | null = null;

  setOnStateChange(cb: ((playing: boolean) => void) | null) {
    this.onStateChange = cb;
  }

  private emitState(next: boolean) {
    this.onStateChange?.(next);
  }

  private teardownHtmlAudio() {
    if (!this.htmlAudio) return;
    try {
      this.htmlAudio.pause();
      this.htmlAudio.removeAttribute("src");
      this.htmlAudio.load();
      this.htmlAudio.remove();
    } catch {
      // ignore
    }
    this.htmlAudio = null;
    this.htmlAudioUrl = "";
  }

  private ensureHtmlAudio(url: string): HTMLAudioElement {
    if (this.htmlAudio && this.htmlAudioUrl === url) {
      return this.htmlAudio;
    }
    this.teardownHtmlAudio();

    const audio = document.createElement("audio");
    audio.src = url;
    audio.loop = true;
    audio.preload = "auto";
    audio.volume = 0.72;
    audio.setAttribute("playsinline", "true");
    audio.setAttribute("webkit-playsinline", "true");
    audio.setAttribute("x5-playsinline", "true");
    audio.style.display = "none";

    // Attach to DOM for reliable iOS / WeChat WKWebView playback
    if (document.body) {
      document.body.appendChild(audio);
    }

    audio.addEventListener("pause", () => {
      // Sync if paused externally (e.g. phone call / WeChat background)
      if (this.playing && this.htmlAudio === audio && !audio.ended) {
        this.playing = false;
        this.emitState(false);
      }
    });

    audio.addEventListener("play", () => {
      if (this.htmlAudio === audio && !this.playing) {
        this.playing = true;
        this.emitState(true);
      }
    });

    this.htmlAudio = audio;
    this.htmlAudioUrl = url;
    try {
      audio.load();
    } catch {
      // ignore
    }
    return audio;
  }

  configure(preset: BgmPreset, customUrl?: string) {
    const nextUrl = (customUrl || "").trim();
    const changed = this.preset !== preset || this.customUrl !== nextUrl;
    const wasPlaying = this.playing;

    this.preset = preset;
    this.customUrl = nextUrl;

    // Preload custom audio element immediately so first tap in WeChat plays synchronously
    if (nextUrl && typeof document !== "undefined") {
      this.ensureHtmlAudio(nextUrl);
    } else if (!nextUrl) {
      this.teardownHtmlAudio();
    }

    if (changed && wasPlaying) {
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

  private tryWeChatPlay(audio: HTMLAudioElement, seq: number) {
    const runPlay = () => {
      if (seq !== this.playSeq || !this.playing) return;
      const p = audio.play();
      if (p) {
        p.then(() => {
          if (seq === this.playSeq) {
            this.playing = true;
            this.emitState(true);
          }
        }).catch(() => {
          if (seq === this.playSeq) {
            this.playing = false;
            this.emitState(false);
          }
        });
      }
    };

    const bridge = (
      window as unknown as { WeixinJSBridge?: WeixinJSBridgeGlobal }
    ).WeixinJSBridge;
    if (bridge?.invoke) {
      try {
        bridge.invoke("getNetworkType", {}, runPlay);
        return;
      } catch {
        // fall through
      }
    }

    if (this.wxBridgeListener) {
      document.removeEventListener("WeixinJSBridgeReady", this.wxBridgeListener);
    }
    this.wxBridgeListener = () => {
      if (this.wxBridgeListener) {
        document.removeEventListener(
          "WeixinJSBridgeReady",
          this.wxBridgeListener
        );
        this.wxBridgeListener = null;
      }
      runPlay();
    };
    document.addEventListener("WeixinJSBridgeReady", this.wxBridgeListener, {
      once: true,
    });
  }

  start() {
    if (this.playing) return;
    const seq = ++this.playSeq;

    if (this.customUrl) {
      const audio = this.ensureHtmlAudio(this.customUrl);
      if (
        audio.error ||
        audio.networkState === HTMLMediaElement.NETWORK_NO_SOURCE
      ) {
        try {
          audio.load();
        } catch {
          // ignore
        }
      }
      // Set playing synchronously so toggle() & UI stay immediately consistent
      this.playing = true;
      this.emitState(true);

      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === "function") {
        playPromise.catch((err: unknown) => {
          if (seq !== this.playSeq) return;
          const errName =
            err && typeof err === "object" && "name" in err
              ? String((err as { name?: unknown }).name)
              : "";
          // If format unsupported on iOS/WeChat (e.g. .ogg), gracefully fall back to built-in preset
          if (errName === "NotSupportedError" && this.preset !== "none") {
            this.playing = false;
            this.customUrl = "";
            this.teardownHtmlAudio();
            this.start();
            return;
          }
          // Inside WeChat, retry through WeixinJSBridgeReady if autoplay-blocked
          const isWeChat = /MicroMessenger/i.test(navigator.userAgent || "");
          if (isWeChat) {
            this.tryWeChatPlay(audio, seq);
          } else {
            this.playing = false;
            this.emitState(false);
          }
        });
      }
      return;
    }

    if (this.preset === "none") return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === "suspended") {
      void ctx.resume();
    }

    this.playing = true;
    this.emitState(true);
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
    this.playSeq += 1;
    this.playing = false;
    if (this.timer !== null) {
      window.clearTimeout(this.timer);
      this.timer = null;
    }
    if (this.htmlAudio) {
      // Keep the preloaded <audio> element intact so toggling back ON resumes reliably on iOS/WeChat!
      try {
        this.htmlAudio.pause();
      } catch {
        // ignore
      }
    }
    if (this.ctx && this.ctx.state === "running") {
      void this.ctx.suspend();
    }
    this.emitState(false);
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
    if (this.wxBridgeListener) {
      document.removeEventListener("WeixinJSBridgeReady", this.wxBridgeListener);
      this.wxBridgeListener = null;
    }
    this.teardownHtmlAudio();
    this.onStateChange = null;
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
      this.masterGain = null;
      this.delayNode = null;
    }
  }
}
