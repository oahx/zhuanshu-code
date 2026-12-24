import { useEffect, useMemo, useRef, useState } from "react";
import { HandSwipeLeft } from "@phosphor-icons/react";
import type { WorkConfig } from "../../shared/types";

interface Props {
  config: WorkConfig;
  preview?: boolean;
  onRequestMusicStart?: () => void;
  replayToken?: number;
}

interface HeartParticle {
  x: number;
  y: number;
  z: number;
  size: number;
  spriteIdx: number;
  phase: number;
  kind: "heart" | "ring" | "ember";
  ringAngle?: number;
  ringRadius?: number;
  ringSpeed?: number;
}

const PALETTES: Record<
  string,
  { colors: [string, string, string]; coreGlow: string; tag: string }
> = {
  rose: {
    colors: ["#FF4D79", "#FF8FB1", "#FFF1F5"],
    coreGlow: "rgba(255, 77, 121, 0.34)",
    tag: "text-rose-200",
  },
  champagne: {
    colors: ["#F59E0B", "#FDE68A", "#FFFBEB"],
    coreGlow: "rgba(245, 158, 11, 0.30)",
    tag: "text-amber-200",
  },
  iceblue: {
    colors: ["#38BDF8", "#A5F3FC", "#F0F9FF"],
    coreGlow: "rgba(56, 189, 248, 0.30)",
    tag: "text-sky-200",
  },
};

function createGlowSprite(color: string): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = 32;
  c.height = 32;
  const gctx = c.getContext("2d")!;
  const g = gctx.createRadialGradient(16, 16, 0.5, 16, 16, 16);
  g.addColorStop(0, "#FFFFFF");
  g.addColorStop(0.28, color);
  g.addColorStop(0.65, `${color}55`);
  g.addColorStop(1, `${color}00`);
  gctx.fillStyle = g;
  gctx.fillRect(0, 0, 32, 32);
  return c;
}

export function Heart3DTemplate({ config, preview = false }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dragRef = useRef({
    active: false,
    lastX: 0,
    rotY: 0,
    velY: 0.0065,
    pulseBoost: 0,
  });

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
    }, 3800);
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

    const palette =
      PALETTES[config.themeVariant || "rose"] || PALETTES.rose;
    const sprites = palette.colors.map(createGlowSprite);

    // 1. Volumetric high-density 3D Heart + luminous outline shell
    const heartCount = preview ? 900 : 1850;
    const ringCount = preview ? 260 : 520;
    const emberCount = preview ? 45 : 95;
    const particles: HeartParticle[] = [];

    for (let i = 0; i < heartCount; i++) {
      const t = Math.random() * Math.PI * 2;
      // Concentrate 65% near outer rim for razor-sharp glowing heart contour
      const shellBias = Math.random() < 0.65 ? 0.82 + Math.random() * 0.22 : Math.pow(Math.random(), 0.52);
      const rawX = 16 * Math.pow(Math.sin(t), 3);
      const rawY = -(
        13 * Math.cos(t) -
        5 * Math.cos(2 * t) -
        2 * Math.cos(3 * t) -
        Math.cos(4 * t)
      );
      const thickness = (1 - Math.abs(shellBias - 0.5) * 0.85) * 7.2;
      const rawZ = (Math.random() - 0.5) * 2 * thickness;

      particles.push({
        x: rawX * shellBias,
        y: rawY * shellBias,
        z: rawZ,
        size: shellBias > 0.9 ? 4.4 + Math.random() * 3.8 : 3.0 + Math.random() * 3.2,
        spriteIdx: shellBias > 0.96 ? 2 : Math.random() < 0.65 ? 0 : 1,
        phase: Math.random() * Math.PI * 2,
        kind: "heart",
      });
    }

    // 2. Orbiting galaxy ring under the heart (like Saturn stardust base)
    for (let i = 0; i < ringCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const radius = 14 + Math.random() * 14;
      particles.push({
        x: 0,
        y: 16.5 + (Math.random() - 0.5) * 1.6,
        z: 0,
        size: 2.8 + Math.random() * 3.4,
        spriteIdx: Math.random() < 0.35 ? 2 : 1,
        phase: Math.random() * Math.PI * 2,
        kind: "ring",
        ringAngle: angle,
        ringRadius: radius,
        ringSpeed: 0.004 + (1 / radius) * 0.08,
      });
    }

    // 3. Drifting ambient stardust embers
    for (let i = 0; i < emberCount; i++) {
      particles.push({
        x: (Math.random() - 0.5) * 44,
        y: (Math.random() - 0.5) * 46,
        z: (Math.random() - 0.5) * 24,
        size: 2.5 + Math.random() * 4.0,
        spriteIdx: Math.random() < 0.5 ? 2 : 1,
        phase: Math.random() * Math.PI * 2,
        kind: "ember",
      });
    }

    let time = 0;
    let rafId = 0;

    const render = () => {
      rafId = window.requestAnimationFrame(render);
      time += 0.024;

      if (!dragRef.current.active) {
        dragRef.current.rotY += dragRef.current.velY;
        dragRef.current.velY += (0.0065 - dragRef.current.velY) * 0.03;
      }
      dragRef.current.pulseBoost *= 0.92;

      // Deep velvet cosmic gradient backdrop
      const bg = ctx.createRadialGradient(
        width * 0.5,
        height * 0.44,
        12,
        width * 0.5,
        height * 0.46,
        Math.max(width, height) * 0.72
      );
      bg.addColorStop(0, "#190B15");
      bg.addColorStop(0.45, "#0B0912");
      bg.addColorStop(1, "#05060A");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      const cx = width * 0.5;
      const cy = height * 0.46;
      const scale = Math.min(width, height) * 0.0235;

      // Realistic double-lub-dub heartbeat pulse
      const beatCycle = (time * 1.15) % (Math.PI * 2);
      const beat =
        Math.pow(Math.max(0, Math.sin(beatCycle)), 6) * 0.085 +
        Math.pow(Math.max(0, Math.sin(beatCycle - 0.6)), 8) * 0.045 +
        dragRef.current.pulseBoost;
      const pulse = 1 + beat;

      // Radiant heart halo
      const halo = ctx.createRadialGradient(
        cx,
        cy,
        6,
        cx,
        cy,
        Math.min(width, height) * (0.38 + beat * 0.5)
      );
      halo.addColorStop(0, palette.coreGlow);
      halo.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, width, height);

      const cosY = Math.cos(dragRef.current.rotY);
      const sinY = Math.sin(dragRef.current.rotY);

      ctx.globalCompositeOperation = "lighter";

      for (let i = 0; i < particles.length; i++) {
        const pt = particles[i];
        let px = pt.x;
        let py = pt.y;
        let pz = pt.z;

        if (pt.kind === "heart") {
          const flutter = 1 + Math.sin(time * 2.2 + pt.phase) * 0.015;
          px *= pulse * flutter;
          py *= pulse * flutter;
          pz *= pulse;
        } else if (pt.kind === "ring") {
          pt.ringAngle = (pt.ringAngle || 0) + (pt.ringSpeed || 0.006);
          const r = pt.ringRadius || 16;
          px = Math.cos(pt.ringAngle) * r;
          pz = Math.sin(pt.ringAngle) * r;
          py = pt.y + Math.sin(pt.ringAngle * 2 + time) * 0.65;
        } else {
          pt.y -= 0.05;
          if (pt.y < -24) pt.y = 24;
          px = pt.x + Math.sin(time + pt.phase) * 1.2;
          py = pt.y;
        }

        const rx = px * cosY - pz * sinY;
        const rz = px * sinY + pz * cosY;
        const perspective = 40 / (40 - rz);
        if (perspective <= 0.1) continue;

        const sx = cx + rx * scale * perspective;
        const sy = cy + py * scale * perspective;
        const drawSize = pt.size * perspective * (preview ? 0.85 : 1.05);
        const depthAlpha = Math.min(1, Math.max(0.16, (rz + 20) / 36));
        const twinkle = 0.72 + 0.28 * Math.sin(time * 3 + pt.phase);

        ctx.globalAlpha = depthAlpha * twinkle;
        ctx.drawImage(
          sprites[pt.spriteIdx],
          sx - drawSize,
          sy - drawSize,
          drawSize * 2,
          drawSize * 2
        );
      }

      ctx.globalAlpha = 1;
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
        dragRef.current.pulseBoost = 0.09;
      }}
      onPointerMove={(e) => {
        if (!dragRef.current.active) return;
        const dx = e.clientX - dragRef.current.lastX;
        dragRef.current.lastX = e.clientX;
        dragRef.current.rotY += dx * 0.012;
        dragRef.current.velY = dx * 0.0045;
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

      {/* Center glowing inscription */}
      <div className="pointer-events-none absolute inset-x-0 top-[45%] -translate-y-1/2 text-center">
        <span className="font-serif-editorial text-lg font-semibold tracking-widest text-white drop-shadow-[0_0_18px_rgba(255,77,121,0.95)] sm:text-xl">
          {config.recipient || "To 晚星"}
        </span>
      </div>

      {/* Top frameless cinematic typography */}
      <div className="pointer-events-none absolute inset-x-0 top-9 px-6 text-center">
        <p className="font-mono-code text-[10px] tracking-[0.26em] text-rose-200/75 uppercase">
          {config.subtitle || "STARLIGHT HEART UNIVERSE"}
        </p>
        <h1
          className={`font-serif-editorial mt-2 font-bold tracking-wide text-white drop-shadow-[0_4px_24px_rgba(244,63,94,0.65)] ${
            preview ? "text-xl" : "text-2xl sm:text-4xl"
          }`}
        >
          {config.headline || "跨越星河，只为你跳动"}
        </h1>
      </div>

      {/* Bottom floating translucent subtitle */}
      <div className="pointer-events-none absolute inset-x-0 bottom-16 px-6 text-center">
        <div className="mx-auto max-w-sm rounded-2xl border border-white/10 bg-black/28 px-5 py-3 backdrop-blur-md">
          <p className="text-sm leading-relaxed text-rose-50/95">
            {lines[lineIdx]}
          </p>
          {config.sender && (
            <p className="mt-1.5 text-[11px] text-rose-200/70">
              —— {config.sender}
            </p>
          )}
        </div>
        {!preview && (
          <div className="mt-2.5 inline-flex items-center gap-1.5 text-[11px] text-slate-400/80">
            <HandSwipeLeft size={14} />
            <span>滑动旋转星河 · 轻触激发心跳</span>
          </div>
        )}
      </div>
    </div>
  );
}
