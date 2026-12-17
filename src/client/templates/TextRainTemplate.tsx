import { useEffect, useMemo, useRef } from "react";
import { TerminalWindow } from "@phosphor-icons/react";
import type { WorkConfig } from "../../shared/types";

interface Props {
  config: WorkConfig;
  preview?: boolean;
}

const RAIN_PALETTES: Record<
  string,
  { head: string; trail: string; accent: string }
> = {
  rose: { head: "#FFF1F2", trail: "#F43F5E", accent: "text-rose-300" },
  matrix: { head: "#ECFDF5", trail: "#10B981", accent: "text-emerald-300" },
  gold: { head: "#FFFBEB", trail: "#F59E0B", accent: "text-amber-300" },
};

export function TextRainTemplate({ config, preview = false }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ripplesRef = useRef<{ x: number; y: number; r: number; a: number }[]>(
    []
  );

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
    const fontSize = preview ? 15 : 18;
    let cols = Math.max(10, Math.floor(width / fontSize));
    let drops = Array.from({ length: cols }, () => Math.random() * -30);

    const resize = () => {
      width = container.clientWidth || 390;
      height = container.clientHeight || 720;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.max(10, Math.floor(width / fontSize));
      drops = Array.from({ length: cols }, () => Math.random() * -30);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    let rafId = 0;
    let lastStep = 0;

    const render = (ts: number) => {
      rafId = window.requestAnimationFrame(render);
      if (ts - lastStep < 42) return;
      lastStep = ts;

      ctx.fillStyle = "rgba(11, 12, 16, 0.14)";
      ctx.fillRect(0, 0, width, height);

      ctx.font = `600 ${fontSize}px "PingFang SC", "Microsoft YaHei", monospace`;
      ctx.textAlign = "center";

      for (let i = 0; i < cols; i++) {
        const ch = tokens[Math.floor(Math.random() * tokens.length)];
        const x = i * fontSize + fontSize * 0.5;
        const y = drops[i] * fontSize;

        // Bright leading character
        ctx.fillStyle = palette.head;
        ctx.fillText(ch, x, y);

        // Glowing colored body just above
        ctx.fillStyle = palette.trail;
        const prevCh = tokens[(i + Math.floor(drops[i])) % tokens.length];
        ctx.fillText(prevCh, x, y - fontSize);

        if (y > height && Math.random() > 0.965) {
          drops[i] = 0;
        } else {
          drops[i] += 0.85;
        }
      }

      // Tap ripples
      const ripples = ripplesRef.current;
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.r += 5.5;
        rp.a -= 0.035;
        if (rp.a <= 0) {
          ripples.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = palette.trail;
        ctx.globalAlpha = rp.a;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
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
    ripplesRef.current.push({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      r: 8,
      a: 0.95,
    });
  };

  return (
    <div
      ref={containerRef}
      onClick={handleTap}
      className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-[#0B0C10] px-6 text-center select-none"
    >
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

      <div className="relative z-10 w-full max-w-sm rounded-2xl border border-white/15 bg-black/68 p-6 shadow-2xl backdrop-blur-md">
        <div
          className={`inline-flex items-center gap-1.5 font-mono-code text-[11px] ${palette.accent}`}
        >
          <TerminalWindow size={14} weight="fill" />
          <span>LOVE_MATRIX :: To {config.recipient || "You"}</span>
        </div>

        <h1
          className={`mt-3 font-bold tracking-tight text-white ${
            preview ? "text-xl" : "text-2xl sm:text-3xl"
          }`}
        >
          {config.headline || "I LOVE YOU · 无限循环"}
        </h1>

        <p className="mt-3 font-mono-code text-xs leading-relaxed text-slate-300">
          {config.subtitle || "while(alive) { love(you); }"}
        </p>

        {config.sender && (
          <p className="mt-4 text-xs text-slate-400">—— {config.sender}</p>
        )}
      </div>

      <p className="pointer-events-none relative z-10 mt-4 text-[11px] text-slate-400">
        轻触文字雨，泛起专属心动波纹
      </p>
    </div>
  );
}
