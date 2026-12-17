import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Heart, Sparkle, X } from "@phosphor-icons/react";
import type { WorkConfig } from "../../shared/types";

interface Props {
  config: WorkConfig;
  preview?: boolean;
  onRequestMusicStart?: () => void;
  replayToken?: number;
}

const CARD_THEMES = [
  "bg-[#FFE4EF] border-[#FBCFE8] text-[#831843]",
  "bg-[#FEF3C7] border-[#FDE68A] text-[#78350F]",
  "bg-[#E0F2FE] border-[#BAE6FD] text-[#0C4A6E]",
  "bg-[#EDE9FE] border-[#DDD6FE] text-[#4C1D95]",
  "bg-[#DCFCE7] border-[#BBF7D0] text-[#14532D]",
  "bg-[#FFEDD5] border-[#FED7AA] text-[#7C2D12]",
];

export function HeartPopupsTemplate({
  config,
  preview = false,
  onRequestMusicStart,
  replayToken = 0,
}: Props) {
  const messages = useMemo(
    () =>
      (
        config.popupMessages ||
        "愿你永远眼里有光\n平安喜乐，万事胜意\n今天你是全世界最闪亮的主角"
      )
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
    [config.popupMessages]
  );

  const totalCards = preview ? 26 : 38;
  const [revealedCount, setRevealedCount] = useState(preview ? totalCards : 0);
  const [openedCard, setOpenedCard] = useState<{
    text: string;
    index: number;
    theme: string;
  } | null>(null);
  const [musicPrompted, setMusicPrompted] = useState(false);

  // Build exact heart-contour card slots (outer + inner layered rim)
  const slots = useMemo(() => {
    const arr: {
      id: number;
      leftPct: number;
      topPct: number;
      text: string;
      theme: string;
      zIndex: number;
    }[] = [];

    for (let i = 0; i < totalCards; i++) {
      const t = (i / totalCards) * Math.PI * 2;
      const layerScale = i % 2 === 0 ? 1.04 : 0.92;
      const hx = 16 * Math.pow(Math.sin(t), 3) * layerScale;
      const hy =
        -(
          13 * Math.cos(t) -
          5 * Math.cos(2 * t) -
          2 * Math.cos(3 * t) -
          Math.cos(4 * t)
        ) * layerScale;

      // Map parametric heart coordinates cleanly with breathing room around center title
      const leftPct = 50 + hx * (preview ? 2.2 : 2.32);
      const topPct = 50 + hy * (preview ? 1.88 : 1.82);

      arr.push({
        id: i,
        leftPct,
        topPct,
        text: messages[i % messages.length] || "天天开心，万事胜意",
        theme: CARD_THEMES[i % CARD_THEMES.length],
        zIndex: i + 10,
      });
    }
    return arr;
  }, [totalCards, messages, preview]);

  useEffect(() => {
    if (preview) {
      setRevealedCount(totalCards);
      return;
    }
    setRevealedCount(0);
    setOpenedCard(null);
    let n = 0;
    const id = window.setInterval(() => {
      n += 1;
      setRevealedCount(n);
      if (n >= totalCards) window.clearInterval(id);
    }, 32);
    return () => window.clearInterval(id);
  }, [totalCards, preview, replayToken]);

  const handleOpenCard = (slot: (typeof slots)[number]) => {
    if (!musicPrompted) {
      setMusicPrompted(true);
      onRequestMusicStart?.();
    }
    setOpenedCard({
      text: slot.text,
      index: slot.id + 1,
      theme: slot.theme,
    });
  };

  return (
    <div
      style={{
        background:
          "linear-gradient(155deg, #f8b9d8 0%, #fbd8d4 45%, #fdf2c6 100%)",
      }}
      className="relative h-full w-full overflow-hidden select-none"
    >
      {/* Subtle radiant soft glow behind the heart center */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_48%,rgba(255,255,255,0.65),transparent_52%)]" />

      {/* Center Romantic Calligraphy Inside the Heart Hollow */}
      <div className="pointer-events-none absolute left-1/2 top-[48%] z-[60] -translate-x-1/2 -translate-y-1/2 text-center">
        <h1
          className={`font-serif-editorial font-bold tracking-wider text-[#D93860] drop-shadow-[0_2px_12px_rgba(255,255,255,0.9)] ${
            preview ? "text-xl" : "text-3xl sm:text-4xl"
          }`}
        >
          {config.headline || "生日快乐"}
        </h1>
        <p
          className={`font-serif-editorial italic mt-0.5 font-medium text-[#E05678]/90 ${
            preview ? "text-xs" : "text-sm sm:text-base"
          }`}
        >
          {config.subtitle || "Happy Birthday"}
        </p>
        {config.recipient && (
          <p className="mt-1 text-[11px] font-medium text-[#9D3A57]/80">
            To {config.recipient}
          </p>
        )}
      </div>

      {/* Layered Heart-Contour Pastel Mini-Popup Wall */}
      <div className="relative h-full w-full">
        {slots.slice(0, revealedCount).map((slot) => (
          <motion.button
            key={slot.id}
            type="button"
            initial={{ opacity: 0, scale: 0.45, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            whileHover={{ scale: 1.12, zIndex: 90 }}
            whileTap={{ scale: 0.96 }}
            transition={{ type: "spring", stiffness: 320, damping: 22 }}
            onClick={() => handleOpenCard(slot)}
            style={{
              left: `${slot.leftPct}%`,
              top: `${slot.topPct}%`,
              zIndex: slot.zIndex,
            }}
            className={`absolute -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-lg border shadow-[0_6px_16px_rgba(180,90,120,0.16)] transition-shadow hover:shadow-xl ${
              preview ? "w-[74px] px-1.5 py-1" : "w-[96px] sm:w-[116px] px-2 py-1.5"
            } ${slot.theme}`}
          >
            <div className="mb-0.5 flex items-center gap-1 opacity-70">
              <span className="h-1.5 w-1.5 rounded-full bg-rose-400" />
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
              <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
            </div>
            <p
              className={`line-clamp-2 text-left font-medium leading-tight ${
                preview ? "text-[8px]" : "text-[10px] sm:text-[11px]"
              }`}
            >
              {slot.text}
            </p>
          </motion.button>
        ))}
      </div>

      {/* Bottom Delicate Hint */}
      <div className="pointer-events-none absolute inset-x-0 bottom-7 z-[70] text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/55 px-4 py-1.5 text-xs font-medium text-[#8C3B56] shadow-sm backdrop-blur-sm">
          <Sparkle size={13} weight="fill" className="text-rose-500" />
          <span>{config.coverPrompt || "轻点一张卡片，拆开一份祝福"}</span>
        </span>
      </div>

      {/* Zoomed Opened Blessing Card Modal */}
      <AnimatePresence>
        {openedCard && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpenedCard(null)}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/35 p-6 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.78, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.85 }}
              transition={{ type: "spring", stiffness: 280, damping: 20 }}
              onClick={(e) => e.stopPropagation()}
              className={`relative w-full max-w-xs rounded-2xl border-2 p-6 text-center shadow-2xl ${openedCard.theme}`}
            >
              <button
                type="button"
                onClick={() => setOpenedCard(null)}
                aria-label="关闭祝福卡片"
                className="absolute right-3 top-3 flex h-7 w-7 items-center justify-center rounded-full bg-black/8 hover:bg-black/15"
              >
                <X size={14} weight="bold" />
              </button>

              <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-white/75 text-rose-500 shadow-sm">
                <Heart size={20} weight="fill" />
              </div>
              <p className="font-mono-code text-[10px] tracking-widest opacity-65 uppercase">
                WISH CARD #{String(openedCard.index).padStart(2, "0")}
              </p>
              <p className="font-serif-editorial mt-3 text-lg font-bold leading-relaxed">
                {openedCard.text}
              </p>
              {config.sender && (
                <p className="mt-4 text-xs opacity-75">—— {config.sender}</p>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
