import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Cake, Flame, Sparkle, Wind } from "@phosphor-icons/react";
import type { WorkConfig } from "../../shared/types";

interface Props {
  config: WorkConfig;
  preview?: boolean;
}

interface CakeParticle {
  x: number;
  y: number;
  z: number;
  hue: number;
  light: number;
  size: number;
  kind: "body" | "icing" | "candle" | "flame";
  phase: number;
}

export function Cake3DTemplate({ config, preview = false }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dragRef = useRef({ active: false, lastX: 0, rotY: 0, velY: 0.008 });
  const blownRef = useRef(false);

  const [blown, setBlown] = useState(false);

  useEffect(() => {
    blownRef.current = blown;
  }, [blown]);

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

    const pts: CakeParticle[] = [];
    const density = preview ? 0.55 : 1;

    // Bottom tier (y: 4 to 11, radius ~14)
    const addCylinder = (
      count: number,
      radius: number,
      yTop: number,
      yBottom: number,
      hue: number,
      light: number
    ) => {
      for (let i = 0; i < Math.round(count * density); i++) {
        const angle = Math.random() * Math.PI * 2;
        const onTop = Math.random() < 0.34;
        const r = onTop ? Math.sqrt(Math.random()) * radius : radius;
        const y = onTop ? yTop : yTop + Math.random() * (yBottom - yTop);
        pts.push({
          x: Math.cos(angle) * r,
          y,
          z: Math.sin(angle) * r,
          hue: hue + (Math.random() - 0.5) * 14,
          light,
          size: Math.random() * 1.6 + 1.2,
          kind: onTop ? "icing" : "body",
          phase: Math.random() * Math.PI * 2,
        });
      }
    };

    // Tier 1 (bottom warm champagne-rose)
    addCylinder(420, 14.5, 2.5, 10.5, 348, 72);
    // Scalloped cream rim on tier 1
    for (let i = 0; i < Math.round(90 * density); i++) {
      const angle = (i / Math.round(90 * density)) * Math.PI * 2;
      const wave = Math.sin(angle * 12) * 0.7;
      pts.push({
        x: Math.cos(angle) * 14.8,
        y: 2.8 + wave,
        z: Math.sin(angle) * 14.8,
        hue: 38,
        light: 88,
        size: 2.1,
        kind: "icing",
        phase: angle,
      });
    }

    // Tier 2 (top tier)
    addCylinder(290, 9.2, -4.5, 2.4, 355, 78);
    // Crown icing pearls
    for (let i = 0; i < Math.round(64 * density); i++) {
      const angle = (i / Math.round(64 * density)) * Math.PI * 2;
      pts.push({
        x: Math.cos(angle) * 9.3,
        y: -4.4 + Math.sin(angle * 8) * 0.45,
        z: Math.sin(angle) * 9.3,
        hue: 40,
        light: 90,
        size: 1.9,
        kind: "icing",
        phase: angle,
      });
    }

    // 3 Candles + flickering flame clusters
    const candleOffsets = [
      { x: 0, z: 0 },
      { x: -3.6, z: 1.8 },
      { x: 3.6, z: -1.6 },
    ];
    for (const c of candleOffsets) {
      for (let i = 0; i < Math.round(28 * density); i++) {
        const t = i / Math.round(28 * density);
        pts.push({
          x: c.x + (Math.random() - 0.5) * 0.65,
          y: -4.6 - t * 5.2,
          z: c.z + (Math.random() - 0.5) * 0.65,
          hue: 345,
          light: 82,
          size: 1.7,
          kind: "candle",
          phase: t * 6,
        });
      }
      for (let i = 0; i < Math.round(24 * density); i++) {
        const hRatio = Math.random();
        const spread = (1 - hRatio) * 0.95;
        pts.push({
          x: c.x + (Math.random() - 0.5) * spread,
          y: -10.2 - hRatio * 2.8,
          z: c.z + (Math.random() - 0.5) * spread,
          hue: 32 + hRatio * 24,
          light: 74 + hRatio * 22,
          size: 2.3 - hRatio * 0.8,
          kind: "flame",
          phase: Math.random() * Math.PI * 2,
        });
      }
    }

    // Celebratory floating sparks after blowing candles
    const sparks = Array.from({ length: preview ? 30 : 65 }, () => ({
      x: Math.random(),
      y: Math.random(),
      vy: -(0.0012 + Math.random() * 0.0022),
      r: Math.random() * 2 + 0.8,
      hue: 340 + Math.random() * 55,
    }));

    let time = 0;
    let rafId = 0;

    const render = () => {
      rafId = window.requestAnimationFrame(render);
      time += 0.028;

      if (!dragRef.current.active) {
        dragRef.current.rotY += dragRef.current.velY;
        dragRef.current.velY += (0.008 - dragRef.current.velY) * 0.03;
      }

      ctx.fillStyle = "#0B0C10";
      ctx.fillRect(0, 0, width, height);

      const cx = width * 0.5;
      const cy = height * 0.5;
      const scale = Math.min(width, height) * 0.022;

      const glow = ctx.createRadialGradient(
        cx,
        cy - scale * 4,
        10,
        cx,
        cy,
        Math.min(width, height) * 0.48
      );
      glow.addColorStop(
        0,
        blownRef.current
          ? "rgba(244, 63, 94, 0.25)"
          : "rgba(251, 191, 36, 0.24)"
      );
      glow.addColorStop(1, "rgba(11, 12, 16, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);

      // Ambient / wish sparks
      for (const s of sparks) {
        s.y += blownRef.current ? s.vy * 2.6 : s.vy * 0.6;
        if (s.y < -0.05) {
          s.y = 1.05;
          s.x = Math.random();
        }
        ctx.fillStyle = `hsla(${s.hue}, 92%, 76%, ${blownRef.current ? 0.72 : 0.28})`;
        ctx.beginPath();
        ctx.arc(s.x * width, s.y * height, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      const cosY = Math.cos(dragRef.current.rotY);
      const sinY = Math.sin(dragRef.current.rotY);
      const tilt = 0.26;
      const cosX = Math.cos(tilt);
      const sinX = Math.sin(tilt);

      const projected = pts.map((p) => {
        let px = p.x;
        let py = p.y;
        let pz = p.z;
        let alpha = 0.86;
        let hue = p.hue;

        if (p.kind === "flame") {
          if (blownRef.current) {
            // Soft rising smoke wisps
            py -= ((time * 2.5 + p.phase) % 6) * 0.9;
            px += Math.sin(time * 2 + p.phase) * 0.9;
            hue = 210;
            alpha = 0.25;
          } else {
            px += Math.sin(time * 5 + p.phase) * 0.28;
            py += Math.cos(time * 6 + p.phase) * 0.22;
            alpha = 0.95;
          }
        }

        const rx = px * cosY - pz * sinY;
        const rz1 = px * sinY + pz * cosY;
        const ry = py * cosX - rz1 * sinX;
        const rz = py * sinX + rz1 * cosX;

        const perspective = 42 / (42 - rz);
        return {
          sx: cx + rx * scale * perspective,
          sy: cy + ry * scale * perspective,
          z: rz,
          size: p.size * perspective,
          alpha: Math.min(1, Math.max(0.18, alpha * (0.65 + (rz + 14) / 36))),
          hue,
          light: p.light,
        };
      });

      projected.sort((a, b) => a.z - b.z);
      ctx.globalCompositeOperation = "lighter";
      for (const p of projected) {
        ctx.fillStyle = `hsla(${p.hue}, 95%, ${p.light}%, ${p.alpha})`;
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalCompositeOperation = "source-over";
    };

    rafId = window.requestAnimationFrame(render);
    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [preview]);

  return (
    <div
      ref={containerRef}
      onPointerDown={(e) => {
        dragRef.current.active = true;
        dragRef.current.lastX = e.clientX;
      }}
      onPointerMove={(e) => {
        if (!dragRef.current.active) return;
        const dx = e.clientX - dragRef.current.lastX;
        dragRef.current.lastX = e.clientX;
        dragRef.current.rotY += dx * 0.011;
        dragRef.current.velY = dx * 0.004;
      }}
      onPointerUp={() => {
        dragRef.current.active = false;
      }}
      onPointerCancel={() => {
        dragRef.current.active = false;
      }}
      className="relative h-full w-full touch-none overflow-hidden bg-[#0B0C10] select-none"
    >
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

      {/* Top Birthday Header */}
      <div className="pointer-events-none absolute inset-x-0 top-10 z-10 px-6 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/30 bg-amber-400/15 px-3 py-1 font-mono-code text-[10px] tracking-[0.16em] text-amber-200 uppercase">
          <Cake size={13} weight="fill" />
          <span>{config.ageText || "HAPPY BIRTHDAY"}</span>
        </span>
        <h1
          className={`mt-2.5 font-bold tracking-tight text-white ${
            preview ? "text-xl" : "text-2xl sm:text-3xl"
          }`}
        >
          {config.headline || "闭上眼，吹灭这支专属星光蜡烛"}
        </h1>
        <p className="mt-1 text-xs text-rose-200/85">
          To {config.recipient || "亲爱的寿星"}
        </p>
      </div>

      {/* Bottom Action & Revealed Wish Card */}
      <div className="absolute inset-x-0 bottom-20 z-20 flex flex-col items-center px-5">
        <AnimatePresence mode="wait">
          {!blown ? (
            <motion.button
              key="blow-btn"
              type="button"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9 }}
              onClick={() => setBlown(true)}
              className="inline-flex items-center gap-2 rounded-full bg-rose-500 px-6 py-3 text-sm font-semibold text-white shadow-xl shadow-rose-500/35 transition hover:bg-rose-400 active:scale-[0.97]"
            >
              <Wind size={18} weight="bold" />
              <span>吹灭蜡烛 · 许下心愿</span>
            </motion.button>
          ) : (
            <motion.div
              key="wish-card"
              initial={{ opacity: 0, y: 20, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ type: "spring", stiffness: 240, damping: 20 }}
              className="w-full max-w-sm rounded-2xl border border-amber-300/30 bg-[#12141B]/92 p-5 text-center shadow-2xl backdrop-blur-xl"
            >
              <div className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300">
                <Sparkle size={14} weight="fill" />
                <span>心愿已封存，必定成真</span>
              </div>
              <p className="whitespace-pre-line text-sm leading-relaxed text-slate-100">
                {config.wishText || "愿你岁岁常欢愉，万事皆胜意！"}
              </p>
              {config.photoUrl && (
                <img
                  src={config.photoUrl}
                  alt="生日合照"
                  className="mt-3 max-h-36 w-full rounded-xl border border-white/10 object-cover"
                />
              )}
              <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-3 text-xs text-slate-400">
                <span>—— {config.sender || "专属祝福"}</span>
                <button
                  type="button"
                  onClick={() => setBlown(false)}
                  className="inline-flex items-center gap-1 text-rose-300 hover:text-rose-200"
                >
                  <Flame size={13} weight="fill" />
                  <span>重新点亮</span>
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
