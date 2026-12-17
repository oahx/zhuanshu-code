import { useEffect, useState } from "react";
import { ChatCircleDots, PaperPlaneRight, X } from "@phosphor-icons/react";
import type { DanmakuItem } from "../../shared/types";
import { fetchDanmaku, sendDanmaku } from "../lib/api";

interface Props {
  workId: string;
  enabled: boolean;
}

const COLORS = [
  "#FFF1F2",
  "#FDA4AF",
  "#FDE68A",
  "#BAE6FD",
  "#E9D5FF",
  "#A7F3D0",
];

export function DanmakuLayer({ workId, enabled }: Props) {
  const [items, setItems] = useState<DanmakuItem[]>([]);
  const [composerOpen, setComposerOpen] = useState(false);
  const [nickname, setNickname] = useState("");
  const [content, setContent] = useState("");
  const [color, setColor] = useState(COLORS[0]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!workId) return;
    fetchDanmaku(workId)
      .then(setItems)
      .catch(() => {});
  }, [workId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() || sending) return;
    setSending(true);
    setError("");
    try {
      const created = await sendDanmaku(workId, {
        nickname: nickname.trim() || "路过的祝福",
        content: content.trim(),
        color,
      });
      setItems((prev) => [...prev, created]);
      setContent("");
      setComposerOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "发送失败");
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      {/* Floating bullet lanes */}
      {enabled && items.length > 0 && (
        <div className="pointer-events-none fixed inset-x-0 top-16 z-30 h-36 overflow-hidden">
          {items.slice(-18).map((item, idx) => {
            const lane = idx % 4;
            const duration = 11 + (idx % 5) * 1.8;
            const delay = (idx % 6) * 1.4;
            return (
              <div
                key={item.id}
                style={{
                  top: `${lane * 34}px`,
                  animationDuration: `${duration}s`,
                  animationDelay: `${delay}s`,
                  animationIterationCount: "infinite",
                  color: item.color,
                }}
                className="animate-danmaku absolute left-0 whitespace-nowrap rounded-full border border-white/10 bg-black/35 px-3 py-1 text-xs font-medium backdrop-blur-sm"
              >
                <span className="mr-1.5 opacity-65">{item.nickname}:</span>
                <span>{item.content}</span>
              </div>
            );
          })}
        </div>
      )}

      {/* Compact trigger button bottom-left */}
      <div className="fixed bottom-4 left-4 z-40">
        {!composerOpen ? (
          <button
            type="button"
            onClick={() => setComposerOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/65 px-3.5 py-2 text-xs font-medium text-slate-100 backdrop-blur-md transition hover:bg-black/85 active:scale-[0.98]"
          >
            <ChatCircleDots size={15} className="text-rose-400" weight="fill" />
            <span>发弹幕 ({items.length})</span>
          </button>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="w-[min(92vw,360px)] rounded-2xl border border-white/15 bg-[#12141B]/95 p-3.5 shadow-2xl backdrop-blur-xl"
          >
            <div className="mb-2.5 flex items-center justify-between text-xs text-slate-300">
              <span className="font-medium">留下一条浪漫弹幕</span>
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                className="rounded-full p-1 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X size={14} />
              </button>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="昵称（可选）"
                maxLength={16}
                className="w-24 rounded-[10px] border border-white/12 bg-[#0B0C10] px-2.5 py-2 text-xs text-white placeholder:text-slate-500 focus:border-rose-400 focus:outline-none"
              />
              <input
                type="text"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="输入祝福弹幕..."
                maxLength={60}
                required
                className="min-w-0 flex-1 rounded-[10px] border border-white/12 bg-[#0B0C10] px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-rose-400 focus:outline-none"
              />
            </div>
            <div className="mt-2.5 flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                {COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    style={{ backgroundColor: c }}
                    className={`h-4 w-4 rounded-full transition ${
                      color === c
                        ? "ring-2 ring-rose-500 ring-offset-2 ring-offset-[#12141B]"
                        : "opacity-70 hover:opacity-100"
                    }`}
                    aria-label={`选择颜色 ${c}`}
                  />
                ))}
              </div>
              <button
                type="submit"
                disabled={sending || !content.trim()}
                className="inline-flex items-center gap-1 rounded-full bg-rose-500 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-rose-400 disabled:opacity-50"
              >
                <PaperPlaneRight size={13} weight="fill" />
                <span>{sending ? "发送中" : "发送"}</span>
              </button>
            </div>
            {error && <p className="mt-2 text-xs text-rose-400">{error}</p>}
          </form>
        )}
      </div>
    </>
  );
}
