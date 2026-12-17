import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import {
  EnvelopeOpen,
  Gift,
  Images,
  Seal,
  Sparkle,
} from "@phosphor-icons/react";
import type { WorkConfig } from "../../shared/types";

interface Props {
  config: WorkConfig;
  preview?: boolean;
}

function ScratchCard({
  hint,
  secret,
}: {
  hint: string;
  secret: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const w = 320;
    const h = 112;
    canvas.width = w;
    canvas.height = h;

    // Draw metallic rose-silver foil
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, "#475569");
    grad.addColorStop(0.5, "#64748B");
    grad.addColorStop(1, "#334155");
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle shimmer stripes
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    for (let x = -20; x < w + 40; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 12, 0);
      ctx.lineTo(x - 16, h);
      ctx.lineTo(x - 28, h);
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = "#F8FAFC";
    ctx.font =
      '600 14px "PingFang SC", "Microsoft YaHei", system-ui, sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("滑动手指刮开银箔惊喜", w / 2, h / 2);
    setRevealed(false);
  }, [secret]);

  const scratchAt = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * canvas.width;
    const y = ((clientY - rect.top) / rect.height) * canvas.height;

    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath();
    ctx.arc(x, y, 22, 0, Math.PI * 2);
    ctx.fill();

    // Sample alpha to check if >42% scratched
    const img = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let cleared = 0;
    const total = canvas.width * canvas.height;
    for (let i = 3; i < img.length; i += 16) {
      if (img[i] === 0) cleared += 1;
    }
    if (cleared / (total / 4) > 0.42) {
      setRevealed(true);
    }
  };

  return (
    <div className="mt-5 rounded-2xl border border-rose-400/25 bg-[#16131A] p-4">
      <div className="mb-2.5 flex items-center justify-between text-xs text-rose-200">
        <span className="inline-flex items-center gap-1.5 font-medium">
          <Gift size={15} weight="fill" />
          <span>{hint}</span>
        </span>
        {revealed && (
          <span className="inline-flex items-center gap-1 text-[11px] text-amber-300">
            <Sparkle size={12} weight="fill" />
            已解锁
          </span>
        )}
      </div>

      <div className="relative h-28 w-full overflow-hidden rounded-xl border border-white/10 bg-gradient-to-br from-rose-500/20 via-[#1C141A] to-amber-500/15">
        <div className="flex h-full items-center justify-center px-4 text-center text-sm font-semibold leading-relaxed text-amber-100">
          {secret}
        </div>
        {!revealed && (
          <canvas
            ref={canvasRef}
            onPointerDown={(e) => {
              drawingRef.current = true;
              e.currentTarget.setPointerCapture(e.pointerId);
              scratchAt(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (drawingRef.current) scratchAt(e.clientX, e.clientY);
            }}
            onPointerUp={() => {
              drawingRef.current = false;
            }}
            className="absolute inset-0 h-full w-full touch-none cursor-crosshair"
          />
        )}
      </div>
    </div>
  );
}

export function EnvelopeTemplate({ config, preview = false }: Props) {
  const [opened, setOpened] = useState(preview);
  const gallery = config.galleryUrls || [];

  return (
    <div className="relative h-full w-full overflow-y-auto bg-[#0B0C10] px-5 pb-28 pt-12">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_50%_15%,rgba(244,63,94,0.18),transparent_55%)]" />

      {!opened ? (
        <div className="relative z-10 flex min-h-[75dvh] flex-col items-center justify-center">
          <motion.div
            whileHover={{ y: -4 }}
            className="relative w-full max-w-sm overflow-hidden rounded-2xl border border-rose-300/25 bg-gradient-to-b from-[#1B1217] to-[#120F14] p-7 text-center shadow-2xl shadow-rose-950/50"
          >
            {/* Envelope flap accent line */}
            <div className="mx-auto mb-5 h-px w-24 bg-gradient-to-r from-transparent via-rose-400/60 to-transparent" />
            <p className="font-mono-code text-[11px] tracking-[0.2em] text-rose-300/80 uppercase">
              PRIVATE LETTER · VIP EDITION
            </p>
            <h1 className="mt-3 text-2xl font-bold text-white">
              {config.headline || "一封跨越四季的手写信"}
            </h1>
            <p className="mt-2 text-sm text-slate-300">
              收信人：{config.recipient || "亲爱的你"}
            </p>

            <button
              type="button"
              onClick={() => setOpened(true)}
              className="group mx-auto mt-8 flex h-24 w-24 flex-col items-center justify-center rounded-full border-2 border-rose-300/50 bg-gradient-to-br from-rose-500 to-rose-700 text-white shadow-xl shadow-rose-600/40 transition hover:scale-105 active:scale-95"
            >
              <Seal size={30} weight="fill" />
              <span className="mt-1 text-[11px] font-semibold">轻触拆封</span>
            </button>

            <p className="mt-6 text-xs text-slate-400">
              寄信人：{config.sender || "一直惦记你的人"}
            </p>
          </motion.div>
        </div>
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="relative z-10 mx-auto w-full max-w-md"
        >
          {/* Letter Paper */}
          <div className="rounded-2xl border border-white/12 bg-[#13141B]/95 p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
              <div className="inline-flex items-center gap-2 text-xs font-medium text-rose-300">
                <EnvelopeOpen size={16} weight="fill" />
                <span>{config.headline || "专属手写信"}</span>
              </div>
              <span className="font-mono-code text-[11px] text-slate-500">
                To {config.recipient}
              </span>
            </div>

            <h2 className="text-base font-semibold text-rose-100">
              {config.letterTitle || "展信佳："}
            </h2>

            <div className="mt-3 space-y-3 whitespace-pre-line text-sm leading-7 text-slate-200">
              {config.letterBody}
            </div>

            <div className="mt-6 text-right text-xs font-medium text-rose-200">
              —— {config.sender || "专属署名"}
            </div>
          </div>

          {/* Interactive Scratch Card */}
          <ScratchCard
            hint={config.scratchHint || "用手指刮开下方银箔，领取隐藏彩蛋"}
            secret={
              config.scratchSecret || "【终极愿望券】随时兑换一次浪漫约会"
            }
          />

          {/* Photo Memory Gallery */}
          <div className="mt-5 rounded-2xl border border-white/10 bg-[#13141B]/90 p-4">
            <div className="mb-3 flex items-center gap-2 text-xs font-medium text-slate-200">
              <Images size={16} className="text-rose-400" />
              <span>专属回忆相册</span>
            </div>
            {gallery.length > 0 ? (
              <div className="grid grid-cols-2 gap-2.5">
                {gallery.map((url, idx) => (
                  <img
                    key={`${idx}-${url}`}
                    src={url}
                    alt={`回忆照片 ${idx + 1}`}
                    className="aspect-[4/5] w-full rounded-xl border border-white/10 object-cover"
                  />
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-white/12 bg-white/[0.02] px-4 py-6 text-center text-xs text-slate-400">
                制作时在左侧上传 1~4 张合照，将在这里以双列精致画廊呈现
              </div>
            )}
          </div>
        </motion.div>
      )}
    </div>
  );
}
