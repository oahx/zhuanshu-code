import { useEffect, useMemo, useRef, useState } from "react";
import { HandSwipeLeft } from "@phosphor-icons/react";
import type { WorkConfig } from "../../shared/types";

interface Props {
  config: WorkConfig;
  preview?: boolean;
}

interface HeartPoint {
  x: number;
  y: number;
  z: number;
  size: number;
  brightness: number;
  phase: number;
}

const COLOR_MAP: Record<string, [number, number]> = {
  rose: [345, 16],
  champagne: [34, 24],
  iceblue: [198, 22],
};

export function Heart3DTemplate({ config, preview = false }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dragRef = useRef({ active: false, lastX: 0, rotY: 0, velY: 0.006 });

  const lines = useMemo(
    () =>
      (config.lines || "宇宙很大，生活更大，但在我这里你永远是第一顺位。")
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
    [config.lines]
  );

  const [lineIdx, setLineIdx] = useState(0);

  useEffect(() => {
    if (lines.length <= 1) return;
    const id = window.setInterval(() => {
      setLineIdx((prev) => (prev + 1) % lines.length);
    }, 3600);
    return () => window.clearInterval(id);
  }, [lines.length]);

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

    // Build 3D volumetric parametric heart cloud
    const pointCount = preview ? 580 : 1150;
    const points: HeartPoint[] = [];
    for (let i = 0; i < pointCount; i++) {
      const t = Math.random() * Math.PI * 2;
      const layer = Math.pow(Math.random(), 0.42);
      const rawX = 16 * Math.pow(Math.sin(t), 3);
      const rawY = -(
        13 * Math.cos(t) -
        5 * Math.cos(2 * t) -
        2 * Math.cos(3 * t) -
        Math.cos(4 * t)
      );
      const zSpread = (1 - layer * 0.55) * 6.5;
      const rawZ = (Math.random() - 0.5) * 2 * zSpread;
      points.push({
        x: rawX * layer,
        y: rawY * layer,
        z: rawZ,
        size: Math.random() * 2.2 + 1.35,
        brightness: 0.65 + Math.random() * 0.35,
        phase: Math.random() * Math.PI * 2,
      });
    }

    // Background ambient dust
    const dust = Array.from({ length: preview ? 45 : 90 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: Math.random() * 1.4 + 0.4,
      p: Math.random() * Math.PI * 2,
    }));

    const [baseHue, hueSpread] =
      COLOR_MAP[config.themeVariant || "rose"] || COLOR_MAP.rose;

    let rafId = 0;
    let time = 0;

    const render = () => {
      rafId = window.requestAnimationFrame(render);
      time += 0.025;

      if (!dragRef.current.active) {
        dragRef.current.rotY += dragRef.current.velY;
        dragRef.current.velY += (0.007 - dragRef.current.velY) * 0.03;
      }

      ctx.fillStyle = "#0B0C10";
      ctx.fillRect(0, 0, width, height);

      // Soft radial core glow
      const cx = width * 0.5;
      const cy = height * 0.45;
      const heartScale = Math.min(width, height) * 0.0225;
      const pulse = 1 + Math.sin(time * 2.1) * 0.045 + Math.sin(time * 4.2) * 0.018;

      const glow = ctx.createRadialGradient(
        cx,
        cy,
        8,
        cx,
        cy,
        Math.min(width, height) * 0.48
      );
      glow.addColorStop(0, `hsla(${baseHue}, 94%, 60%, 0.36)`);
      glow.addColorStop(1, "rgba(11, 12, 16, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);

      // Draw ambient dust
      for (const d of dust) {
        const a = 0.2 + 0.35 * (0.5 + 0.5 * Math.sin(time + d.p));
        ctx.fillStyle = `hsla(${baseHue}, 70%, 88%, ${a})`;
        ctx.beginPath();
        ctx.arc(d.x * width, d.y * height, d.r, 0, Math.PI * 2);
        ctx.fill();
      }

      const cosY = Math.cos(dragRef.current.rotY);
      const sinY = Math.sin(dragRef.current.rotY);

      const projected = points.map((pt) => {
        const px = pt.x * pulse;
        const py = pt.y * pulse;
        const pz = pt.z * pulse;
        const rx = px * cosY - pz * sinY;
        const rz = px * sinY + pz * cosY;
        const perspective = 36 / (36 - rz);
        return {
          sx: cx + rx * heartScale * perspective,
          sy: cy + py * heartScale * perspective,
          z: rz,
          size: pt.size * perspective,
          alpha: Math.min(
            1,
            Math.max(
              0.15,
              pt.brightness * (0.65 + (rz + 10) / 28) *
                (0.85 + 0.15 * Math.sin(time * 2 + pt.phase))
            )
          ),
          hue: baseHue + ((pt.phase / (Math.PI * 2)) - 0.5) * hueSpread,
        };
      });

      projected.sort((a, b) => a.z - b.z);

      ctx.globalCompositeOperation = "lighter";
      for (const p of projected) {
        ctx.fillStyle = `hsla(${p.hue}, 94%, 72%, ${p.alpha})`;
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
  }, [config.themeVariant, preview]);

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

      {/* Center recipient inscription inside the heart */}
      <div className="pointer-events-none absolute inset-x-0 top-[44%] -translate-y-1/2 text-center">
        <span className="inline-block rounded-full bg-black/30 px-3.5 py-1 text-sm font-semibold tracking-wide text-rose-100 backdrop-blur-[2px]">
          {config.recipient || "To 晚星"}
        </span>
      </div>

      {/* Top header */}
      <div className="pointer-events-none absolute inset-x-0 top-10 px-6 text-center">
        <p className="font-mono-code text-[10px] tracking-[0.22em] text-rose-300/80 uppercase">
          {config.subtitle || "3D HEART UNIVERSE"}
        </p>
        <h1
          className={`mt-2 font-bold tracking-tight text-white ${
            preview ? "text-xl" : "text-2xl sm:text-3xl"
          }`}
        >
          {config.headline || "跨越星河，只为你跳动"}
        </h1>
      </div>

      {/* Bottom rotating poetic subtitle */}
      <div className="pointer-events-none absolute inset-x-0 bottom-20 px-6 text-center">
        <div className="mx-auto max-w-sm rounded-2xl border border-white/10 bg-black/45 px-5 py-3.5 backdrop-blur-md">
          <p className="text-sm leading-relaxed text-rose-50/95">
            {lines[lineIdx]}
          </p>
          {config.sender && (
            <p className="mt-2 text-xs text-slate-400">—— {config.sender}</p>
          )}
        </div>
        <div className="mt-3 inline-flex items-center gap-1.5 text-[11px] text-slate-400">
          <HandSwipeLeft size={14} />
          <span>左右滑动旋转 3D 粒子爱心</span>
        </div>
      </div>
    </div>
  );
}
