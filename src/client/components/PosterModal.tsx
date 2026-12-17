import { useEffect, useState } from "react";
import {
  ArrowSquareOut,
  Check,
  Copy,
  DownloadSimple,
  QrCode,
  X,
} from "@phosphor-icons/react";
import { generateSharePoster } from "../lib/poster";

interface Props {
  open: boolean;
  onClose: () => void;
  shareUrl: string;
  title: string;
  recipient: string;
  sender: string;
  templateName: string;
  hasPassword?: boolean;
}

export function PosterModal({
  open,
  onClose,
  shareUrl,
  title,
  recipient,
  sender,
  templateName,
  hasPassword,
}: Props) {
  const [posterUrl, setPosterUrl] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [copiedMode, setCopiedMode] = useState<"none" | "url" | "wechat">("none");

  useEffect(() => {
    if (!open || !shareUrl) return;
    let active = true;
    setLoading(true);
    generateSharePoster({
      shareUrl,
      title,
      recipient,
      sender,
      templateName,
      hasPassword,
    })
      .then((url) => {
        if (active) setPosterUrl(url);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [open, shareUrl, title, recipient, sender, templateName, hasPassword]);

  if (!open) return null;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedMode("url");
      window.setTimeout(() => setCopiedMode("none"), 2000);
    } catch {
      // fallback
    }
  };

  const copyWechatInvite = async () => {
    const invite = [
      `To ${recipient || "最特别的你"}：`,
      `我为你写了一段专属代码惊喜《${title || templateName}》`,
      hasPassword ? "已开启专属暗号保护，点开输入我们的暗号即可查看：" : "点开链接就能看到我为你准备的小惊喜：",
      shareUrl,
    ].join("\n");
    try {
      await navigator.clipboard.writeText(invite);
      setCopiedMode("wechat");
      window.setTimeout(() => setCopiedMode("none"), 2200);
    } catch {
      // fallback
    }
  };

  const downloadPoster = () => {
    if (!posterUrl) return;
    const a = document.createElement("a");
    a.href = posterUrl;
    a.download = `zhuanshu-code-${Date.now()}.png`;
    a.click();
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-2xl border border-white/12 bg-[#12141B] p-5 shadow-2xl"
      >
        <div className="mb-4 flex items-center justify-between">
          <div className="inline-flex items-center gap-2 text-sm font-semibold text-white">
            <QrCode size={18} className="text-rose-400" />
            <span>专属短链与二维码海报</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white/8 text-slate-300 hover:bg-white/15 hover:text-white"
            aria-label="关闭弹窗"
          >
            <X size={16} />
          </button>
        </div>

        {/* Short link copy box */}
        <div className="flex items-center gap-2 rounded-[10px] border border-white/10 bg-[#0B0C10] p-2">
          <input
            type="text"
            readOnly
            value={shareUrl}
            className="min-w-0 flex-1 bg-transparent px-2 font-mono-code text-xs text-rose-200 outline-none"
          />
          <button
            type="button"
            onClick={copyLink}
            className="inline-flex shrink-0 items-center gap-1 rounded-full bg-rose-500 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-rose-400"
          >
            {copiedMode === "url" ? (
              <Check size={14} weight="bold" />
            ) : (
              <Copy size={14} />
            )}
            <span>{copiedMode === "url" ? "已复制" : "复制链接"}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={copyWechatInvite}
          className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-full border border-rose-400/35 bg-rose-500/12 py-2 text-xs font-medium text-rose-100 transition hover:bg-rose-500/20"
        >
          {copiedMode === "wechat" ? (
            <Check size={14} weight="bold" />
          ) : (
            <Copy size={14} />
          )}
          <span>
            {copiedMode === "wechat"
              ? "已复制微信浪漫邀请文案，快去发给 TA 吧"
              : "一键复制微信专属邀请话术 + 链接"}
          </span>
        </button>

        {/* Generated canvas poster preview */}
        <div className="mt-4 overflow-hidden rounded-xl border border-white/10 bg-[#0B0C10]">
          {loading ? (
            <div className="flex aspect-[9/14] w-full items-center justify-center">
              <div className="h-44 w-32 animate-pulse rounded-xl bg-white/8" />
            </div>
          ) : posterUrl ? (
            <img
              src={posterUrl}
              alt="专属代码分享海报"
              className="mx-auto max-h-[52dvh] w-auto object-contain"
            />
          ) : null}
        </div>

        <p className="mt-2.5 text-center text-xs text-slate-400">
          微信内可长按上方海报直接保存发送给 TA，或打印贴在礼物/蛋糕盒上
        </p>

        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={downloadPoster}
            disabled={!posterUrl}
            className="inline-flex items-center justify-center gap-1.5 rounded-full border border-white/15 bg-white/6 px-4 py-2.5 text-xs font-medium text-white transition hover:bg-white/12 disabled:opacity-50"
          >
            <DownloadSimple size={15} />
            <span>下载高清海报</span>
          </button>
          <a
            href={shareUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center gap-1.5 rounded-full bg-rose-500 px-4 py-2.5 text-xs font-semibold text-white shadow-md shadow-rose-500/25 transition hover:bg-rose-400"
          >
            <ArrowSquareOut size={15} />
            <span>立即打开作品</span>
          </a>
        </div>
      </div>
    </div>
  );
}
