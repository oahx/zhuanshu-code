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
  spriteIdx: number;
  size: number;
  kind: "body" | "ribbon" | "candle" | "flame" | "halo";
  phase: number;
}

interface WishSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  spriteIdx: number;
  size: number;
}

function makeSprite(hex: string): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = 32;
  c.height = 32;
  const gctx = c.getContext("2d")!;
  const g = gctx.createRadialGradient(16, 16, 0.5, 16, 16, 16);
  g.addColorStop(0, "#FFFFFF");
  g.addColorStop(0.28, hex);
  g.addColorStop(0.66, `${hex}55`);
  g.addColorStop(1, `${hex}00`);
  gctx.fillStyle = g;
  gctx.fillRect(0, 0, 32, 32);
  return c;
}

export function Cake3DTemplate({ config, preview = false }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dragRef = useRef({ active: false, lastX: 0, rotY: 0, velY: 0.0085 });
  const blownRef = useRef(false);
  const burstTriggerRef = useRef<(() => void) | null>(null);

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

    // 0: rose, 1: champagne gold, 2: candle flame orange-gold, 3: warm white, 4: soft blue smoke
    const sprites = [
      makeSprite("#FF5E8A"),
      makeSprite("#FBBF24"),
      makeSprite("#FB923C"),
      makeSprite("#FFF7ED"),
      makeSprite("#94A3B8"),
    ];

    const pts: CakeParticle[] = [];
    const density = preview ? 0.55 : 1;

    const addTier = (
      count: number,
      radius: number,
      yTop: number,
      yBottom: number,
      spriteIdx: number
    ) => {
      for (let i = 0; i < Math.round(count * density); i++) {
        const angle = Math.random() * Math.PI * 2;
        const onTop = Math.random() < 0.32;
        const r = onTop ? Math.sqrt(Math.random()) * radius : radius;
        const y = onTop ? yTop : yTop + Math.random() * (yBottom - yTop);
        pts.push({
          x: Math.cos(angle) * r,
          y,
          z: Math.sin(angle) * r,
          spriteIdx: onTop && Math.random() < 0.45 ? 3 : spriteIdx,
          size: 3.1 + Math.random() * 2.5,
          kind: "body",
          phase: Math.random() * Math.PI * 2,
        });
      }
      // Scalloped pearl cream border
      const rimCount = Math.round(64 * density);
      for (let i = 0; i < rimCount; i++) {
        const a = (i / rimCount) * Math.PI * 2;
        pts.push({
          x: Math.cos(a) * (radius + 0.35),
          y: yTop + Math.sin(a * 10) * 0.55,
          z: Math.sin(a) * (radius + 0.35),
          spriteIdx: 3,
          size: 4.1,
          kind: "ribbon",
          phase: a,
        });
      }
    };

    // 3-tier cake
    addTier(460, 15.2, 4.2, 11.4, 0);
    addTier(340, 10.6, -2.0, 4.0, 1);
    addTier(220, 6.4, -6.8, -2.1, 0);

    // Golden spiral ribbon ascending around the cake
    const spiralCount = Math.round(130 * density);
    for (let i = 0; i < spiralCount; i++) {
      const t = i / spiralCount;
      const angle = t * Math.PI * 6;
      const r = 17.5 - t * 10.5;
      const y = 11.5 - t * 18.5;
      pts.push({
        x: Math.cos(angle) * r,
        y,
        z: Math.sin(angle) * r,
        spriteIdx: 1,
        size: 3.8,
        kind: "ribbon",
        phase: t * Math.PI * 4,
      });
    }

    // Glowing base starlight halo ring
    const haloCount = Math.round(110 * density);
    for (let i = 0; i < haloCount; i++) {
      const a = (i / haloCount) * Math.PI * 2;
      const r = 18.5 + (Math.random() - 0.5) * 3.2;
      pts.push({
        x: Math.cos(a) * r,
        y: 12.2,
        z: Math.sin(a) * r,
        spriteIdx: i % 2 === 0 ? 1 : 3,
        size: 3.2,
        kind: "halo",
        phase: a,
      });
    }

    // 5 candles + bright volumetric flame tips
    const candleOffsets = [
      { x: 0, z: 0 },
      { x: -3.0, z: 1.8 },
      { x: 3.0, z: 1.8 },
      { x: -2.4, z: -2.4 },
      { x: 2.4, z: -2.4 },
    ];
    for (const c of candleOffsets) {
      for (let i = 0; i < Math.round(22 * density); i++) {
        const t = i / Math.round(22 * density);
        pts.push({
          x: c.x + (Math.random() - 0.5) * 0.45,
          y: -6.9 - t * 4.8,
          z: c.z + (Math.random() - 0.5) * 0.45,
          spriteIdx: 3,
          size: 3.2,
          kind: "candle",
          phase: t * 4,
        });
      }
      for (let i = 0; i < Math.round(26 * density); i++) {
        const hRatio = Math.random();
        const spread = (1 - hRatio) * 0.85;
        pts.push({
          x: c.x + (Math.random() - 0.5) * spread,
          y: -12.1 - hRatio * 3.0,
          z: c.z + (Math.random() - 0.5) * spread,
          spriteIdx: hRatio < 0.35 ? 3 : 2,
          size: 4.8 - hRatio * 1.4,
          kind: "flame",
          phase: Math.random() * Math.PI * 2,
        });
      }
    }

    const wishSparks: WishSpark[] = [];
    burstTriggerRef.current = () => {
      for (let i = 0; i < 95; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 1.8 + Math.random() * 6.5;
        wishSparks.push({
          x: width * 0.5,
          y: height * 0.42,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp - 2.2,
          alpha: 1,
          spriteIdx: i % 3,
          size: 4 + Math.random() * 4.5,
        });
      }
    };

    let time = 0;
    let rafId = 0;

    const render = () => {
      rafId = window.requestAnimationFrame(render);
      time += 0.025;

      if (!dragRef.current.active) {
        dragRef.current.rotY += dragRef.current.velY;
        dragRef.current.velY += (0.0085 - dragRef.current.velY) * 0.03;
      }

      const bg = ctx.createRadialGradient(
        width * 0.5,
        height * 0.42,
        12,
        width * 0.5,
        height * 0.48,
        Math.max(width, height) * 0.72
      );
      bg.addColorStop(0, blownRef.current ? "#1B0C18" : "#1C130C");
      bg.addColorStop(0.55, "#0B0A10");
      bg.addColorStop(1, "#05060A");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      const cx = width * 0.5;
      const cy = height * 0.51;
      const scale = Math.min(width, height) * 0.022;

      // Warm candlelight ambient halo
      const halo = ctx.createRadialGradient(
        cx,
        cy - scale * 8,
        8,
        cx,
        cy - scale * 4,
        Math.min(width, height) * 0.45
      );
      halo.addColorStop(
        0,
        blownRef.current
          ? "rgba(244, 63, 94, 0.25)"
          : "rgba(251, 191, 36, 0.34)"
      );
      halo.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, width, height);

      const cosY = Math.cos(dragRef.current.rotY);
      const sinY = Math.sin(dragRef.current.rotY);
      const tilt = 0.28;
      const cosX = Math.cos(tilt);
      const sinX = Math.sin(tilt);

      ctx.globalCompositeOperation = "lighter";

      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        let px = p.x;
        let py = p.y;
        let pz = p.z;
        let spriteIdx = p.spriteIdx;
        let alpha = 0.88;

        if (p.kind === "flame") {
          if (blownRef.current) {
            py -= ((time * 2.6 + p.phase) % 7) * 0.95;
            px += Math.sin(time * 2.4 + p.phase) * 1.1;
            spriteIdx = 4;
            alpha = 0.28;
          } else {
            px += Math.sin(time * 6 + p.phase) * 0.28;
            py += Math.cos(time * 7 + p.phase) * 0.24;
            alpha = 0.96;
          }
        }

        const rx = px * cosY - pz * sinY;
        const rz1 = px * sinY + pz * cosY;
        const ry = py * cosX - rz1 * sinX;
        const rz = py * sinX + rz1 * cosX;
        const perspective = 44 / (44 - rz);
        if (perspective <= 0.1) continue;

        const sx = cx + rx * scale * perspective;
        const sy = cy + ry * scale * perspective;
        const sz = p.size * perspective * (preview ? 0.8 : 1);
        const depthAlpha = Math.min(1, Math.max(0.2, (rz + 20) / 38));

        ctx.globalAlpha = alpha * depthAlpha * (0.78 + 0.22 * Math.sin(time * 2.5 + p.phase));
        ctx.drawImage(sprites[spriteIdx], sx - sz, sy - sz, sz * 2, sz * 2);
      }

      // Celebratory wish sparks
      for (let i = wishSparks.length - 1; i >= 0; i--) {
        const sp = wishSparks[i];
        sp.vx *= 0.97;
        sp.vy = sp.vy * 0.97 + 0.08;
        sp.x += sp.vx;
        sp.y += sp.vy;
        sp.alpha -= 0.015;
        if (sp.alpha <= 0.02) {
          wishSparks.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = sp.alpha;
        ctx.drawImage(
          sprites[sp.spriteIdx],
          sp.x - sp.size,
          sp.y - sp.size,
          sp.size * 2,
          sp.size * 2
        );
      }

      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
    };

    rafId = window.requestAnimationFrame(render);
    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      burstTriggerRef.current = null;
    };
  }, [preview]);

  const handleBlow = () => {
    setBlown(true);
    burstTriggerRef.current?.();
  };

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
        dragRef.current.rotY += dx * 0.012;
        dragRef.current.velY = dx * 0.004;
      }}
      onPointerUp={() => {
        dragRef.current.active = false;
      }}
      onPointerCancel={() => {
        dragRef.current.active = false;
      }}
      className="relative h-full w-full touch-none overflow-hidden bg-[#05060A] select-none"
    >
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

      <div className="pointer-events-none absolute inset-x-0 top-9 z-10 px-6 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/35 bg-black/30 px-3.5 py-1 font-mono-code text-[10px] tracking-[0.18em] text-amber-200 uppercase backdrop-blur-md">
          <Cake size={13} weight="fill" />
          <span>{config.ageText || "HAPPY BIRTHDAY"}</span>
        </span>
        <h1
          className={`font-serif-editorial mt-2.5 font-bold tracking-wide text-white drop-shadow-[0_4px_22px_rgba(251,191,36,0.55)] ${
            preview ? "text-xl" : "text-2xl sm:text-4xl"
          }`}
        >
          {config.headline || "闭上眼，吹灭这支专属星光蜡烛"}
        </h1>
        <p className="mt-1 text-xs text-rose-200/85">
          To {config.recipient || "亲爱的寿星"}
        </p>
      </div>

      <div className="absolute inset-x-0 bottom-16 z-20 flex flex-col items-center px-5">
        <AnimatePresence mode="wait">
          {!blown ? (
            <motion.button
              key="blow-btn"
              type="button"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9 }}
              onClick={handleBlow}
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-rose-500 to-amber-500 px-6 py-3 text-sm font-semibold text-white shadow-[0_8px_32px_rgba(244,63,94,0.45)] transition hover:brightness-110 active:scale-[0.97]"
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
              className="glass-luxe w-full max-w-sm rounded-3xl p-5 text-center"
            >
              <div className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300">
                <Sparkle size={14} weight="fill" />
                <span>星光已记下你的心愿</span>
              </div>
              <p className="whitespace-pre-line text-sm leading-relaxed text-white/95">
                {config.wishText || "愿你岁岁常欢愉，万事皆胜意！"}
              </p>
              {config.photoUrl && (
                <img
                  src={config.photoUrl}
                  alt="生日合照"
                  className="mt-3 max-h-36 w-full rounded-2xl border border-white/15 object-cover"
                />
              )}
              <div className="mt-3.5 flex items-center justify-between border-t border-white/10 pt-3 text-xs text-slate-300">
                <span>—— {config.sender || "专属祝福"}</span>
                <button
                  type="button"
                  onClick={() => setBlown(false)}
                  className="inline-flex items-center gap-1 text-amber-300 hover:text-amber-200"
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
