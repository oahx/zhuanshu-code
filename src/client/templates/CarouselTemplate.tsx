import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Heart,
  Pause,
  Play,
} from "@phosphor-icons/react";
import type { WorkConfig } from "../../shared/types";
import { AmbientCanvas } from "../components/AmbientCanvas";

interface Props {
  config: WorkConfig;
  preview?: boolean;
}

const FALLBACK_GRADIENTS = [
  "from-rose-600/45 via-amber-500/20 to-[#151218]",
  "from-pink-600/40 via-rose-500/20 to-[#141219]",
  "from-amber-500/35 via-rose-600/20 to-[#151217]",
  "from-sky-500/30 via-rose-500/25 to-[#12151C]",
];

export function CarouselTemplate({ config }: Props) {
  const captions = useMemo(
    () =>
      (
        config.photoCaptions ||
        "那一天的晚风特别温柔\n镜头定格了最快乐的时刻\n和你并肩走着的时候一切都安静下来"
      )
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
    [config.photoCaptions]
  );

  const gallery = config.galleryUrls || [];
  const slideCount = Math.max(gallery.length, captions.length, 1);

  const [idx, setIdx] = useState(0);
  const [playing, setPlaying] = useState(true);

  const safeIdx = idx % slideCount;

  useEffect(() => {
    if (!playing || slideCount <= 1) return;
    const id = window.setInterval(() => {
      setIdx((prev) => (prev + 1) % slideCount);
    }, 3800);
    return () => window.clearInterval(id);
  }, [playing, slideCount]);

  const currentImg = gallery[safeIdx];
  const currentCaption =
    captions[safeIdx] || captions[0] || "每一帧都是值得珍藏的心动瞬间";

  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-[#180C14] via-[#0F0A10] to-[#07070B] px-5 pb-20 pt-10 select-none">
      {/* Warm cinema bokeh orbs */}
      <AmbientCanvas kind="bokeh" density={32} />
      <div className="pointer-events-none absolute -left-16 top-16 h-56 w-56 rounded-full bg-rose-500/22 blur-3xl" />
      <div className="pointer-events-none absolute -right-12 bottom-24 h-56 w-56 rounded-full bg-amber-400/16 blur-3xl" />

      <div className="relative z-10 w-full max-w-sm">
        <div className="text-center">
          <p className="font-mono-code text-[10px] tracking-[0.22em] text-rose-300/80 uppercase">
            {config.subtitle || "POLAROID MEMORY ARCHIVE"}
          </p>
          <h1 className="mt-1.5 text-xl font-bold text-white sm:text-2xl">
            {config.headline || "2026 · 心动瞬间放映厅"}
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            {config.recipient || "我们一起走过的时光"}
          </p>
        </div>

        {/* Polaroid Frame Carousel */}
        <div className="mt-5">
          <AnimatePresence mode="wait">
            <motion.div
              key={safeIdx}
              initial={{ opacity: 0, x: 24, rotate: 1.5 }}
              animate={{ opacity: 1, x: 0, rotate: safeIdx % 2 === 0 ? -1 : 1 }}
              exit={{ opacity: 0, x: -24, rotate: -1.5 }}
              transition={{ type: "spring", stiffness: 250, damping: 24 }}
              className="overflow-hidden rounded-2xl border border-white/15 bg-[#F8FAFC] p-3 pb-4 text-zinc-900 shadow-2xl"
            >
              <div className="relative aspect-[4/4.3] w-full overflow-hidden rounded-xl bg-[#12141B]">
                {currentImg ? (
                  <img
                    src={currentImg}
                    alt={`回忆照片 ${safeIdx + 1}`}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div
                    className={`flex h-full w-full flex-col items-center justify-center bg-gradient-to-br p-6 text-center text-white ${
                      FALLBACK_GRADIENTS[safeIdx % FALLBACK_GRADIENTS.length]
                    }`}
                  >
                    <Camera size={32} className="mb-3 text-rose-200/80" />
                    <p className="font-mono-code text-[11px] text-rose-200/80">
                      FRAME #{String(safeIdx + 1).padStart(2, "0")}
                    </p>
                    <p className="mt-2 text-xs text-slate-200">
                      在制作页上传合照后，这里将展示你们的高清拍立得大片
                    </p>
                  </div>
                )}
              </div>

              <div className="mt-3.5 px-1">
                <p className="min-h-[2.6rem] text-sm font-medium leading-snug text-zinc-800">
                  {currentCaption}
                </p>
                <div className="mt-2 flex items-center justify-between text-[11px] text-zinc-500">
                  <span className="inline-flex items-center gap-1 font-medium text-rose-600">
                    <Heart size={12} weight="fill" />
                    <span>{config.sender || "专属记忆"}</span>
                  </span>
                  <span className="font-mono-code">
                    {String(safeIdx + 1).padStart(2, "0")} /{" "}
                    {String(slideCount).padStart(2, "0")}
                  </span>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Dots & Playback controls */}
        <div className="mt-5 flex items-center justify-between px-2">
          <div className="flex items-center gap-1.5">
            {Array.from({ length: slideCount }).map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setIdx(i)}
                className={`h-1.5 rounded-full transition-all ${
                  i === safeIdx ? "w-6 bg-rose-500" : "w-1.5 bg-white/25"
                }`}
                aria-label={`切换到第 ${i + 1} 张`}
              />
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setIdx((p) => (p - 1 + slideCount) % slideCount)}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/6 text-slate-200 hover:bg-white/12"
              aria-label="上一张"
            >
              <ArrowLeft size={14} />
            </button>
            <button
              type="button"
              onClick={() => setPlaying((v) => !v)}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/6 text-slate-200 hover:bg-white/12"
              aria-label={playing ? "暂停轮播" : "自动轮播"}
            >
              {playing ? <Pause size={14} /> : <Play size={14} />}
            </button>
            <button
              type="button"
              onClick={() => setIdx((p) => (p + 1) % slideCount)}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/6 text-slate-200 hover:bg-white/12"
              aria-label="下一张"
            >
              <ArrowRight size={14} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
