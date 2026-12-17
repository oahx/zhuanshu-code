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
  shape: "chrysanthemum" | "heart" | "willow";
  trail: [number, number][];
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  decay: number;
  hue: number;
  light: number;
  size: number;
  strobe: boolean;
  trail: [number, number][];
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
  const launchRef = useRef<
    ((x?: number, y?: number, forceHeart?: boolean) => void) | null
  >(null);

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

  useEffect(() => {
    if (stage !== "loading") return;
    let p = 0;
    const id = window.setInterval(() => {
      p = Math.min(100, p + Math.floor(Math.random() * 12) + 8);
      setProgress(p);
      if (p >= 100) {
        window.clearInterval(id);
        window.setTimeout(() => setStage("show"), 280);
      }
    }, 80);
    return () => window.clearInterval(id);
  }, [stage]);

  useEffect(() => {
    setTimer(formatDuration(config.startDate));
    const id = window.setInterval(() => {
      setTimer(formatDuration(config.startDate));
    }, 1000);
    return () => window.clearInterval(id);
  }, [config.startDate]);

  useEffect(() => {
    if (stage !== "show") return;
    setRevealedLines(0);
    if (lines.length === 0) return;
    let count = 0;
    const id = window.setInterval(() => {
      count += 1;
      setRevealedLines(count);
      if (count >= lines.length) window.clearInterval(id);
    }, 850);
    return () => window.clearInterval(id);
  }, [stage, lines]);

  // Cinema Fireworks Physics Engine (Trails + Heart Burst + Golden Willow)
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

    const stars = Array.from({ length: preview ? 45 : 95 }, () => ({
      x: Math.random(),
      y: Math.random() * 0.72,
      r: Math.random() * 1.4 + 0.4,
      p: Math.random() * Math.PI * 2,
    }));

    const rockets: Rocket[] = [];
    const sparks: Spark[] = [];
    const hues = [346, 358, 36, 22, 326, 198];

    const explode = (
      x: number,
      y: number,
      hue: number,
      shape: Rocket["shape"]
    ) => {
      if (shape === "heart") {
        const count = preview ? 48 : 84;
        for (let i = 0; i < count; i++) {
          const t = (Math.PI * 2 * i) / count;
          const hx = 16 * Math.pow(Math.sin(t), 3);
          const hy = -(
            13 * Math.cos(t) -
            5 * Math.cos(2 * t) -
            2 * Math.cos(3 * t) -
            Math.cos(4 * t)
          );
          const scale = preview ? 0.19 : 0.28;
          sparks.push({
            x,
            y,
            vx: hx * scale + (Math.random() - 0.5) * 0.35,
            vy: hy * scale + (Math.random() - 0.5) * 0.35,
            alpha: 1,
            decay: 0.011 + Math.random() * 0.008,
            hue: 344 + (Math.random() * 20 - 10),
            light: 74,
            size: 2.2,
            strobe: i % 3 === 0,
            trail: [],
          });
        }
        return;
      }

      const isWillow = shape === "willow";
      const count = preview ? 46 : isWillow ? 96 : 86;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.16;
        const speed = isWillow
          ? Math.random() * 4.2 + 1.6
          : Math.random() * 5.6 + 1.5;
        sparks.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          alpha: 1,
          decay: isWillow
            ? 0.0075 + Math.random() * 0.006
            : 0.012 + Math.random() * 0.01,
          hue: isWillow ? 38 + Math.random() * 14 : hue + (Math.random() * 28 - 14),
          light: isWillow ? 78 : 72,
          size: isWillow ? 1.8 : 2.1,
          strobe: Math.random() < 0.35,
          trail: [],
        });
      }
    };

    const launch = (tx?: number, ty?: number, forceHeart = false) => {
      const targetX = tx ?? width * (0.16 + Math.random() * 0.68);
      const targetY = ty ?? height * (0.14 + Math.random() * 0.34);
      const startX = width * 0.5 + (Math.random() - 0.5) * width * 0.38;
      const hue = hues[Math.floor(Math.random() * hues.length)];
      const roll = Math.random();
      const shape: Rocket["shape"] = forceHeart
        ? "heart"
        : roll < 0.34
          ? "heart"
          : roll < 0.65
            ? "willow"
            : "chrysanthemum";
      const steps = 26;
      rockets.push({
        x: startX,
        y: height + 8,
        vx: (targetX - startX) / steps,
        vy: (targetY - height) / steps,
        targetY,
        hue,
        shape,
        trail: [],
      });
    };

    launchRef.current = launch;
    launch(width * 0.28, height * 0.24, false);
    launch(width * 0.52, height * 0.22, true);
    launch(width * 0.74, height * 0.26, false);

    let tick = 0;
    let rafId = 0;

    const loop = () => {
      rafId = window.requestAnimationFrame(loop);
      tick += 1;

      // Soft night trail clear
      ctx.fillStyle = "rgba(6, 7, 13, 0.22)";
      ctx.fillRect(0, 0, width, height);

      // Subtle horizon glow
      const horizon = ctx.createLinearGradient(0, height * 0.74, 0, height);
      horizon.addColorStop(0, "rgba(244, 63, 94, 0)");
      horizon.addColorStop(1, "rgba(244, 63, 94, 0.08)");
      ctx.fillStyle = horizon;
      ctx.fillRect(0, height * 0.74, width, height * 0.26);

      // Twinkling background stars
      for (const st of stars) {
        const a = 0.16 + 0.48 * (0.5 + 0.5 * Math.sin(tick * 0.04 + st.p));
        ctx.fillStyle = `rgba(255, 248, 250, ${a})`;
        ctx.beginPath();
        ctx.arc(st.x * width, st.y * height, st.r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (tick % (preview ? 46 : 30) === 0) {
        launch();
      }

      ctx.globalCompositeOperation = "lighter";

      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.trail.push([r.x, r.y]);
        if (r.trail.length > 7) r.trail.shift();
        r.x += r.vx;
        r.y += r.vy;

        if (r.trail.length > 1) {
          ctx.beginPath();
          ctx.moveTo(r.trail[0][0], r.trail[0][1]);
          for (let k = 1; k < r.trail.length; k++) {
            ctx.lineTo(r.trail[k][0], r.trail[k][1]);
          }
          ctx.strokeStyle = `hsla(${r.hue}, 100%, 82%, 0.72)`;
          ctx.lineWidth = 2.2;
          ctx.stroke();
        }

        if (r.y <= r.targetY) {
          explode(r.x, r.y, r.hue, r.shape);
          rockets.splice(i, 1);
        }
      }

      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.trail.push([s.x, s.y]);
        if (s.trail.length > 6) s.trail.shift();

        s.vx *= 0.968;
        s.vy = s.vy * 0.968 + 0.052;
        s.x += s.vx;
        s.y += s.vy;
        s.alpha -= s.decay;

        if (s.alpha <= 0.02) {
          sparks.splice(i, 1);
          continue;
        }

        const flicker = s.strobe && tick % 4 === 0 ? 1.35 : 1;
        const a = Math.min(1, s.alpha * flicker);

        if (s.trail.length > 1) {
          ctx.beginPath();
          ctx.moveTo(s.trail[0][0], s.trail[0][1]);
          for (let k = 1; k < s.trail.length; k++) {
            ctx.lineTo(s.trail[k][0], s.trail[k][1]);
          }
          ctx.strokeStyle = `hsla(${s.hue}, 96%, ${s.light}%, ${a * 0.78})`;
          ctx.lineWidth = s.size;
          ctx.lineCap = "round";
          ctx.stroke();
        }

        ctx.fillStyle = `hsla(${s.hue}, 100%, 92%, ${a})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size * 0.75, 0, Math.PI * 2);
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
    launchRef.current(
      e.clientX - rect.left,
      e.clientY - rect.top,
      Math.random() < 0.55
    );
  };

  return (
    <div
      ref={containerRef}
      onClick={stage === "show" ? handleTapCanvas : undefined}
      className="relative h-full w-full overflow-hidden bg-[#06070D] text-slate-50 select-none"
    >
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

      {stage === "loading" ? (
        <div className="relative z-10 flex h-full flex-col items-center justify-center px-6">
          <div className="glass-luxe w-full max-w-sm rounded-3xl p-6">
            <div className="mb-3 flex items-center justify-between font-mono-code text-xs text-rose-200">
              <span>lighting://{config.recipient || "you"}.sky</span>
              <span>{progress}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-rose-500 via-pink-400 to-amber-300 transition-all duration-150"
                style={{ width: `${progress}%` }}
              />
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              {keywords.map((kw, idx) => {
                const lit = progress >= ((idx + 1) / keywords.length) * 84;
                return (
                  <span
                    key={kw}
                    className={`rounded-full px-3 py-1 text-xs transition-all duration-300 ${
                      lit
                        ? "border border-rose-300/50 bg-rose-500/25 text-white shadow-[0_0_16px_rgba(244,63,94,0.35)]"
                        : "border border-white/10 bg-white/5 text-slate-500"
                    }`}
                  >
                    #{kw}
                  </span>
                );
              })}
            </div>
            <p className="mt-5 text-xs text-slate-300/80 font-mono-code">
              {progress < 100
                ? "正在装填星光烟花与专属回忆..."
                : "准备就绪，即将点亮整片夜空"}
            </p>
          </div>
        </div>
      ) : (
        <div className="relative z-10 flex h-full flex-col items-center justify-end px-5 pb-20 pt-12 text-center">
          <div className="mb-auto mt-2">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-rose-300/35 bg-black/30 px-3.5 py-1 text-xs font-medium text-rose-100 backdrop-blur-md">
              <Sparkle size={13} weight="fill" className="text-amber-300" />
              <span>To {config.recipient || "最特别的人"}</span>
            </div>
            <h1
              className={`font-serif-editorial mt-3 max-w-md font-bold tracking-wide text-white drop-shadow-[0_4px_28px_rgba(244,63,94,0.75)] ${
                preview ? "text-2xl" : "text-3xl sm:text-5xl"
              }`}
            >
              {config.headline || "生日快乐 · 岁岁皆欢愉"}
            </h1>
          </div>

          <div className="w-full max-w-sm space-y-3">
            {timer && (
              <div className="rounded-2xl border border-white/12 bg-black/32 px-4 py-3 backdrop-blur-md">
                <div className="text-[11px] text-rose-200/80">
                  {config.dateLabel || "这是我们相识的第"}
                </div>
                <div className="mt-1 flex items-baseline justify-center gap-1.5 font-mono-code">
                  <span className="text-2xl font-bold text-white drop-shadow-[0_0_12px_rgba(255,255,255,0.4)]">
                    {timer.days}
                  </span>
                  <span className="text-xs text-slate-400">天</span>
                  <span className="text-xl font-semibold text-white">
                    {String(timer.hours).padStart(2, "0")}
                  </span>
                  <span className="text-xs text-slate-400">时</span>
                  <span className="text-xl font-semibold text-white">
                    {String(timer.minutes).padStart(2, "0")}
                  </span>
                  <span className="text-xs text-slate-400">分</span>
                  <span className="text-xl font-semibold text-amber-300">
                    {String(timer.seconds).padStart(2, "0")}
                  </span>
                  <span className="text-xs text-slate-400">秒</span>
                </div>
              </div>
            )}

            <div className="space-y-1.5 px-2">
              {lines.slice(0, revealedLines).map((line, i) => (
                <p
                  key={`${i}-${line}`}
                  className="text-sm leading-relaxed text-white/92 drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]"
                >
                  {line}
                </p>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
              {config.photoUrl && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setPhotoOpen(true);
                  }}
                  className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-rose-500 to-pink-500 px-5 py-2.5 text-xs font-semibold text-white shadow-lg shadow-rose-500/35 transition hover:brightness-110 active:scale-[0.98]"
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
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/35 px-4 py-2 text-xs text-slate-200 backdrop-blur-md transition hover:bg-white/12"
              >
                <ArrowClockwise size={14} />
                <span>重播烟花序幕</span>
              </button>
            </div>

            {config.sender && (
              <p className="text-xs text-rose-200/75">—— {config.sender}</p>
            )}
            <p className="text-[11px] text-slate-400/80">
              轻触夜空任意位置，绽放专属爱心与流金烟花
            </p>
          </div>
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
            className="glass-luxe relative w-full max-w-sm overflow-hidden rounded-3xl p-3"
          >
            <button
              type="button"
              onClick={() => setPhotoOpen(false)}
              className="absolute right-4 top-4 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-black/65 text-white hover:bg-black/85"
              aria-label="关闭合照"
            >
              <X size={16} />
            </button>
            <img
              src={config.photoUrl}
              alt="专属合照"
              className="max-h-[64dvh] w-full rounded-2xl object-cover"
            />
            <div className="mt-3 px-1 pb-1 text-center">
              <p className="font-serif-editorial text-base font-semibold text-white">
                {config.headline}
              </p>
              <p className="mt-1 text-xs text-rose-200/75">
                To {config.recipient} · From {config.sender || "专属代码"}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
