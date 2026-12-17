import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { ArrowClockwise, Eye, Heart, X } from "@phosphor-icons/react";
import type { WorkConfig } from "../../shared/types";

interface Props {
  config: WorkConfig;
  preview?: boolean;
}

interface PopupNode {
  id: number;
  text: string;
  xPct: number;
  yPct: number;
  rotate: number;
  tone: number;
}

const TONES = [
  "border-rose-400/35 bg-[#1D1117]/92 text-rose-50",
  "border-amber-300/30 bg-[#1B1612]/92 text-amber-50",
  "border-pink-400/30 bg-[#1B121A]/92 text-pink-50",
  "border-white/15 bg-[#141720]/92 text-slate-100",
];

export function PopupsTemplate({ config, preview = false }: Props) {
  const messages = useMemo(
    () =>
      (config.popupMessages || "记得按时吃饭\n今天也要开心\n降温了多穿点")
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 22),
    [config.popupMessages]
  );

  const [visibleNodes, setVisibleNodes] = useState<PopupNode[]>([]);
  const [runSeed, setRunSeed] = useState(0);
  const [cleared, setCleared] = useState(false);

  useEffect(() => {
    setVisibleNodes([]);
    setCleared(false);
    let idx = 0;

    const timer = window.setInterval(() => {
      if (idx >= messages.length) {
        window.clearInterval(timer);
        return;
      }
      const currentIdx = idx;
      idx += 1;
      // Deterministic spiral-ish scatter so cards cover the canvas naturally
      const cols = preview ? 2 : 3;
      const col = currentIdx % cols;
      const row = Math.floor(currentIdx / cols);
      const jitterX = ((currentIdx * 37 + runSeed * 13) % 18) - 9;
      const jitterY = ((currentIdx * 29 + runSeed * 17) % 12) - 6;

      const xPct = Math.min(
        preview ? 54 : 66,
        Math.max(4, (col / cols) * 68 + 6 + jitterX)
      );
      const yPct = Math.min(
        76,
        Math.max(8, ((row * 13.5) % 68) + 8 + jitterY)
      );

      setVisibleNodes((prev) => [
        ...prev,
        {
          id: currentIdx + runSeed * 100,
          text: messages[currentIdx],
          xPct,
          yPct,
          rotate: ((currentIdx * 7) % 9) - 4,
          tone: currentIdx % TONES.length,
        },
      ]);
    }, preview ? 190 : 210);

    return () => window.clearInterval(timer);
  }, [messages, runSeed, preview]);

  const dismissOne = (id: number) => {
    setVisibleNodes((prev) => prev.filter((n) => n.id !== id));
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0B0C10]">
      {/* Ambient rose backdrop */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_35%,rgba(244,63,94,0.22),transparent_60%)]" />

      {/* Center hero dedication card */}
      <div className="relative z-10 flex h-full flex-col items-center justify-center px-6 text-center">
        <div className="w-full max-w-sm rounded-2xl border border-rose-400/30 bg-[#12141B]/88 p-6 shadow-2xl shadow-rose-950/40 backdrop-blur-xl">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-rose-500/20 text-rose-400">
            <Heart size={22} weight="fill" />
          </div>
          <p className="text-xs font-medium text-rose-300">
            To {config.recipient || "最在乎的你"}
          </p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-white">
            {config.headline || "满屏都是想叮嘱你的话"}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">
            {config.subtitle || "愿你被世界温柔相待"}
          </p>
          {config.sender && (
            <p className="mt-4 text-xs text-slate-400">—— {config.sender}</p>
          )}
        </div>
      </div>

      {/* Cascading popups layer */}
      <AnimatePresence>
        {!cleared &&
          visibleNodes.map((node, index) => (
            <motion.div
              key={node.id}
              initial={{ opacity: 0, scale: 0.72, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0, rotate: node.rotate }}
              exit={{ opacity: 0, scale: 0.7 }}
              transition={{ type: "spring", stiffness: 280, damping: 22 }}
              drag={!preview}
              dragMomentum={false}
              style={{
                left: `${node.xPct}%`,
                top: `${node.yPct}%`,
                zIndex: 20 + index,
              }}
              className={`absolute w-[186px] sm:w-[220px] cursor-grab rounded-xl border shadow-xl backdrop-blur-md active:cursor-grabbing ${TONES[node.tone]}`}
            >
              <div className="flex items-center justify-between border-b border-white/10 px-3 py-1.5 text-[10px] text-white/60">
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-rose-400" />
                  <span className="font-mono-code">温馨提示</span>
                </div>
                <button
                  type="button"
                  onClick={() => dismissOne(node.id)}
                  className="rounded p-0.5 text-white/50 hover:bg-white/10 hover:text-white"
                  aria-label="关闭弹窗"
                >
                  <X size={11} />
                </button>
              </div>
              <div className="px-3.5 py-3 text-xs leading-relaxed font-medium">
                {node.text}
              </div>
            </motion.div>
          ))}
      </AnimatePresence>

      {/* Bottom quick control bar */}
      <div className="absolute inset-x-0 bottom-20 z-50 flex items-center justify-center gap-2.5 px-4">
        <button
          type="button"
          onClick={() => setCleared((c) => !c)}
          className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/70 px-4 py-2 text-xs font-medium text-white backdrop-blur-md transition hover:bg-black/90"
        >
          <Eye size={14} />
          <span>{cleared ? "显示全部弹窗" : "收起弹窗看主卡"}</span>
        </button>
        <button
          type="button"
          onClick={() => setRunSeed((s) => s + 1)}
          className="inline-flex items-center gap-1.5 rounded-full bg-rose-500 px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-rose-500/30 transition active:scale-[0.98] hover:bg-rose-400"
        >
          <ArrowClockwise size={14} weight="bold" />
          <span>再来一波刷屏</span>
        </button>
      </div>
    </div>
  );
}
