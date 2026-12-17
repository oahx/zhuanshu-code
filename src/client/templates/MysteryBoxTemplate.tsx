import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { ArrowClockwise, Gift, Sparkle, Trophy } from "@phosphor-icons/react";
import type { WorkConfig } from "../../shared/types";
import { AmbientCanvas } from "../components/AmbientCanvas";

interface Props {
  config: WorkConfig;
  preview?: boolean;
}

export function MysteryBoxTemplate({ config }: Props) {
  const [taps, setTaps] = useState(0);
  const [shakeSeq, setShakeSeq] = useState(0);

  const opened = taps >= 3;

  const handleTapBox = () => {
    setShakeSeq((s) => s + 1);
    setTaps((t) => Math.min(3, t + 1));
  };

  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center overflow-y-auto bg-gradient-to-b from-[#1B0C14] via-[#100912] to-[#08070B] px-5 pb-20 pt-12 text-center select-none">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(244,63,94,0.28),transparent_58%)]" />
      <AmbientCanvas kind="gold" density={48} />

      <div className="relative z-10 w-full max-w-sm">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/30 bg-rose-500/15 px-3.5 py-1 text-xs font-medium text-rose-200">
          <Sparkle size={13} weight="fill" />
          <span>To {config.recipient || "幸运鹅同学"}</span>
        </span>

        <h1 className="mt-3 text-2xl font-bold text-white">
          {config.headline || "叮咚！你有一份限定神秘盲盒"}
        </h1>

        <AnimatePresence mode="wait">
          {!opened ? (
            <motion.div
              key="closed-box"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 1.25 }}
              className="mt-6 flex flex-col items-center"
            >
              <p className="text-xs text-slate-300">
                {config.boxHint || "连点三次礼盒，解开丝带揭晓惊喜"}
              </p>

              {/* Interactive Tactile Gift Box */}
              <motion.button
                key={shakeSeq}
                type="button"
                onClick={handleTapBox}
                animate={
                  shakeSeq > 0
                    ? {
                        rotate: [0, -8 - taps * 3, 8 + taps * 3, -5, 5, 0],
                        scale: [1, 1.08, 0.96, 1.04, 1],
                      }
                    : { y: [0, -6, 0] }
                }
                transition={
                  shakeSeq > 0
                    ? { duration: 0.42 }
                    : { duration: 2.6, repeat: Infinity, ease: "easeInOut" }
                }
                className="relative mt-8 flex h-44 w-44 items-center justify-center rounded-3xl border-2 border-amber-300/45 bg-gradient-to-br from-rose-600 via-rose-500 to-rose-700 shadow-[0_20px_60px_rgba(244,63,94,0.45)]"
              >
                {/* Vertical & Horizontal Ribbon */}
                <div className="pointer-events-none absolute inset-y-0 left-1/2 w-6 -translate-x-1/2 bg-amber-300/85" />
                <div className="pointer-events-none absolute inset-x-0 top-1/2 h-6 -translate-y-1/2 bg-amber-300/85" />
                <div className="relative z-10 flex h-16 w-16 items-center justify-center rounded-full border-2 border-amber-200 bg-[#12141B] text-amber-300 shadow-lg">
                  <Gift size={32} weight="fill" />
                </div>
              </motion.button>

              {/* Progress dots */}
              <div className="mt-7 flex items-center gap-2">
                {[1, 2, 3].map((step) => (
                  <span
                    key={step}
                    className={`h-2.5 w-8 rounded-full transition-all ${
                      taps >= step ? "bg-rose-500" : "bg-white/15"
                    }`}
                  />
                ))}
              </div>
              <p className="mt-3 font-mono-code text-xs text-rose-200">
                点击礼盒拆箱 ({taps} / 3)
              </p>
            </motion.div>
          ) : (
            <motion.div
              key="opened-prize"
              initial={{ opacity: 0, scale: 0.82, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ type: "spring", stiffness: 240, damping: 18 }}
              className="mt-6 rounded-2xl border border-amber-300/40 bg-gradient-to-b from-[#1D1518] to-[#12141B] p-6 shadow-2xl shadow-rose-950/50"
            >
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-amber-400/20 text-amber-300">
                <Trophy size={26} weight="fill" />
              </div>
              <p className="font-mono-code text-[11px] tracking-[0.18em] text-amber-300 uppercase">
                SSR SURPRISE UNLOCKED
              </p>
              <p className="mt-3 whitespace-pre-line text-base font-semibold leading-relaxed text-white">
                {config.boxPrize || "恭喜拆开隐藏惊喜！"}
              </p>

              {config.photoUrl && (
                <img
                  src={config.photoUrl}
                  alt="盲盒惊喜配图"
                  className="mt-4 max-h-48 w-full rounded-xl border border-white/12 object-cover"
                />
              )}

              <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-3.5 text-xs text-slate-400">
                <span>From {config.sender || "神秘送礼人"}</span>
                <button
                  type="button"
                  onClick={() => setTaps(0)}
                  className="inline-flex items-center gap-1 text-rose-300 hover:text-rose-200"
                >
                  <ArrowClockwise size={13} />
                  <span>再拆一次</span>
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
