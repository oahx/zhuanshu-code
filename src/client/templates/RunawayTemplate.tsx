import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import { CheckCircle, Heart, SealCheck, Sparkle } from "@phosphor-icons/react";
import type { WorkConfig } from "../../shared/types";

interface Props {
  config: WorkConfig;
  preview?: boolean;
}

export function RunawayTemplate({ config, preview = false }: Props) {
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [dodges, setDodges] = useState(0);
  const [accepted, setAccepted] = useState(false);
  const [rejectPos, setRejectPos] = useState<{ x: number; y: number } | null>(
    null
  );

  const pleas = useMemo(
    () =>
      (
        config.rejectPleas ||
        "真的不再考虑一下嘛？\n奶茶永远给你买全糖！\n点不到拒绝的，快同意吧！"
      )
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
    [config.rejectPleas]
  );

  const dodgeReject = () => {
    const box = boxRef.current;
    if (!box) return;
    const w = box.clientWidth;
    const h = box.clientHeight;
    const padX = 28;
    const padTop = 90;
    const padBottom = 150;
    const maxX = Math.max(padX + 20, w - 130);
    const maxY = Math.max(padTop + 20, h - padBottom);
    const nextX = padX + Math.random() * (maxX - padX);
    const nextY = padTop + Math.random() * (maxY - padTop);
    setRejectPos({ x: nextX, y: nextY });
    setDodges((d) => d + 1);
  };

  // Confetti celebration on accept
  useEffect(() => {
    if (!accepted) return;
    const box = boxRef.current;
    const canvas = canvasRef.current;
    if (!box || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const w = box.clientWidth || 390;
    const h = box.clientHeight || 720;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const colors = ["#F43F5E", "#FB7185", "#FBBF24", "#FFF1F2", "#38BDF8"];
    const pieces = Array.from({ length: preview ? 55 : 110 }, () => ({
      x: w * 0.5,
      y: h * 0.45,
      vx: (Math.random() - 0.5) * 11,
      vy: Math.random() * -11 - 3,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.25,
      w: Math.random() * 7 + 4,
      h: Math.random() * 4 + 3,
      color: colors[Math.floor(Math.random() * colors.length)],
    }));

    let rafId = 0;
    const tick = () => {
      rafId = window.requestAnimationFrame(tick);
      ctx.clearRect(0, 0, w, h);
      let alive = 0;
      for (const p of pieces) {
        p.vy += 0.24;
        p.vx *= 0.99;
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vrot;
        if (p.y < h + 30) alive += 1;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }
      if (alive === 0) window.cancelAnimationFrame(rafId);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [accepted, preview]);

  const acceptScale = Math.min(1.42, 1 + dodges * 0.09);
  const rejectScale = Math.max(0.68, 1 - dodges * 0.06);
  const currentPlea =
    dodges > 0 ? pleas[(dodges - 1) % pleas.length] : config.subtitle;

  return (
    <div
      ref={boxRef}
      className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-[#0B0C10] px-5 pb-20 pt-12"
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_20%,rgba(244,63,94,0.2),transparent_58%)]" />
      <canvas
        ref={canvasRef}
        className="pointer-events-none absolute inset-0 z-30 h-full w-full"
      />

      {!accepted ? (
        <div className="relative z-10 w-full max-w-sm rounded-2xl border border-white/12 bg-[#12141B]/90 p-6 text-center shadow-2xl backdrop-blur-xl">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-rose-400/30 bg-rose-500/15 text-rose-400 animate-float-gentle">
            <Heart size={28} weight="fill" />
          </div>

          <p className="text-xs font-medium text-rose-300">
            专属申请 · To {config.recipient || "你"}
          </p>
          <h1 className="mt-2.5 text-xl font-bold leading-snug text-white sm:text-2xl">
            {config.headline || "可以做我的恋人吗？"}
          </h1>
          <p className="mt-3 min-h-[2.5rem] text-sm leading-relaxed text-slate-300">
            {currentPlea || "认真考虑一下嘛"}
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <motion.button
              type="button"
              animate={{ scale: acceptScale }}
              transition={{ type: "spring", stiffness: 260, damping: 18 }}
              onClick={() => setAccepted(true)}
              className="inline-flex items-center gap-2 rounded-full bg-rose-500 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-rose-500/35 transition hover:bg-rose-400 active:scale-95"
            >
              <CheckCircle size={18} weight="fill" />
              <span>{config.acceptText || "当然愿意"}</span>
            </motion.button>

            {!rejectPos && (
              <button
                type="button"
                onMouseEnter={dodgeReject}
                onClick={dodgeReject}
                className="rounded-full border border-white/15 bg-white/6 px-5 py-3 text-sm font-medium text-slate-300 transition hover:bg-white/10"
              >
                {config.rejectText || "再想想"}
              </button>
            )}
          </div>
        </div>
      ) : (
        <motion.div
          initial={{ opacity: 0, scale: 0.88, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 240, damping: 20 }}
          className="relative z-20 w-full max-w-sm rounded-2xl border border-rose-400/40 bg-[#141118]/95 p-6 text-center shadow-2xl shadow-rose-950/50"
        >
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-rose-500/20 text-rose-400">
            <SealCheck size={28} weight="fill" />
          </div>
          <div className="inline-flex items-center gap-1 rounded-full border border-rose-400/30 bg-rose-500/10 px-3 py-0.5 text-[11px] font-mono-code text-rose-200">
            <Sparkle size={12} weight="fill" />
            <span>OFFICIAL AGREEMENT</span>
          </div>
          <h2 className="mt-3 text-2xl font-bold text-white">
            {config.successTitle || "专属协议 · 正式生效"}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-200">
            {config.successBody || "从这一刻起，请多多指教！"}
          </p>

          {config.photoUrl && (
            <img
              src={config.photoUrl}
              alt="纪念照片"
              className="mt-4 max-h-48 w-full rounded-xl object-cover border border-white/10"
            />
          )}

          <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4 text-xs text-slate-400">
            <span>甲方：{config.sender || "申请人"}</span>
            <span>乙方：{config.recipient || "收信人"}</span>
          </div>
          <p className="mt-2 font-mono-code text-[11px] text-rose-300/80">
            签署时间：{new Date().toLocaleDateString("zh-CN")} · 永久有效
          </p>
        </motion.div>
      )}

      {/* Dodging reject button floating anywhere inside safe bounds */}
      {!accepted && rejectPos && (
        <motion.button
          type="button"
          animate={{
            left: rejectPos.x,
            top: rejectPos.y,
            scale: rejectScale,
          }}
          transition={{ type: "spring", stiffness: 360, damping: 24 }}
          onMouseEnter={dodgeReject}
          onClick={dodgeReject}
          className="absolute z-30 rounded-full border border-white/15 bg-[#181B24]/90 px-4 py-2 text-xs font-medium text-slate-300 shadow-lg backdrop-blur-md"
        >
          {config.rejectText || "再想想"}
        </motion.button>
      )}
    </div>
  );
}
