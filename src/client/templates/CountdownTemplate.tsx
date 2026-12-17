import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Sparkle, StarFour } from "@phosphor-icons/react";
import type { WorkConfig } from "../../shared/types";

interface Props {
  config: WorkConfig;
  preview?: boolean;
}

interface Lantern {
  id: number;
  text: string;
  leftPct: number;
  duration: number;
}

function calcCountdown(targetDateStr?: string) {
  const target = new Date(`${targetDateStr || "2027-01-01"}T00:00:00`);
  if (Number.isNaN(target.getTime())) {
    return { done: false, days: 0, hours: 0, minutes: 0, seconds: 0 };
  }
  const diff = target.getTime() - Date.now();
  if (diff <= 0) {
    return { done: true, days: 0, hours: 0, minutes: 0, seconds: 0 };
  }
  return {
    done: false,
    days: Math.floor(diff / 86_400_000),
    hours: Math.floor((diff % 86_400_000) / 3_600_000),
    minutes: Math.floor((diff % 3_600_000) / 60_000),
    seconds: Math.floor((diff % 60_000) / 1000),
  };
}

export function CountdownTemplate({ config, preview = false }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const wishes = useMemo(
    () =>
      (
        config.lanternWishes ||
        "愿新年胜旧年，欢愉且胜意\n平安喜乐，烦恼清零"
      )
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
    [config.lanternWishes]
  );

  const [cd, setCd] = useState(() => calcCountdown(config.targetDate));
  const [lanterns, setLanterns] = useState<Lantern[]>([]);
  const [wishIdx, setWishIdx] = useState(0);

  useEffect(() => {
    setCd(calcCountdown(config.targetDate));
    const id = window.setInterval(() => {
      setCd(calcCountdown(config.targetDate));
    }, 1000);
    return () => window.clearInterval(id);
  }, [config.targetDate]);

  // Milky Way + Shooting Stars + Ambient Floating Warm Lantern Lights
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = container.clientWidth || 390;
    let height = container.clientHeight || 720;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = container.clientWidth || 390;
      height = container.clientHeight || 720;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    const stars = Array.from({ length: preview ? 90 : 185 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: Math.random() * 1.6 + 0.35,
      p: Math.random() * Math.PI * 2,
      hue: Math.random() < 0.7 ? 215 : 350,
    }));

    const distantLanterns = Array.from({ length: preview ? 10 : 22 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vy: -(0.22 + Math.random() * 0.42),
      size: 3.5 + Math.random() * 5.5,
      phase: Math.random() * Math.PI * 2,
    }));

    const meteors: {
      x: number;
      y: number;
      vx: number;
      vy: number;
      life: number;
    }[] = [];

    let t = 0;
    let rafId = 0;
    const render = () => {
      rafId = window.requestAnimationFrame(render);
      t += 0.025;

      const sky = ctx.createLinearGradient(0, 0, 0, height);
      sky.addColorStop(0, "#050712");
      sky.addColorStop(0.55, "#0B0D1E");
      sky.addColorStop(1, "#180E1A");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, width, height);

      // Milky Way nebula glow
      const neb1 = ctx.createRadialGradient(
        width * 0.3,
        height * 0.22,
        10,
        width * 0.3,
        height * 0.22,
        Math.max(width, height) * 0.55
      );
      neb1.addColorStop(0, "rgba(244, 63, 94, 0.16)");
      neb1.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = neb1;
      ctx.fillRect(0, 0, width, height);

      const neb2 = ctx.createRadialGradient(
        width * 0.76,
        height * 0.34,
        10,
        width * 0.76,
        height * 0.34,
        Math.max(width, height) * 0.5
      );
      neb2.addColorStop(0, "rgba(56, 189, 248, 0.13)");
      neb2.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = neb2;
      ctx.fillRect(0, 0, width, height);

      for (const s of stars) {
        const a = 0.2 + 0.72 * (0.5 + 0.5 * Math.sin(t * 1.4 + s.p));
        ctx.fillStyle = `hsla(${s.hue}, 80%, 92%, ${a})`;
        ctx.beginPath();
        ctx.arc(s.x * width, s.y * height, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Background drifting warm golden sky lanterns
      ctx.globalCompositeOperation = "lighter";
      for (const dl of distantLanterns) {
        dl.y += dl.vy;
        dl.x += Math.sin(t + dl.phase) * 0.25;
        if (dl.y < -30) {
          dl.y = height + 20;
          dl.x = Math.random() * width;
        }
        const flicker = 0.8 + 0.2 * Math.sin(t * 4 + dl.phase);
        const halo = ctx.createRadialGradient(
          dl.x,
          dl.y,
          0.5,
          dl.x,
          dl.y,
          dl.size * 3.4
        );
        halo.addColorStop(0, `rgba(254, 243, 199, ${0.85 * flicker})`);
        halo.addColorStop(0.35, `rgba(251, 146, 60, ${0.42 * flicker})`);
        halo.addColorStop(1, "rgba(251, 146, 60, 0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(dl.x, dl.y, dl.size * 3.4, 0, Math.PI * 2);
        ctx.fill();
      }

      if (Math.random() < 0.03 && meteors.length < 4) {
        meteors.push({
          x: Math.random() * width * 0.85 + width * 0.12,
          y: Math.random() * height * 0.25,
          vx: -7.2,
          vy: 3.8,
          life: 1,
        });
      }

      for (let i = meteors.length - 1; i >= 0; i--) {
        const m = meteors[i];
        m.x += m.vx;
        m.y += m.vy;
        m.life -= 0.024;
        if (m.life <= 0) {
          meteors.splice(i, 1);
          continue;
        }
        const grad = ctx.createLinearGradient(
          m.x,
          m.y,
          m.x - m.vx * 11,
          m.y - m.vy * 11
        );
        grad.addColorStop(0, `rgba(255, 248, 250, ${m.life})`);
        grad.addColorStop(0.4, `rgba(253, 164, 175, ${m.life * 0.5})`);
        grad.addColorStop(1, "rgba(255, 248, 250, 0)");
        ctx.strokeStyle = grad;
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.moveTo(m.x, m.y);
        ctx.lineTo(m.x - m.vx * 11, m.y - m.vy * 11);
        ctx.stroke();
      }
      ctx.globalCompositeOperation = "source-over";
    };

    rafId = window.requestAnimationFrame(render);
    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [preview]);

  const releaseLantern = () => {
    const text = wishes[wishIdx % wishes.length] || "岁岁平安，心想事成";
    setWishIdx((i) => i + 1);
    const id = Date.now() + Math.random();
    const leftPct = 15 + Math.random() * 68;
    const duration = 8 + Math.random() * 2.5;
    setLanterns((prev) => [...prev.slice(-10), { id, text, leftPct, duration }]);
    window.setTimeout(() => {
      setLanterns((prev) => prev.filter((l) => l.id !== id));
    }, duration * 1000);
  };

  return (
    <div
      ref={containerRef}
      className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-[#050712] px-5 pb-20 pt-12 text-center select-none"
    >
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

      {/* Foreground interactive wish lanterns */}
      <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
        <AnimatePresence>
          {lanterns.map((l) => (
            <motion.div
              key={l.id}
              initial={{ bottom: "-70px", opacity: 0, scale: 0.72 }}
              animate={{
                bottom: "112%",
                opacity: [0, 1, 1, 0],
                scale: [0.85, 1, 0.92],
              }}
              transition={{ duration: l.duration, ease: "easeOut" }}
              style={{ left: `${l.leftPct}%` }}
              className="absolute -translate-x-1/2"
            >
              <div className="flex flex-col items-center">
                <div className="max-w-[152px] rounded-2xl border border-amber-200/60 bg-gradient-to-b from-amber-300/90 via-orange-400/85 to-rose-500/85 px-3.5 py-2.5 text-xs font-semibold text-zinc-950 shadow-[0_0_38px_rgba(251,191,36,0.7)]">
                  {l.text}
                </div>
                <div className="h-3 w-3 rounded-full bg-amber-100 shadow-[0_0_14px_#FDE68A]" />
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <div className="relative z-20 w-full max-w-md">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/30 px-3.5 py-1 text-xs text-rose-100 backdrop-blur-md">
          <StarFour size={13} weight="fill" className="text-amber-300" />
          <span>To {config.recipient || "最想见的人"}</span>
        </span>

        <h1
          className={`font-serif-editorial mt-3 font-bold tracking-wide text-white drop-shadow-[0_4px_24px_rgba(244,63,94,0.5)] ${
            preview ? "text-xl" : "text-2xl sm:text-4xl"
          }`}
        >
          {config.headline || "在漫天星河下，一起倒数奔赴新年"}
        </h1>

        <p className="mt-4 text-xs text-amber-200/85">
          {cd.done ? "此刻已至 · 万事顺遂！" : config.dateLabel || "距离目标时刻还有"}
        </p>

        <div className="mt-3 grid grid-cols-4 gap-2 sm:gap-3">
          {[
            { value: String(cd.days), label: "DAYS" },
            { value: String(cd.hours).padStart(2, "0"), label: "HRS" },
            { value: String(cd.minutes).padStart(2, "0"), label: "MIN" },
            { value: String(cd.seconds).padStart(2, "0"), label: "SEC" },
          ].map((box, i) => (
            <div
              key={box.label}
              className="glass-luxe rounded-2xl py-3.5"
            >
              <div
                className={`font-mono-code font-bold ${
                  preview ? "text-2xl" : "text-3xl sm:text-4xl"
                } ${i === 3 ? "text-amber-300 drop-shadow-[0_0_12px_rgba(251,191,36,0.6)]" : "text-white"}`}
              >
                {box.value}
              </div>
              <div className="mt-1 font-mono-code text-[10px] tracking-widest text-slate-400">
                {box.label}
              </div>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={releaseLantern}
          className="mt-7 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-rose-500 to-amber-500 px-6 py-3 text-sm font-semibold text-white shadow-[0_8px_32px_rgba(251,146,60,0.4)] transition hover:brightness-110 active:scale-[0.97]"
        >
          <Sparkle size={16} weight="fill" />
          <span>放飞一盏星空许愿灯</span>
        </button>

        {config.sender && (
          <p className="mt-5 text-xs text-slate-300/80">—— {config.sender}</p>
        )}
      </div>
    </div>
  );
}
