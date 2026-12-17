import { useEffect, useMemo, useRef, useState } from "react";
import { Sparkle, Image as ImageIcon, X, ArrowClockwise } from "@phosphor-icons/react";
import type { WorkConfig } from "../../shared/types";

interface Props {
  config: WorkConfig;
  preview?: boolean;
}

interface Rocket {
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetY: number;
  hue: number;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  decay: number;
  hue: number;
  size: number;
}

function formatDuration(startDateStr?: string) {
  if (!startDateStr) return null;
  const start = new Date(`${startDateStr}T00:00:00`);
  if (Number.isNaN(start.getTime())) return null;
  const diff = Math.max(0, Date.now() - start.getTime());
  const days = Math.floor(diff / 86_400_000);
  const hours = Math.floor((diff % 86_400_000) / 3_600_000);
  const minutes = Math.floor((diff % 3_600_000) / 60_000);
  const seconds = Math.floor((diff % 60_000) / 1000);
  return { days, hours, minutes, seconds };
}

export function FireworksTemplate({ config, preview = false }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const launchRef = useRef<((x?: number, y?: number) => void) | null>(null);

  const [progress, setProgress] = useState(preview ? 100 : 0);
  const [stage, setStage] = useState<"loading" | "show">(
    preview ? "show" : "loading"
  );
  const [revealedLines, setRevealedLines] = useState(0);
  const [photoOpen, setPhotoOpen] = useState(false);
  const [timer, setTimer] = useState(() => formatDuration(config.startDate));

  const keywords = useMemo(
    () =>
      (config.keywords || "晚风、星河、热奶茶、烟花")
        .split(/[、,，\s]+/)
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 6),
    [config.keywords]
  );

  const lines = useMemo(
    () =>
      (config.lines || "")
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
    [config.lines]
  );

  // Stage 1: code-style loading bar 0 -> 100%
  useEffect(() => {
    if (stage !== "loading") return;
    let p = 0;
    const id = window.setInterval(() => {
      p = Math.min(100, p + Math.floor(Math.random() * 11) + 7);
      setProgress(p);
      if (p >= 100) {
        window.clearInterval(id);
        window.setTimeout(() => setStage("show"), 320);
      }
    }, 95);
    return () => window.clearInterval(id);
  }, [stage]);

  // Live days counter
  useEffect(() => {
    setTimer(formatDuration(config.startDate));
    const id = window.setInterval(() => {
      setTimer(formatDuration(config.startDate));
    }, 1000);
    return () => window.clearInterval(id);
  }, [config.startDate]);

  // Typewriter line reveal
  useEffect(() => {
    if (stage !== "show") return;
    setRevealedLines(0);
    if (lines.length === 0) return;
    let count = 0;
    const id = window.setInterval(() => {
      count += 1;
      setRevealedLines(count);
      if (count >= lines.length) {
        window.clearInterval(id);
      }
    }, 900);
    return () => window.clearInterval(id);
  }, [stage, lines]);

  // Canvas fireworks engine
  useEffect(() => {
    if (stage !== "show") return;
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

    const rockets: Rocket[] = [];
    const sparks: Spark[] = [];
    const paletteHues = [346, 355, 16, 38, 330, 200];

    const explode = (x: number, y: number, hue: number) => {
      const count = preview ? 38 : 68;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.22;
        const speed = Math.random() * 4.4 + 1.4;
        sparks.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          alpha: 1,
          decay: Math.random() * 0.015 + 0.011,
          hue: hue + (Math.random() * 24 - 12),
          size: Math.random() * 2.1 + 1.1,
        });
      }
    };

    const launch = (tx?: number, ty?: number) => {
      const targetX = tx ?? width * (0.16 + Math.random() * 0.68);
      const targetY = ty ?? height * (0.14 + Math.random() * 0.34);
      const startX = width * 0.5 + (Math.random() - 0.5) * width * 0.35;
      const hue = paletteHues[Math.floor(Math.random() * paletteHues.length)];
      const dy = targetY - height;
      const steps = 28;
      rockets.push({
        x: startX,
        y: height + 10,
        vx: (targetX - startX) / steps,
        vy: dy / steps,
        targetY,
        hue,
      });
    };

    launchRef.current = launch;
    // Initial celebratory burst
    launch(width * 0.3, height * 0.24);
    launch(width * 0.72, height * 0.22);

    let tick = 0;
    let rafId = 0;

    const loop = () => {
      rafId = window.requestAnimationFrame(loop);
      ctx.fillStyle = "rgba(11, 12, 16, 0.22)";
      ctx.fillRect(0, 0, width, height);

      tick += 1;
      if (tick % (preview ? 52 : 34) === 0) {
        launch();
      }

      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.x += r.vx;
        r.y += r.vy;
        ctx.beginPath();
        ctx.arc(r.x, r.y, 2.2, 0, Math.PI * 2);
        ctx.fillStyle = `hsl(${r.hue}, 100%, 75%)`;
        ctx.fill();
        if (r.y <= r.targetY) {
          explode(r.x, r.y, r.hue);
          rockets.splice(i, 1);
        }
      }

      ctx.globalCompositeOperation = "lighter";
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.vx *= 0.975;
        s.vy = s.vy * 0.975 + 0.045;
        s.x += s.vx;
        s.y += s.vy;
        s.alpha -= s.decay;

        if (s.alpha <= 0.02) {
          sparks.splice(i, 1);
          continue;
        }
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        ctx.fillStyle = `hsla(${s.hue}, 95%, 72%, ${s.alpha})`;
        ctx.fill();
      }
      ctx.globalCompositeOperation = "source-over";
    };

    rafId = window.requestAnimationFrame(loop);
    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      launchRef.current = null;
    };
  }, [stage, preview]);

  const handleTapCanvas = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect || !launchRef.current) return;
    launchRef.current(e.clientX - rect.left, e.clientY - rect.top);
  };

  return (
    <div
      ref={containerRef}
      onClick={stage === "show" ? handleTapCanvas : undefined}
      className="relative h-full w-full overflow-hidden bg-[#0B0C10] text-slate-50 select-none"
    >
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

      {stage === "loading" ? (
        <div className="relative z-10 flex h-full flex-col items-center justify-center px-6">
          <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-[#12141B]/90 p-6 backdrop-blur-md">
            <div className="mb-3 flex items-center justify-between text-xs text-rose-300 font-mono-code">
              <span>compiling://{config.recipient || "you"}.love</span>
              <span>{progress}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-rose-500 to-amber-400 transition-all duration-150"
                style={{ width: `${progress}%` }}
              />
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              {keywords.map((kw, idx) => {
                const lit = progress >= ((idx + 1) / keywords.length) * 85;
                return (
                  <span
                    key={kw}
                    className={`rounded-full px-3 py-1 text-xs transition-all duration-300 ${
                      lit
                        ? "border border-rose-400/40 bg-rose-500/20 text-rose-100"
                        : "border border-white/10 bg-white/5 text-slate-500"
                    }`}
                  >
                    #{kw}
                  </span>
                );
              })}
            </div>
            <p className="mt-5 text-xs text-slate-400 font-mono-code">
              {progress < 100
                ? "正在装填专属烟花与纪念记忆..."
                : "装填完成，准备点亮夜空"}
            </p>
          </div>
        </div>
      ) : (
        <div className="relative z-10 flex h-full flex-col items-center justify-center px-5 pb-20 pt-14 text-center">
          <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-rose-400/30 bg-rose-500/15 px-3.5 py-1 text-xs font-medium text-rose-200 backdrop-blur-sm">
            <Sparkle size={14} weight="fill" />
            <span>To {config.recipient || "最特别的人"}</span>
          </div>

          <h1
            className={`${
              preview ? "text-2xl" : "text-3xl sm:text-4xl"
            } max-w-md font-bold tracking-tight text-white drop-shadow-[0_4px_24px_rgba(244,63,94,0.45)]`}
          >
            {config.headline || "生日快乐 · 岁岁皆欢愉"}
          </h1>

          {timer && (
            <div className="mt-5 w-full max-w-sm rounded-2xl border border-white/12 bg-black/45 px-4 py-3.5 backdrop-blur-md">
              <div className="text-xs text-slate-300">
                {config.dateLabel || "这是我们相识的第"}
              </div>
              <div className="mt-1.5 flex items-baseline justify-center gap-1.5 font-mono-code text-rose-200">
                <span className="text-2xl font-bold text-white">{timer.days}</span>
                <span className="text-xs text-slate-400">天</span>
                <span className="text-xl font-semibold text-white">
                  {String(timer.hours).padStart(2, "0")}
                </span>
                <span className="text-xs text-slate-400">时</span>
                <span className="text-xl font-semibold text-white">
                  {String(timer.minutes).padStart(2, "0")}
                </span>
                <span className="text-xs text-slate-400">分</span>
                <span className="text-xl font-semibold text-rose-400">
                  {String(timer.seconds).padStart(2, "0")}
                </span>
                <span className="text-xs text-slate-400">秒</span>
              </div>
            </div>
          )}

          <div className="mt-5 w-full max-w-sm space-y-2.5">
            {lines.slice(0, revealedLines).map((line, i) => (
              <p
                key={`${i}-${line}`}
                className="text-sm leading-relaxed text-slate-100/90 transition-opacity duration-700"
              >
                {line}
              </p>
            ))}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
            {config.photoUrl && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setPhotoOpen(true);
                }}
                className="inline-flex items-center gap-2 rounded-full bg-rose-500 px-5 py-2.5 text-xs font-semibold text-white shadow-lg shadow-rose-500/30 transition active:scale-[0.98] hover:bg-rose-400"
              >
                <ImageIcon size={16} weight="bold" />
                <span>点亮终章合照</span>
              </button>
            )}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setProgress(0);
                setStage("loading");
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/8 px-4 py-2 text-xs text-slate-200 backdrop-blur-sm transition hover:bg-white/15"
            >
              <ArrowClockwise size={14} />
              <span>重播开场</span>
            </button>
          </div>

          {config.sender && (
            <p className="mt-5 text-xs text-slate-400">—— {config.sender}</p>
          )}
          <p className="mt-3 text-[11px] text-slate-500">
            轻触夜空任意位置，绽放一朵专属烟花
          </p>
        </div>
      )}

      {photoOpen && config.photoUrl && (
        <div
          onClick={(e) => {
            e.stopPropagation();
            setPhotoOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-5 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-sm overflow-hidden rounded-2xl border border-white/15 bg-[#12141B] p-3"
          >
            <button
              type="button"
              onClick={() => setPhotoOpen(false)}
              className="absolute right-4 top-4 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80"
              aria-label="关闭合照"
            >
              <X size={16} />
            </button>
            <img
              src={config.photoUrl}
              alt="专属合照"
              className="max-h-[65dvh] w-full rounded-xl object-cover"
            />
            <div className="mt-3 px-1 pb-1 text-center">
              <p className="text-sm font-medium text-white">
                {config.headline}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                To {config.recipient} · From {config.sender || "你的专属代码"}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
