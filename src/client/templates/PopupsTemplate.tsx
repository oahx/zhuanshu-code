import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { ArrowClockwise, Eye, Heart, X } from "@phosphor-icons/react";
import type { WorkConfig } from "../../shared/types";
import { AmbientCanvas } from "../components/AmbientCanvas";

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

// Iconic dreamy pastel macaron popups (viral WeChat/Douyin aesthetic)
const MACARON_TONES = [
  {
    card: "bg-[#FFF0F5]/95 border-[#FBCFE8] text-[#4C1D3D]",
    bar: "bg-[#FCE7F3] border-[#FBCFE8] text-[#9D174D]",
    dot: "bg-[#F43F5E]",
  },
  {
    card: "bg-[#FFF7ED]/95 border-[#FED7AA] text-[#431407]",
    bar: "bg-[#FFEDD5] border-[#FED7AA] text-[#9A3412]",
    dot: "bg-[#FB923C]",
  },
  {
    card: "bg-[#F0F9FF]/95 border-[#BAE6FD] text-[#0C4A6E]",
    bar: "bg-[#E0F2FE] border-[#BAE6FD] text-[#0369A1]",
    dot: "bg-[#38BDF8]",
  },
  {
    card: "bg-[#FAF5FF]/95 border-[#E9D5FF] text-[#3B0764]",
    bar: "bg-[#F3E8FF] border-[#E9D5FF] text-[#7E22CE]",
    dot: "bg-[#C084FC]",
  },
  {
    card: "bg-[#FEFCE8]/95 border-[#FEF08A] text-[#422006]",
    bar: "bg-[#FEF9C3] border-[#FEF08A] text-[#A16207]",
    dot: "bg-[#FACC15]",
  },
];

export function PopupsTemplate({ config, preview = false }: Props) {
  const messages = useMemo(
    () =>
      (config.popupMessages || "记得按时吃饭\n今天也要开心\n降温了多穿点")
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 24),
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
      const cols = preview ? 2 : 3;
      const col = currentIdx % cols;
      const row = Math.floor(currentIdx / cols);
      const jitterX = ((currentIdx * 37 + runSeed * 13) % 16) - 8;
      const jitterY = ((currentIdx * 29 + runSeed * 17) % 12) - 6;

      const xPct = Math.min(
        preview ? 50 : 66,
        Math.max(4, (col / cols) * 66 + 6 + jitterX)
      );
      const yPct = Math.min(
        74,
        Math.max(7, ((row * 13) % 66) + 7 + jitterY)
      );

      setVisibleNodes((prev) => [
        ...prev,
        {
          id: currentIdx + runSeed * 100,
          text: messages[currentIdx],
          xPct,
          yPct,
          rotate: ((currentIdx * 7) % 11) - 5,
          tone: currentIdx % MACARON_TONES.length,
        },
      ]);
    }, preview ? 180 : 190);

    return () => window.clearInterval(timer);
  }, [messages, runSeed, preview]);

  const dismissOne = (id: number) => {
    setVisibleNodes((prev) => prev.filter((n) => n.id !== id));
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-gradient-to-b from-[#160B14] via-[#120A14] to-[#08070E]">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_38%,rgba(244,63,94,0.28),transparent_62%)]" />
      <AmbientCanvas kind="hearts" density={preview ? 24 : 46} />

      {/* Center luminous glass dedication card */}
      <div className="relative z-10 flex h-full flex-col items-center justify-center px-6 text-center">
        <div className="glass-luxe w-full max-w-sm rounded-3xl p-6">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-rose-500/25 text-rose-300 shadow-[0_0_24px_rgba(244,63,94,0.45)]">
            <Heart size={24} weight="fill" />
          </div>
          <p className="text-xs font-medium text-rose-200">
            To {config.recipient || "最在乎的你"}
          </p>
          <h1 className="font-serif-editorial mt-2 text-2xl font-bold tracking-wide text-white">
            {config.headline || "满屏都是想叮嘱你的话"}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-rose-100/85">
            {config.subtitle || "愿你被世界温柔相待"}
          </p>
          {config.sender && (
            <p className="mt-4 text-xs text-rose-200/70">—— {config.sender}</p>
          )}
        </div>
      </div>

      {/* Dreamy Macaron Pastel Cascading Popups */}
      <AnimatePresence>
        {!cleared &&
          visibleNodes.map((node, index) => {
            const tone = MACARON_TONES[node.tone];
            return (
              <motion.div
                key={node.id}
                initial={{ opacity: 0, scale: 0.65, y: 24 }}
                animate={{ opacity: 1, scale: 1, y: 0, rotate: node.rotate }}
                exit={{ opacity: 0, scale: 0.65 }}
                transition={{ type: "spring", stiffness: 300, damping: 20 }}
                drag={!preview}
                dragMomentum={false}
                style={{
                  left: `${node.xPct}%`,
                  top: `${node.yPct}%`,
                  zIndex: 20 + index,
                }}
                className={`absolute w-[184px] sm:w-[224px] cursor-grab overflow-hidden rounded-2xl border shadow-[0_14px_34px_rgba(0,0,0,0.36)] active:cursor-grabbing ${tone.card}`}
              >
                <div
                  className={`flex items-center justify-between border-b px-3 py-1.5 text-[10px] font-semibold ${tone.bar}`}
                >
                  <div className="flex items-center gap-1.5">
                    <span className={`h-2 w-2 rounded-full ${tone.dot}`} />
                    <span>温柔提醒</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => dismissOne(node.id)}
                    className="rounded-full p-0.5 opacity-60 hover:opacity-100"
                    aria-label="关闭弹窗"
                  >
                    <X size={11} weight="bold" />
                  </button>
                </div>
                <div className="px-3.5 py-3 text-xs leading-relaxed font-semibold">
                  {node.text}
                </div>
              </motion.div>
            );
          })}
      </AnimatePresence>

      {/* Bottom quick control bar */}
      <div className="absolute inset-x-0 bottom-16 z-50 flex items-center justify-center gap-2.5 px-4">
        <button
          type="button"
          onClick={() => setCleared((c) => !c)}
          className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/55 px-4 py-2 text-xs font-medium text-white backdrop-blur-md transition hover:bg-black/75"
        >
          <Eye size={14} />
          <span>{cleared ? "显示全部弹窗" : "收起看主卡片"}</span>
        </button>
        <button
          type="button"
          onClick={() => setRunSeed((s) => s + 1)}
          className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-rose-500 to-pink-500 px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-rose-500/35 transition hover:brightness-110 active:scale-[0.98]"
        >
          <ArrowClockwise size={14} weight="bold" />
          <span>再来一波刷屏</span>
        </button>
      </div>
    </div>
  );
}
