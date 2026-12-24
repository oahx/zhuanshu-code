import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Fire, PaperPlaneTilt, Sparkle, X } from "@phosphor-icons/react";
import type { WorkConfig } from "../../shared/types";

interface Props {
  config: WorkConfig;
  preview?: boolean;
  onRequestMusicStart?: () => void;
  replayToken?: number;
}

type FireworkKind = "willow" | "heart" | "peony" | "ring";

interface Rocket {
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetY: number;
  kind: FireworkKind;
  palette: string[];
  trail: [number, number][];
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  decay: number;
  color: string;
  size: number;
  gravity: number;
  drag: number;
  glitter: boolean;
  trail: [number, number][];
}

interface SkyLantern {
  id: number;
  x: number;
  y: number;
  vy: number;
  swayPhase: number;
  scale: number;
  wish: string;
  alpha: number;
}

interface BgStar {
  x: number;
  y: number;
  r: number;
  phase: number;
  speed: number;
}

let fwAudioCtx: AudioContext | null = null;
function getFwAudio(): AudioContext | null {
  try {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!Ctx) return null;
    if (!fwAudioCtx) fwAudioCtx = new Ctx();
    if (fwAudioCtx.state === "suspended") void fwAudioCtx.resume();
    return fwAudioCtx;
  } catch {
    return null;
  }
}

function playLaunchWhistle() {
  const ctx = getFwAudio();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(520 + Math.random() * 160, now);
  osc.frequency.exponentialRampToValueAtTime(1450 + Math.random() * 350, now + 0.32);
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(0.025, now + 0.06);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
  osc.connect(g);
  g.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.36);
}

function playFireworkBoom() {
  const ctx = getFwAudio();
  if (!ctx) return;
  const now = ctx.currentTime;
  // Muffled cinematic distant sky boom + warm crackle tail
  const len = Math.floor(ctx.sampleRate * 0.45);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    const env = Math.pow(1 - i / len, 2.4);
    data[i] = (Math.random() * 2 - 1) * env;
  }
  const src = ctx.createBufferSource();
  src.buffer = buf;

  const lp = ctx.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.setValueAtTime(420, now);
  lp.frequency.exponentialRampToValueAtTime(90, now + 0.42);

  const g = ctx.createGain();
  g.gain.setValueAtTime(0.001, now);
  g.gain.linearRampToValueAtTime(0.26, now + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.44);

  src.connect(lp);
  lp.connect(g);
  g.connect(ctx.destination);
  src.start(now);
}

function playLanternChime() {
  const ctx = getFwAudio();
  if (!ctx) return;
  const now = ctx.currentTime;
  [523.25, 659.25, 987.77].forEach((f, i) => {
    const t = now + i * 0.07;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.06, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.65);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.7);
  });
}

function computeRemaining(targetDateStr?: string) {
  const target = targetDateStr
    ? new Date(`${targetDateStr}T00:00:00`)
    : new Date("2027-01-01T00:00:00");
  const diff = target.getTime() - Date.now();
  if (!Number.isFinite(diff) || diff <= 0) {
    return { reached: true, days: 0, hours: 0, minutes: 0, seconds: 0 };
  }
  const totalSec = Math.floor(diff / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  return { reached: false, days, hours, minutes, seconds };
}

const FW_PALETTES = [
  ["#FFE599", "#F59E0B", "#FFFBEB"],
  ["#FDA4AF", "#F43F5E", "#FFF1F2"],
  ["#7DD3FC", "#38BDF8", "#E0F2FE"],
  ["#FDE68A", "#FB7185", "#C4B5FD"],
];

export function CountdownTemplate({
  config,
  preview = false,
  onRequestMusicStart,
  replayToken = 0,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [started, setStarted] = useState(preview);
  const [celebrating, setCelebrating] = useState(false);
  const [wishComposerOpen, setWishComposerOpen] = useState(false);
  const [customWish, setCustomWish] = useState("");
  const [remaining, setRemaining] = useState(() =>
    computeRemaining(config.targetDate)
  );
  const [lanternCount, setLanternCount] = useState(0);

  const startedRef = useRef(started);
  const celebratingRef = useRef(celebrating);
  const apiRef = useRef<{
    launchAt: (x: number, y: number, kind?: FireworkKind) => void;
    releaseLantern: (wish: string) => void;
    trigger2027Finale: () => void;
  } | null>(null);

  useEffect(() => {
    startedRef.current = started;
  }, [started]);

  useEffect(() => {
    celebratingRef.current = celebrating;
  }, [celebrating]);

  useEffect(() => {
    if (replayToken > 0 && !preview) {
      setStarted(false);
      setCelebrating(false);
      setWishComposerOpen(false);
    }
  }, [replayToken, preview]);

  const wishPool = useMemo(
    () =>
      (
        config.lanternWishes ||
        "愿新年胜旧年，欢愉且胜意\n平安喜乐，钱包鼓鼓，烦恼清零\n岁岁年年，万喜万般宜"
      )
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
    [config.lanternWishes]
  );

  useEffect(() => {
    const tick = () => setRemaining(computeRemaining(config.targetDate));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [config.targetDate]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let w = container.clientWidth || 390;
    let h = container.clientHeight || 760;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      w = container.clientWidth || 390;
      h = container.clientHeight || 760;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    const stars: BgStar[] = Array.from({ length: preview ? 75 : 150 }, () => ({
      x: Math.random(),
      y: Math.random() * 0.68,
      r: 0.7 + Math.random() * 1.7,
      phase: Math.random() * Math.PI * 2,
      speed: 0.02 + Math.random() * 0.03,
    }));

    const rockets: Rocket[] = [];
    const sparks: Spark[] = [];
    const lanterns: SkyLantern[] = Array.from({ length: preview ? 6 : 11 }, (_, i) => ({
      id: i,
      x: w * (0.12 + Math.random() * 0.76),
      y: h * (0.14 + Math.random() * 0.52),
      vy: 0.22 + Math.random() * 0.28,
      swayPhase: Math.random() * Math.PI * 2,
      scale: 0.55 + Math.random() * 0.5,
      wish: "",
      alpha: 0.75 + Math.random() * 0.25,
    }));

    const explodeFirework = (
      x: number,
      y: number,
      kind: FireworkKind,
      palette: string[]
    ) => {
      if (!preview && startedRef.current) playFireworkBoom();

      if (kind === "heart") {
        const count = preview ? 46 : 76;
        for (let i = 0; i < count; i++) {
          const t = (i / count) * Math.PI * 2;
          const hx = 16 * Math.pow(Math.sin(t), 3) * 0.26;
          const hy =
            -(
              13 * Math.cos(t) -
              5 * Math.cos(2 * t) -
              2 * Math.cos(3 * t) -
              Math.cos(4 * t)
            ) * 0.26;
          sparks.push({
            x,
            y,
            vx: hx * (0.88 + Math.random() * 0.24),
            vy: hy * (0.88 + Math.random() * 0.24),
            alpha: 1,
            decay: 0.011 + Math.random() * 0.005,
            color: palette[i % palette.length],
            size: 2.3,
            gravity: 0.024,
            drag: 0.968,
            glitter: true,
            trail: [],
          });
        }
        return;
      }

      if (kind === "willow") {
        const count = preview ? 54 : 96;
        for (let i = 0; i < count; i++) {
          const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.1;
          const speed = 1.6 + Math.random() * 4.8;
          sparks.push({
            x,
            y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 0.8,
            alpha: 1,
            decay: 0.0075 + Math.random() * 0.005,
            color: i % 4 === 0 ? "#FFFBEB" : "#F6C86E",
            size: 2.0,
            gravity: 0.068,
            drag: 0.975,
            glitter: true,
            trail: [],
          });
        }
        return;
      }

      // Double-ring Peony or Crisp Ring
      const count = preview ? 48 : 88;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.08;
        const outer = kind === "ring" || i % 2 === 0;
        const speed = outer ? 3.8 + Math.random() * 2.2 : 1.7 + Math.random() * 1.4;
        sparks.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          alpha: 1,
          decay: 0.012 + Math.random() * 0.008,
          color: palette[outer ? i % palette.length : (i + 1) % palette.length],
          size: outer ? 2.4 : 1.8,
          gravity: 0.042,
          drag: 0.962,
          glitter: Math.random() < 0.45,
          trail: [],
        });
      }
    };

    const kinds: FireworkKind[] = ["willow", "peony", "heart", "ring"];
    const launchAt = (tx: number, ty: number, forcedKind?: FireworkKind) => {
      const clampedY = Math.min(h * 0.62, Math.max(h * 0.1, ty));
      const startX = tx + (Math.random() - 0.5) * 70;
      const startY = h * 0.72;
      const steps = 20;
      if (!preview && startedRef.current) playLaunchWhistle();
      rockets.push({
        x: startX,
        y: startY,
        vx: (tx - startX) / steps,
        vy: (clampedY - startY) / steps,
        targetY: clampedY,
        kind: forcedKind || kinds[Math.floor(Math.random() * kinds.length)],
        palette: FW_PALETTES[Math.floor(Math.random() * FW_PALETTES.length)],
        trail: [],
      });
    };

    const releaseLantern = (wish: string) => {
      if (!preview) playLanternChime();
      lanterns.push({
        id: Date.now() + Math.random(),
        x: w * (0.28 + Math.random() * 0.44),
        y: h * 0.74,
        vy: 0.52 + Math.random() * 0.22,
        swayPhase: Math.random() * Math.PI * 2,
        scale: 1.05,
        wish,
        alpha: 1,
      });
      if (lanterns.length > 26) lanterns.shift();
      setLanternCount((n) => n + 1);
    };

    const trigger2027Finale = () => {
      setCelebrating(true);
      const bursts = [
        [0.24, 0.26, "willow"],
        [0.76, 0.24, "willow"],
        [0.5, 0.22, "heart"],
        [0.34, 0.34, "peony"],
        [0.68, 0.32, "ring"],
        [0.5, 0.28, "willow"],
      ] as const;
      bursts.forEach(([rx, ry, k], idx) => {
        window.setTimeout(() => {
          launchAt(w * rx, h * ry, k);
        }, idx * 240);
      });
    };

    apiRef.current = { launchAt, releaseLantern, trigger2027Finale };

    // Swipe / tap anywhere on the night sky to launch custom fireworks!
    let swipeCool = 0;
    const onPointerDown = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      if (y < h * 0.72) {
        if (!startedRef.current) {
          setStarted(true);
          onRequestMusicStart?.();
        }
        launchAt(x, y);
      }
    };
    const onPointerMove = (e: PointerEvent) => {
      if (e.buttons !== 1) return;
      const now = Date.now();
      if (now - swipeCool < 190) return;
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      if (y < h * 0.66) {
        swipeCool = now;
        launchAt(x, y);
      }
    };
    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);

    let tick = 0;
    let rafId = 0;

    const drawLantern = (
      lx: number,
      ly: number,
      sc: number,
      alpha: number,
      wish: string,
      isReflection = false
    ) => {
      ctx.save();
      ctx.translate(lx, ly);
      if (isReflection) {
        ctx.scale(sc * 1.15, -sc * 0.42);
        ctx.globalAlpha = alpha * 0.24;
      } else {
        ctx.scale(sc, sc);
        ctx.globalAlpha = alpha;
      }

      // Warm lantern aura
      const aura = ctx.createRadialGradient(0, 0, 2, 0, 0, 34);
      aura.addColorStop(0, "rgba(255, 226, 140, 0.65)");
      aura.addColorStop(0.5, "rgba(245, 158, 11, 0.22)");
      aura.addColorStop(1, "rgba(245, 158, 11, 0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, 34, 0, Math.PI * 2);
      ctx.fill();

      // Trapezoid glowing paper lantern body
      const bodyGrad = ctx.createLinearGradient(0, -16, 0, 14);
      bodyGrad.addColorStop(0, "#B45309");
      bodyGrad.addColorStop(0.45, "#F59E0B");
      bodyGrad.addColorStop(1, "#FEF08A");
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.moveTo(-10, -15);
      ctx.quadraticCurveTo(0, -19, 10, -15);
      ctx.lineTo(13, 6);
      ctx.quadraticCurveTo(0, 14, -13, 6);
      ctx.closePath();
      ctx.fill();

      // Inner bright candle core
      ctx.fillStyle = "#FFFBEB";
      ctx.beginPath();
      ctx.ellipse(0, 6, 4.5, 3, 0, 0, Math.PI * 2);
      ctx.fill();

      // Floating wish tag under user-released lanterns
      if (!isReflection && wish) {
        ctx.font = '500 11px "Noto Serif SC", "PingFang SC", serif';
        ctx.textAlign = "center";
        ctx.fillStyle = "rgba(255, 245, 220, 0.92)";
        ctx.shadowColor = "rgba(0,0,0,0.9)";
        ctx.shadowBlur = 6;
        ctx.fillText(wish.slice(0, 14), 0, 27);
      }
      ctx.restore();
    };

    const render = () => {
      rafId = window.requestAnimationFrame(render);
      tick += 1;

      const horizonY = h * 0.72;

      // 1. Deep Midnight Sky Gradient
      const sky = ctx.createLinearGradient(0, 0, 0, horizonY);
      sky.addColorStop(0, "#02050d");
      sky.addColorStop(0.55, "#060e20");
      sky.addColorStop(1, "#121a30");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, horizonY);

      // 2. Dark Reflective Lake Surface
      const lake = ctx.createLinearGradient(0, horizonY, 0, h);
      lake.addColorStop(0, "#0b1326");
      lake.addColorStop(0.45, "#050914");
      lake.addColorStop(1, "#02040a");
      ctx.fillStyle = lake;
      ctx.fillRect(0, horizonY, w, h - horizonY);

      // Distant mountain ridge silhouette along the lake horizon
      ctx.fillStyle = "#040813";
      ctx.beginPath();
      ctx.moveTo(0, horizonY);
      for (let x = 0; x <= w; x += 28) {
        const ridge =
          Math.sin(x * 0.008) * 14 +
          Math.cos(x * 0.019 + 1.2) * 8 +
          Math.sin(x * 0.003) * 10;
        ctx.lineTo(x, horizonY - 10 - Math.abs(ridge));
      }
      ctx.lineTo(w, horizonY);
      ctx.closePath();
      ctx.fill();

      // 3. Twinkling Stars + Soft Lake Reflections
      for (const s of stars) {
        const a = 0.25 + 0.7 * (0.5 + 0.5 * Math.sin(tick * s.speed + s.phase));
        const sx = s.x * w;
        const sy = s.y * h;
        ctx.fillStyle = `rgba(235, 244, 255, ${a})`;
        ctx.beginPath();
        ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. Periodic Ambient Fireworks
      const interval = celebratingRef.current ? 22 : preview ? 58 : 48;
      if (startedRef.current && tick % interval === 0) {
        launchAt(
          w * (0.16 + Math.random() * 0.68),
          h * (0.14 + Math.random() * 0.32)
        );
      }

      // 5. Rising 3D-feel Sky Lanterns + Water Reflections
      for (let i = lanterns.length - 1; i >= 0; i--) {
        const l = lanterns[i];
        l.y -= l.vy;
        l.x += Math.sin(tick * 0.018 + l.swayPhase) * 0.28;
        if (l.y < -40) {
          if (l.wish) {
            lanterns.splice(i, 1);
            continue;
          } else {
            l.y = horizonY + 12;
            l.x = w * (0.12 + Math.random() * 0.76);
          }
        }
        drawLantern(l.x, l.y, l.scale, l.alpha, l.wish, false);
        // Mirror lantern glow onto the shimmering lake
        const refY = horizonY + (horizonY - l.y) * 0.36;
        if (refY > horizonY && refY < h) {
          drawLantern(
            l.x + Math.sin(tick * 0.08 + i) * 3,
            refY,
            l.scale,
            l.alpha,
            "",
            true
          );
        }
      }

      // 6. Rockets & Fireworks (with real-time lake shimmer reflections!)
      ctx.globalCompositeOperation = "lighter";

      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.trail.push([r.x, r.y]);
        if (r.trail.length > 7) r.trail.shift();
        r.x += r.vx;
        r.y += r.vy;

        if (r.trail.length > 1) {
          ctx.strokeStyle = "#FFF7E6";
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(r.trail[0][0], r.trail[0][1]);
          for (let k = 1; k < r.trail.length; k++) {
            ctx.lineTo(r.trail[k][0], r.trail[k][1]);
          }
          ctx.stroke();
        }
        if (r.y <= r.targetY) {
          explodeFirework(r.x, r.y, r.kind, r.palette);
          rockets.splice(i, 1);
        }
      }

      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i];
        sp.trail.push([sp.x, sp.y]);
        if (sp.trail.length > 6) sp.trail.shift();
        sp.vx *= sp.drag;
        sp.vy = sp.vy * sp.drag + sp.gravity;
        sp.x += sp.vx;
        sp.y += sp.vy;
        sp.alpha -= sp.decay;

        if (sp.alpha <= 0.02) {
          sparks.splice(i, 1);
          continue;
        }
        const twinkle = sp.glitter ? 0.65 + 0.35 * Math.sin(tick * 0.5 + i) : 1;
        ctx.globalAlpha = sp.alpha * twinkle;

        if (sp.trail.length > 1) {
          ctx.strokeStyle = sp.color;
          ctx.lineWidth = sp.size;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(sp.trail[0][0], sp.trail[0][1]);
          for (let k = 1; k < sp.trail.length; k++) {
            ctx.lineTo(sp.trail[k][0], sp.trail[k][1]);
          }
          ctx.stroke();
        }

        // Real-time rippled firework reflection on the lake surface
        if (sp.y < horizonY && i % 2 === 0) {
          const refY = horizonY + (horizonY - sp.y) * 0.38;
          if (refY < h) {
            const rippleX = Math.sin(tick * 0.1 + refY * 0.12) * 5;
            ctx.globalAlpha = sp.alpha * 0.24 * twinkle;
            ctx.fillStyle = sp.color;
            ctx.fillRect(sp.x + rippleX - 3, refY, 6, 1.8);
          }
        }
      }

      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";

      // Subtle horizon mist line
      const mist = ctx.createLinearGradient(0, horizonY - 6, 0, horizonY + 14);
      mist.addColorStop(0, "rgba(186, 230, 253, 0)");
      mist.addColorStop(0.5, "rgba(232, 201, 135, 0.14)");
      mist.addColorStop(1, "rgba(186, 230, 253, 0)");
      ctx.fillStyle = mist;
      ctx.fillRect(0, horizonY - 6, w, 20);
    };

    rafId = window.requestAnimationFrame(render);
    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      apiRef.current = null;
    };
  }, [preview, onRequestMusicStart]);

  const handleStart = () => {
    setStarted(true);
    onRequestMusicStart?.();
    apiRef.current?.trigger2027Finale();
  };

  const handleSendLantern = (e: React.FormEvent) => {
    e.preventDefault();
    const text =
      customWish.trim() ||
      wishPool[lanternCount % wishPool.length] ||
      "2027 平安喜乐";
    apiRef.current?.releaseLantern(text);
    setCustomWish("");
    setWishComposerOpen(false);
  };

  return (
    <div
      ref={containerRef}
      className="relative h-full w-full overflow-hidden bg-[#02050d] select-none"
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 z-0 h-full w-full cursor-crosshair"
      />

      {/* Countdown Glass Clock & 2027 Finale Banner */}
      <AnimatePresence>
        {(started || preview) && (
          <motion.div
            initial={preview ? false : { opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            className={`pointer-events-none absolute inset-x-4 z-20 text-center ${
              preview ? "top-7" : "top-16 sm:top-12"
            }`}
          >
            <p className="font-script-luxe text-3xl text-[#f3d99d] drop-shadow-[0_2px_18px_rgba(232,201,135,0.6)] sm:text-5xl">
              {celebrating || remaining.reached ? "Happy New Year 2027" : "Lake of Wishes"}
            </p>
            <p className="mt-1 text-xs tracking-[0.2em] text-sky-100/80">
              {config.dateLabel || "距离 2027 跨年零点还有"}
            </p>

            {!preview && (
              <div className="mx-auto mt-3 inline-grid grid-cols-4 gap-2 rounded-2xl border border-[#e8c987]/25 bg-[#060b18]/72 px-4 py-2.5 backdrop-blur-md sm:gap-4 sm:px-6">
                {[
                  { v: remaining.days, u: "天" },
                  { v: remaining.hours, u: "时" },
                  { v: remaining.minutes, u: "分" },
                  { v: remaining.seconds, u: "秒" },
                ].map((b) => (
                  <div key={b.u} className="min-w-[44px]">
                    <div className="font-mono-code text-xl font-bold text-[#FFF7E6] sm:text-3xl">
                      {String(b.v).padStart(2, "0")}
                    </div>
                    <div className="text-[10px] text-[#e8c987]/80">{b.u}</div>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom Headline */}
      <AnimatePresence>
        {(started || preview) && (
          <motion.div
            initial={preview ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className={`pointer-events-none absolute inset-x-6 z-20 text-center ${
              preview ? "bottom-5" : "bottom-5 sm:bottom-8"
            }`}
          >
            <h1
              className={`font-serif-editorial font-semibold tracking-[0.1em] text-[#FFF8EA] drop-shadow-[0_2px_16px_rgba(0,0,0,0.9)] ${
                preview ? "text-sm" : "text-base sm:text-2xl"
              }`}
            >
              {config.headline || "在漫天星河下，一起倒数奔赴新年"}
            </h1>
            {!preview && config.recipient && (
              <p className="mt-1 text-xs tracking-[0.18em] text-[#e8d5ad]/80">
                TO {config.recipient}
                {config.sender ? ` · FROM ${config.sender}` : ""}
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Initial Start Pill */}
      <AnimatePresence>
        {!started && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92 }}
            className="absolute inset-x-0 bottom-14 z-30 flex justify-center px-6"
          >
            <button
              type="button"
              onClick={handleStart}
              className="inline-flex items-center gap-2.5 rounded-full border border-[#e8c987]/65 bg-[#090f1e]/90 px-7 py-3 text-sm font-medium tracking-[0.1em] text-[#FFF4DA] shadow-[0_8px_36px_rgba(0,0,0,0.65),0_0_24px_rgba(245,158,11,0.28)] backdrop-blur-md transition hover:border-[#f8dfa4] active:scale-[0.97]"
            >
              <Sparkle size={16} weight="fill" className="text-[#f3d99d]" />
              <span>{config.coverPrompt || "点亮 2027 湖畔跨年烟花"}</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Interactive Action Pills (Mobile centered above title; Desktop top-left) */}
      <AnimatePresence>
        {started && !preview && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="absolute inset-x-4 bottom-[86px] z-30 flex items-center justify-center gap-2.5 sm:inset-x-auto sm:bottom-auto sm:left-4 sm:top-4 sm:justify-start"
          >
            <button
              type="button"
              onClick={() => setWishComposerOpen(true)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-amber-300/55 bg-[#1b1106]/88 px-4 py-2 text-xs font-medium text-amber-100 shadow-lg backdrop-blur-md transition hover:border-amber-200 active:scale-95"
            >
              <Fire size={15} weight="fill" className="text-amber-400" />
              <span>放飞许愿灯</span>
            </button>

            <button
              type="button"
              onClick={() => apiRef.current?.trigger2027Finale()}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#e8c987]/50 bg-[#0b101d]/88 px-4 py-2 text-xs font-medium text-[#FFF4DA] shadow-lg backdrop-blur-md transition hover:border-[#f5dca2] active:scale-95"
            >
              <Sparkle size={15} weight="fill" className="text-[#f3d99d]" />
              <span>提前跨年礼花</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Write-a-Wish Sky Lantern Composer Modal */}
      <AnimatePresence>
        {wishComposerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setWishComposerOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/72 p-4 backdrop-blur-md"
          >
            <motion.form
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.96 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleSendLantern}
              className="relative w-full max-w-sm rounded-2xl border border-[#e8c987]/35 bg-[#090e1a]/95 p-6 text-[#FFF7E8] shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setWishComposerOpen(false)}
                className="absolute right-3.5 top-3.5 flex h-8 w-8 items-center justify-center rounded-full bg-white/8 text-slate-300 hover:text-white"
              >
                <X size={15} />
              </button>
              <h3 className="font-serif-editorial text-base font-semibold text-[#FFF4DA]">
                在孔明灯上写下你的 2027 心愿
              </h3>
              <p className="mt-1 text-xs text-slate-400">
                放飞后它会带着你的字迹摇曳升向星河，并倒映在湖面上
              </p>
              <input
                type="text"
                maxLength={18}
                value={customWish}
                onChange={(e) => setCustomWish(e.target.value)}
                placeholder={wishPool[lanternCount % wishPool.length] || "愿2027平安喜乐"}
                autoFocus
                className="mt-4 w-full rounded-xl border border-[#e8c987]/35 bg-[#05070D] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#e8c987] focus:outline-none"
              />
              <button
                type="submit"
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#d8b062] via-[#e8c987] to-[#cfa352] py-2.5 text-xs font-semibold text-[#130f07] transition hover:brightness-110"
              >
                <PaperPlaneTilt size={15} weight="fill" />
                <span>点亮并放飞孔明灯</span>
              </button>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
