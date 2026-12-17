import { useEffect, useMemo, useRef } from "react";
import { TerminalWindow } from "@phosphor-icons/react";
import type { WorkConfig } from "../../shared/types";

interface Props {
  config: WorkConfig;
  preview?: boolean;
}

const RAIN_PALETTES: Record<
  string,
  { head: string; trail: string; glow: string; accent: string }
> = {
  rose: {
    head: "#FFF1F2",
    trail: "#FF4D79",
    glow: "rgba(255, 77, 121, 0.85)",
    accent: "text-rose-200",
  },
  matrix: {
    head: "#ECFDF5",
    trail: "#10B981",
    glow: "rgba(16, 185, 129, 0.8)",
    accent: "text-emerald-200",
  },
  gold: {
    head: "#FFFBEB",
    trail: "#F59E0B",
    glow: "rgba(245, 158, 11, 0.8)",
    accent: "text-amber-200",
  },
};

export function TextRainTemplate({ config, preview = false }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const burstsRef = useRef<
    { x: number; y: number; vx: number; vy: number; a: number; s: number }[]
  >([]);

  const tokens = useMemo(() => {
    const raw = (config.rainWords || "我爱你\n永远开心\n520\n1314")
      .split(/[\n,，、\s]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    const chars = Array.from(raw.join("") + (config.recipient || ""));
    return chars.length > 0 ? chars : ["爱", "你", "5", "2", "0"];
  }, [config.rainWords, config.recipient]);

  const palette =
    RAIN_PALETTES[config.themeVariant || "rose"] || RAIN_PALETTES.rose;

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = container.clientWidth || 390;
    let height = container.clientHeight || 720;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const fontSize = preview ? 15 : 19;
    let cols = Math.max(12, Math.floor(width / fontSize));
    let drops = Array.from({ length: cols }, () => ({
      y: Math.random() * -32,
      speed: 0.65 + Math.random() * 0.65,
    }));

    const resize = () => {
      width = container.clientWidth || 390;
      height = container.clientHeight || 720;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.max(12, Math.floor(width / fontSize));
      drops = Array.from({ length: cols }, () => ({
        y: Math.random() * -32,
        speed: 0.65 + Math.random() * 0.65,
      }));
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    let rafId = 0;
    let lastStep = 0;

    const render = (ts: number) => {
      rafId = window.requestAnimationFrame(render);
      if (ts - lastStep < 38) return;
      lastStep = ts;

      ctx.fillStyle = "rgba(6, 7, 13, 0.13)";
      ctx.fillRect(0, 0, width, height);

      ctx.font = `600 ${fontSize}px "PingFang SC", "Microsoft YaHei", monospace`;
      ctx.textAlign = "center";

      for (let i = 0; i < cols; i++) {
        const d = drops[i];
        const ch = tokens[Math.floor(Math.random() * tokens.length)];
        const x = i * fontSize + fontSize * 0.5;
        const y = d.y * fontSize;

        ctx.shadowColor = palette.glow;
        ctx.shadowBlur = 10;
        ctx.fillStyle = palette.head;
        ctx.fillText(ch, x, y);

        ctx.shadowBlur = 0;
        ctx.fillStyle = palette.trail;
        const prevCh = tokens[(i + Math.floor(d.y)) % tokens.length];
        ctx.fillText(prevCh, x, y - fontSize);

        if (y > height + 30 && Math.random() > 0.96) {
          d.y = 0;
        } else {
          d.y += d.speed;
        }
      }

      // Heart-burst sparks on tap
      const bursts = burstsRef.current;
      ctx.globalCompositeOperation = "lighter";
      for (let i = bursts.length - 1; i >= 0; i--) {
        const b = bursts[i];
        b.vx *= 0.95;
        b.vy = b.vy * 0.95 + 0.05;
        b.x += b.vx;
        b.y += b.vy;
        b.a -= 0.025;
        if (b.a <= 0.02) {
          bursts.splice(i, 1);
          continue;
        }
        ctx.fillStyle = palette.trail;
        ctx.globalAlpha = b.a;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.s, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
    };

    rafId = window.requestAnimationFrame(render);
    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [tokens, palette, preview]);

  const handleTap = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const cx = e.clientX - rect.left;
    const cy = e.clientY - rect.top;
    for (let i = 0; i < 28; i++) {
      const t = (Math.PI * 2 * i) / 28;
      const hx = 16 * Math.pow(Math.sin(t), 3) * 0.22;
      const hy =
        -(
          13 * Math.cos(t) -
          5 * Math.cos(2 * t) -
          2 * Math.cos(3 * t) -
          Math.cos(4 * t)
        ) * 0.22;
      burstsRef.current.push({
        x: cx,
        y: cy,
        vx: hx,
        vy: hy,
        a: 1,
        s: 2.5,
      });
    }
  };

  return (
    <div
      ref={containerRef}
      onClick={handleTap}
      className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-[#06070D] px-6 text-center select-none"
    >
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

      {/* Frameless glowing neon-editorial centerpiece */}
      <div className="pointer-events-none relative z-10 max-w-md">
        <div
          className={`inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/45 px-3.5 py-1 font-mono-code text-[11px] backdrop-blur-md ${palette.accent}`}
        >
          <TerminalWindow size={14} weight="fill" />
          <span>LOVE_MATRIX :: To {config.recipient || "You"}</span>
        </div>

        <h1
          className={`font-serif-editorial mt-4 font-bold tracking-wider text-white drop-shadow-[0_0_28px_rgba(255,77,121,0.9)] ${
            preview ? "text-2xl" : "text-3xl sm:text-5xl"
          }`}
        >
          {config.headline || "I LOVE YOU · 无限循环"}
        </h1>

        <p className="mt-4 inline-block rounded-full bg-black/50 px-4 py-1.5 font-mono-code text-xs text-rose-100/95 backdrop-blur-sm">
          {config.subtitle || "while(alive) { love(you); }"}
        </p>

        {config.sender && (
          <p className="mt-4 text-xs text-rose-200/80">—— {config.sender}</p>
        )}
      </div>

      <p className="pointer-events-none absolute bottom-16 z-10 text-[11px] text-slate-300/75">
        轻触文字雨任意处，绽放一颗爱心粒子
      </p>
    </div>
  );
}
