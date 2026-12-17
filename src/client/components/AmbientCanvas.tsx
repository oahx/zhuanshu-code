import { useEffect, useRef } from "react";

export type AmbientKind = "stardust" | "petals" | "hearts" | "bokeh" | "gold";

interface Props {
  kind: AmbientKind;
  density?: number;
  interactive?: boolean;
  className?: string;
}

interface FloatingItem {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vrot: number;
  alpha: number;
  hue: number;
  phase: number;
}

interface BurstSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  hue: number;
}

function drawMiniHeart(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  rot: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  const s = size * 0.6;
  ctx.moveTo(0, s * 0.4);
  ctx.bezierCurveTo(-s * 1.4, -s * 0.6, -s * 0.8, -s * 1.8, 0, -s * 0.85);
  ctx.bezierCurveTo(s * 0.8, -s * 1.8, s * 1.4, -s * 0.6, 0, s * 0.4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawPetal(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  rot: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  ctx.ellipse(0, 0, size * 0.9, size * 0.46, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function AmbientCanvas({
  kind,
  density = 46,
  interactive = true,
  className = "",
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const burstsRef = useRef<BurstSpark[]>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const parent = canvas.parentElement;
    let width = parent?.clientWidth || window.innerWidth;
    let height = parent?.clientHeight || window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = parent?.clientWidth || window.innerWidth;
      height = parent?.clientHeight || window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    if (parent) ro.observe(parent);

    const items: FloatingItem[] = Array.from({ length: density }, () => {
      const falling = kind === "petals";
      const rising = kind === "hearts" || kind === "gold" || kind === "stardust";
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * (falling ? 0.9 : 0.4),
        vy: falling
          ? 0.55 + Math.random() * 0.95
          : rising
            ? -(0.22 + Math.random() * 0.65)
            : (Math.random() - 0.5) * 0.35,
        size:
          kind === "bokeh"
            ? 14 + Math.random() * 34
            : kind === "petals"
              ? 4.5 + Math.random() * 5.5
              : kind === "hearts"
                ? 5 + Math.random() * 6
                : 1.2 + Math.random() * 2.4,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.03,
        alpha:
          kind === "bokeh"
            ? 0.08 + Math.random() * 0.14
            : 0.32 + Math.random() * 0.58,
        hue:
          kind === "gold"
            ? 34 + Math.random() * 22
            : kind === "petals"
              ? 340 + Math.random() * 18
              : kind === "bokeh"
                ? Math.random() < 0.65
                  ? 344 + Math.random() * 16
                  : 36 + Math.random() * 16
                : 340 + Math.random() * 36,
        phase: Math.random() * Math.PI * 2,
      };
    });

    const onPointerDown = (e: PointerEvent) => {
      if (!interactive) return;
      const rect = canvas.getBoundingClientRect();
      const bx = e.clientX - rect.left;
      const by = e.clientY - rect.top;
      for (let i = 0; i < 18; i++) {
        const angle = (Math.PI * 2 * i) / 18 + Math.random() * 0.3;
        const speed = 1.4 + Math.random() * 3.4;
        burstsRef.current.push({
          x: bx,
          y: by,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 1.8 + Math.random() * 2.4,
          alpha: 1,
          hue: kind === "gold" ? 38 + Math.random() * 18 : 342 + Math.random() * 26,
        });
      }
    };

    if (interactive && parent) {
      parent.addEventListener("pointerdown", onPointerDown);
    }

    let t = 0;
    let rafId = 0;
    const render = () => {
      rafId = window.requestAnimationFrame(render);
      t += 0.025;
      ctx.clearRect(0, 0, width, height);

      for (const it of items) {
        it.x += it.vx + Math.sin(t + it.phase) * (kind === "petals" ? 0.55 : 0.18);
        it.y += it.vy;
        it.rot += it.vrot;

        if (it.y < -40) {
          it.y = height + 30;
          it.x = Math.random() * width;
        } else if (it.y > height + 40) {
          it.y = -30;
          it.x = Math.random() * width;
        }
        if (it.x < -40) it.x = width + 30;
        if (it.x > width + 40) it.x = -30;

        const twinkle =
          kind === "stardust" || kind === "gold"
            ? 0.55 + 0.45 * Math.sin(t * 1.9 + it.phase)
            : 1;
        const a = it.alpha * twinkle;

        if (kind === "bokeh") {
          const g = ctx.createRadialGradient(it.x, it.y, 0, it.x, it.y, it.size);
          g.addColorStop(0, `hsla(${it.hue}, 92%, 75%, ${a})`);
          g.addColorStop(1, `hsla(${it.hue}, 92%, 75%, 0)`);
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(it.x, it.y, it.size, 0, Math.PI * 2);
          ctx.fill();
        } else if (kind === "hearts") {
          ctx.fillStyle = `hsla(${it.hue}, 94%, 74%, ${a})`;
          drawMiniHeart(ctx, it.x, it.y, it.size, it.rot * 0.25);
        } else if (kind === "petals") {
          ctx.fillStyle = `hsla(${it.hue}, 92%, 82%, ${a})`;
          drawPetal(ctx, it.x, it.y, it.size, it.rot);
        } else {
          ctx.fillStyle = `hsla(${it.hue}, 95%, 84%, ${a})`;
          ctx.beginPath();
          ctx.arc(it.x, it.y, it.size, 0, Math.PI * 2);
          ctx.fill();
          if (it.size > 2.2) {
            ctx.fillStyle = `hsla(${it.hue}, 95%, 84%, ${a * 0.25})`;
            ctx.beginPath();
            ctx.arc(it.x, it.y, it.size * 3.1, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // Click/tap bursts
      const bursts = burstsRef.current;
      if (bursts.length > 0) {
        ctx.globalCompositeOperation = "lighter";
        for (let i = bursts.length - 1; i >= 0; i--) {
          const b = bursts[i];
          b.vx *= 0.96;
          b.vy = b.vy * 0.96 + 0.04;
          b.x += b.vx;
          b.y += b.vy;
          b.alpha -= 0.024;
          if (b.alpha <= 0.02) {
            bursts.splice(i, 1);
            continue;
          }
          ctx.fillStyle = `hsla(${b.hue}, 96%, 78%, ${b.alpha})`;
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalCompositeOperation = "source-over";
      }
    };

    rafId = window.requestAnimationFrame(render);
    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      if (interactive && parent) {
        parent.removeEventListener("pointerdown", onPointerDown);
      }
    };
  }, [kind, density, interactive]);

  return (
    <canvas
      ref={canvasRef}
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
    />
  );
}
