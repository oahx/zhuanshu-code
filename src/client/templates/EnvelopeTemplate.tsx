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
import { AmbientCanvas } from "../components/AmbientCanvas";

interface Props {
  config: WorkConfig;
  preview?: boolean;
}

function ScratchCard({ hint, secret }: { hint: string; secret: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const w = 340;
    const h = 116;
    canvas.width = w;
    canvas.height = h;

    // Rose-gold metallic foil gradient
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, "#D6B07A");
    grad.addColorStop(0.45, "#F2D7A8");
    grad.addColorStop(0.75, "#C79B63");
    grad.addColorStop(1, "#A67C46");
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = "rgba(255,255,255,0.22)";
    for (let x = -20; x < w + 40; x += 26) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 10, 0);
      ctx.lineTo(x - 18, h);
      ctx.lineTo(x - 28, h);
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = "#3F2610";
    ctx.font =
      '700 15px "PingFang SC", "Microsoft YaHei", system-ui, sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("滑动手指刮开鎏金彩蛋", w / 2, h / 2);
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
    ctx.arc(x, y, 24, 0, Math.PI * 2);
    ctx.fill();

    const img = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let cleared = 0;
    const total = canvas.width * canvas.height;
    for (let i = 3; i < img.length; i += 16) {
      if (img[i] === 0) cleared += 1;
    }
    if (cleared / (total / 4) > 0.4) {
      setRevealed(true);
    }
  };

  return (
    <div className="glass-luxe mt-5 rounded-3xl p-4">
      <div className="mb-2.5 flex items-center justify-between text-xs text-amber-200">
        <span className="inline-flex items-center gap-1.5 font-semibold">
          <Gift size={15} weight="fill" />
          <span>{hint}</span>
        </span>
        {revealed && (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 px-2.5 py-0.5 text-[11px] font-semibold text-amber-200">
            <Sparkle size={12} weight="fill" />
            彩蛋已解锁
          </span>
        )}
      </div>

      <div className="relative h-28 w-full overflow-hidden rounded-2xl border border-amber-300/30 bg-gradient-to-br from-[#2B151D] via-[#1B1016] to-[#281A10]">
        <div className="flex h-full items-center justify-center px-5 text-center text-sm font-bold leading-relaxed text-amber-100">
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
  const [phase, setPhase] = useState<"sealed" | "unfolding" | "opened">(
    preview ? "opened" : "sealed"
  );
  const gallery = config.galleryUrls || [];

  const handleBreakSeal = () => {
    if (phase !== "sealed") return;
    setPhase("unfolding");
    window.setTimeout(() => setPhase("opened"), 720);
  };

  return (
    <div className="relative h-full w-full overflow-y-auto bg-gradient-to-b from-[#170C12] via-[#0E0A0F] to-[#08070B] px-5 pb-28 pt-12">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_50%_20%,rgba(244,63,94,0.22),transparent_58%)]" />
      <AmbientCanvas kind="gold" density={preview ? 24 : 52} />

      {phase !== "opened" ? (
        <div className="relative z-10 flex min-h-[74dvh] flex-col items-center justify-center">
          <div className="relative w-full max-w-[340px]" style={{ perspective: 1000 }}>
            {/* 3D Luxury Velvet-Crimson Envelope Body */}
            <div className="relative overflow-hidden rounded-3xl border border-amber-200/35 bg-gradient-to-b from-[#2A141C] to-[#1A0D13] px-6 pb-8 pt-20 text-center shadow-[0_30px_80px_rgba(0,0,0,0.65)]">
              {/* Animated 3D Triangular Flap */}
              <motion.div
                animate={
                  phase === "unfolding"
                    ? { rotateX: -165, opacity: 0.4 }
                    : { rotateX: 0, opacity: 1 }
                }
                transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                style={{
                  transformOrigin: "top center",
                  clipPath: "polygon(0 0, 100% 0, 50% 100%)",
                }}
                className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-[#3E1D28] to-[#261119] shadow-lg"
              />

              <p className="relative z-10 font-mono-code text-[10px] tracking-[0.24em] text-amber-200/80 uppercase">
                PRIVATE SEALED LETTER
              </p>
              <h1 className="font-serif-editorial relative z-10 mt-3 text-2xl font-bold text-white">
                {config.headline || "一封跨越四季的手写信"}
              </h1>
              <p className="relative z-10 mt-2 text-sm text-rose-200/90">
                亲启：{config.recipient || "亲爱的你"}
              </p>

              {/* Glowing Wax Seal Button */}
              <div className="relative z-20 mx-auto mt-8 flex h-24 w-24 items-center justify-center">
                <span className="animate-ripple-ring pointer-events-none absolute inset-0 rounded-full border border-amber-300/60" />
                <button
                  type="button"
                  onClick={handleBreakSeal}
                  className="flex h-22 w-22 flex-col items-center justify-center rounded-full border-2 border-amber-200/70 bg-gradient-to-br from-rose-600 via-rose-700 to-rose-900 text-amber-100 shadow-[0_0_32px_rgba(244,63,94,0.6)] transition hover:scale-105 active:scale-95"
                >
                  <Seal size={30} weight="fill" />
                  <span className="mt-0.5 text-[11px] font-bold">拆启火漆</span>
                </button>
              </div>

              <p className="relative z-10 mt-6 text-xs text-amber-100/65">
                寄信人：{config.sender || "一直惦记你的人"}
              </p>
            </div>
          </div>
        </div>
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 36, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 mx-auto w-full max-w-md"
        >
          {/* Embossed Warm Ivory-Rose Letter Sheet */}
          <div className="rounded-3xl border border-amber-200/30 bg-gradient-to-b from-[#FFF9F5] to-[#FDF2EE] p-6 text-[#2C1820] shadow-[0_24px_60px_rgba(0,0,0,0.5)]">
            <div className="mb-4 flex items-center justify-between border-b border-rose-200/70 pb-3">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-rose-700">
                <EnvelopeOpen size={16} weight="fill" />
                <span>{config.headline || "专属手写信"}</span>
              </div>
              <span className="font-mono-code text-[11px] text-rose-900/50">
                To {config.recipient}
              </span>
            </div>

            <h2 className="font-serif-editorial text-lg font-bold text-rose-950">
              {config.letterTitle || "展信佳："}
            </h2>

            <div className="font-serif-editorial mt-3.5 space-y-3 whitespace-pre-line text-[15px] leading-8 text-[#3D222B]">
              {config.letterBody}
            </div>

            <div className="font-serif-editorial mt-6 text-right text-sm font-semibold text-rose-800">
              —— {config.sender || "专属署名"}
            </div>
          </div>

          <ScratchCard
            hint={config.scratchHint || "用手指刮开下方鎏金银箔，领取隐藏彩蛋"}
            secret={
              config.scratchSecret || "【终极愿望券】随时兑换一次浪漫约会"
            }
          />

          <div className="glass-luxe mt-5 rounded-3xl p-4">
            <div className="mb-3 flex items-center gap-2 text-xs font-semibold text-amber-100">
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
                    className="aspect-[4/5] w-full rounded-2xl border border-white/15 object-cover shadow-md"
                  />
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-white/15 bg-white/[0.03] px-4 py-6 text-center text-xs text-slate-300/75">
                制作时上传 1~4 张合照，将在这里以双列精致画廊呈现
              </div>
            )}
          </div>
        </motion.div>
      )}
    </div>
  );
}
