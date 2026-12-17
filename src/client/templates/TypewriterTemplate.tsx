import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Heart,
  Pause,
  Play,
  Quotes,
} from "@phosphor-icons/react";
import type { WorkConfig } from "../../shared/types";
import { AmbientCanvas } from "../components/AmbientCanvas";

interface Props {
  config: WorkConfig;
  preview?: boolean;
}

export function TypewriterTemplate({ config }: Props) {
  const lines = useMemo(
    () =>
      (
        config.lines ||
        "每次看到好看的晚霞，第一反应都是拍给你看。\n风吹过街角的时候，会突然很想牵你的手。"
      )
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
    [config.lines]
  );

  const [index, setIndex] = useState(0);
  const [typedLen, setTypedLen] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);
  const [hearts, setHearts] = useState(0);

  const safeIdx = index % Math.max(1, lines.length);
  const currentLine = lines[safeIdx] || "";

  useEffect(() => {
    setTypedLen(0);
  }, [safeIdx, currentLine]);

  useEffect(() => {
    if (typedLen < currentLine.length) {
      const id = window.setTimeout(() => {
        setTypedLen((n) => n + 1);
      }, 65);
      return () => window.clearTimeout(id);
    }

    if (autoPlay && lines.length > 1) {
      const id = window.setTimeout(() => {
        setIndex((i) => (i + 1) % lines.length);
      }, 2400);
      return () => window.clearTimeout(id);
    }
  }, [typedLen, currentLine, autoPlay, lines.length]);

  const goPrev = () => {
    setIndex((i) => (i - 1 + lines.length) % lines.length);
  };
  const goNext = () => {
    setIndex((i) => (i + 1) % lines.length);
  };

  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-[#170C13] via-[#0F0A11] to-[#08070B] px-5 pb-20 pt-12">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_20%,rgba(244,63,94,0.2),transparent_60%)]" />
      <AmbientCanvas kind="petals" density={36} />

      {/* Stitched editorial paper card */}
      <div className="glass-luxe relative z-10 w-full max-w-md rounded-3xl p-3">
        <div className="rounded-xl border border-dashed border-rose-400/35 p-5 sm:p-6">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <span className="text-xs font-medium text-rose-300">
              To {config.recipient || "亲爱的你"}
            </span>
            <span className="font-mono-code text-[11px] text-slate-400">
              {String(safeIdx + 1).padStart(2, "0")} /{" "}
              {String(lines.length).padStart(2, "0")}
            </span>
          </div>

          <h1 className="mt-4 text-lg font-bold text-white">
            {config.headline || "关于喜欢你这件事 · 备忘录"}
          </h1>

          {/* Typewriter display viewport */}
          <div className="mt-5 min-h-[124px] rounded-xl border border-white/8 bg-[#0B0C10]/80 p-4">
            <Quotes size={18} weight="fill" className="mb-2 text-rose-400/60" />
            <p className="text-base leading-relaxed text-slate-100">
              {currentLine.slice(0, typedLen)}
              <span className="ml-0.5 inline-block h-4 w-0.5 animate-pulse bg-rose-400 align-middle" />
            </p>
          </div>

          {/* Progress bar */}
          <div className="mt-4 h-1 w-full overflow-hidden rounded-full bg-white/10">
            <div
              style={{
                width: `${((safeIdx + 1) / Math.max(1, lines.length)) * 100}%`,
              }}
              className="h-full rounded-full bg-rose-500 transition-all duration-300"
            />
          </div>

          {/* Controls */}
          <div className="mt-5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={goPrev}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/12 bg-white/5 text-slate-200 transition hover:bg-white/12"
                aria-label="上一句"
              >
                <ArrowLeft size={15} />
              </button>
              <button
                type="button"
                onClick={() => setAutoPlay((v) => !v)}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/12 bg-white/5 text-slate-200 transition hover:bg-white/12"
                aria-label={autoPlay ? "暂停连播" : "开启连播"}
              >
                {autoPlay ? <Pause size={15} /> : <Play size={15} />}
              </button>
              <button
                type="button"
                onClick={goNext}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/12 bg-white/5 text-slate-200 transition hover:bg-white/12"
                aria-label="下一句"
              >
                <ArrowRight size={15} />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setHearts((h) => h + 1)}
              className="inline-flex items-center gap-1.5 rounded-full bg-rose-500 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-rose-500/25 transition hover:bg-rose-400 active:scale-95"
            >
              <Heart size={14} weight="fill" />
              <span>心动收藏 {hearts > 0 ? `(${hearts})` : ""}</span>
            </button>
          </div>

          {config.sender && (
            <p className="mt-4 text-right text-xs text-slate-400">
              —— {config.sender}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
