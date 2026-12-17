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

  // Starfield + shooting stars Canvas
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

    const stars = Array.from({ length: preview ? 65 : 130 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: Math.random() * 1.5 + 0.4,
      p: Math.random() * Math.PI * 2,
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
      t += 0.03;

      ctx.fillStyle = "#080A12";
      ctx.fillRect(0, 0, width, height);

      const nebula = ctx.createRadialGradient(
        width * 0.5,
        height * 0.25,
        10,
        width * 0.5,
        height * 0.35,
        Math.max(width, height) * 0.65
      );
      nebula.addColorStop(0, "rgba(244, 63, 94, 0.16)");
      nebula.addColorStop(0.55, "rgba(56, 189, 248, 0.08)");
      nebula.addColorStop(1, "rgba(8, 10, 18, 0)");
      ctx.fillStyle = nebula;
      ctx.fillRect(0, 0, width, height);

      for (const s of stars) {
        const alpha = 0.25 + 0.65 * (0.5 + 0.5 * Math.sin(t + s.p));
        ctx.fillStyle = `rgba(248, 250, 252, ${alpha})`;
        ctx.beginPath();
        ctx.arc(s.x * width, s.y * height, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (Math.random() < 0.024 && meteors.length < 3) {
        meteors.push({
          x: Math.random() * width * 0.8 + width * 0.15,
          y: Math.random() * height * 0.25,
          vx: -6.5,
          vy: 3.4,
          life: 1,
        });
      }

      for (let i = meteors.length - 1; i >= 0; i--) {
        const m = meteors[i];
        m.x += m.vx;
        m.y += m.vy;
        m.life -= 0.025;
        if (m.life <= 0) {
          meteors.splice(i, 1);
          continue;
        }
        const grad = ctx.createLinearGradient(
          m.x,
          m.y,
          m.x - m.vx * 8,
          m.y - m.vy * 8
        );
        grad.addColorStop(0, `rgba(255, 241, 242, ${m.life})`);
        grad.addColorStop(1, "rgba(255, 241, 242, 0)");
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(m.x, m.y);
        ctx.lineTo(m.x - m.vx * 8, m.y - m.vy * 8);
        ctx.stroke();
      }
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
    const leftPct = 14 + Math.random() * 68;
    const duration = 7.5 + Math.random() * 2.5;
    setLanterns((prev) => [...prev.slice(-10), { id, text, leftPct, duration }]);
    window.setTimeout(() => {
      setLanterns((prev) => prev.filter((l) => l.id !== id));
    }, duration * 1000);
  };

  return (
    <div
      ref={containerRef}
      className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-[#080A12] px-5 pb-20 pt-12 text-center select-none"
    >
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

      {/* Rising Sky Lanterns */}
      <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
        <AnimatePresence>
          {lanterns.map((l) => (
            <motion.div
              key={l.id}
              initial={{ bottom: "-60px", opacity: 0, scale: 0.7 }}
              animate={{ bottom: "110%", opacity: [0, 1, 1, 0], scale: 1 }}
              transition={{ duration: l.duration, ease: "easeOut" }}
              style={{ left: `${l.leftPct}%` }}
              className="absolute -translate-x-1/2"
            >
              <div className="flex flex-col items-center">
                <div className="max-w-[140px] rounded-2xl border border-amber-300/45 bg-gradient-to-b from-amber-400/85 to-rose-500/80 px-3 py-2 text-[11px] font-semibold text-zinc-950 shadow-[0_0_28px_rgba(251,191,36,0.55)]">
                  {l.text}
                </div>
                <div className="h-2.5 w-2.5 rounded-full bg-amber-200 blur-[2px]" />
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Main Countdown Card */}
      <div className="relative z-20 w-full max-w-md">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/6 px-3.5 py-1 text-xs text-rose-200 backdrop-blur-md">
          <StarFour size={13} weight="fill" />
          <span>To {config.recipient || "最想见的人"}</span>
        </span>

        <h1
          className={`mt-3 font-bold tracking-tight text-white ${
            preview ? "text-xl" : "text-2xl sm:text-3xl"
          }`}
        >
          {config.headline || "在漫天星河下，一起倒数奔赴新年"}
        </h1>

        <p className="mt-4 text-xs text-slate-300">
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
              className="rounded-2xl border border-white/12 bg-[#12141B]/80 py-3.5 backdrop-blur-md"
            >
              <div
                className={`font-mono-code font-bold ${
                  preview ? "text-2xl" : "text-3xl sm:text-4xl"
                } ${i === 3 ? "text-rose-400" : "text-white"}`}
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
          className="mt-7 inline-flex items-center gap-2 rounded-full bg-rose-500 px-6 py-3 text-sm font-semibold text-white shadow-xl shadow-rose-500/35 transition hover:bg-rose-400 active:scale-[0.97]"
        >
          <Sparkle size={16} weight="fill" />
          <span>放飞一盏星空许愿灯</span>
        </button>

        {config.sender && (
          <p className="mt-5 text-xs text-slate-400">—— {config.sender}</p>
        )}
      </div>
    </div>
  );
}
