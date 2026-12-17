import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ChatCircleSlash,
  ChatCircleText,
  Disc,
  Gift,
  LockSimple,
  QrCode,
  Sparkle,
} from "@phosphor-icons/react";
import { getTemplateById } from "../../shared/templates";
import type { TemplateId, WorkRecord } from "../../shared/types";
import { fetchWork, unlockWork } from "../lib/api";
import { BgmPlayer } from "../lib/audio";
import { DanmakuLayer } from "../components/DanmakuLayer";
import { PosterModal } from "../components/PosterModal";
import { AmbientCanvas } from "../components/AmbientCanvas";
import { TemplateRenderer } from "../templates/TemplateRenderer";

interface Props {
  demoMode?: boolean;
}

export function WorkViewPage({ demoMode = false }: Props) {
  const { id, templateId } = useParams<{ id?: string; templateId?: string }>();
  const playerRef = useRef<BgmPlayer | null>(null);

  const [loading, setLoading] = useState(!demoMode);
  const [error, setError] = useState("");
  const [lockedMeta, setLockedMeta] = useState<{
    id: string;
    title: string;
    templateId: TemplateId;
  } | null>(null);
  const [passInput, setPassInput] = useState("");
  const [passError, setPassError] = useState("");
  const [unlocking, setUnlocking] = useState(false);

  const [work, setWork] = useState<WorkRecord | null>(() => {
    if (!demoMode) return null;
    const tpl = getTemplateById(templateId || "fireworks");
    if (!tpl) return null;
    return {
      id: `demo-${tpl.id}`,
      templateId: tpl.id,
      title: tpl.defaultConfig.headline,
      config: tpl.defaultConfig,
      isPremium: tpl.isPremium,
      hideWatermark: false,
      views: 1,
      createdAt: Date.now(),
      expiresAt: null,
    };
  });

  const [entered, setEntered] = useState(false);
  const [musicOn, setMusicOn] = useState(false);
  const [danmakuOn, setDanmakuOn] = useState(true);
  const [posterOpen, setPosterOpen] = useState(false);

  // Sync demo mode route switches
  useEffect(() => {
    if (!demoMode) return;
    const tpl = getTemplateById(templateId || "fireworks");
    if (!tpl) {
      setError("模板不存在");
      return;
    }
    setWork({
      id: `demo-${tpl.id}`,
      templateId: tpl.id,
      title: tpl.defaultConfig.headline,
      config: tpl.defaultConfig,
      isPremium: tpl.isPremium,
      hideWatermark: false,
      views: 1,
      createdAt: Date.now(),
      expiresAt: null,
    });
    setEntered(false);
  }, [demoMode, templateId]);

  // Load persisted work from Cloudflare D1/KV
  useEffect(() => {
    if (demoMode || !id) return;
    setLoading(true);
    setError("");
    setLockedMeta(null);
    setWork(null);

    fetchWork(id)
      .then((res) => {
        if (res.locked) {
          setLockedMeta({
            id: res.id,
            title: res.title,
            templateId: res.templateId,
          });
        } else {
          setWork(res.work);
          document.title = `${res.work.title} · 专属代码`;
        }
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "无法打开这份专属代码");
      })
      .finally(() => setLoading(false));
  }, [demoMode, id]);

  // Setup Web Audio / R2 audio player
  useEffect(() => {
    const player = new BgmPlayer();
    playerRef.current = player;
    return () => {
      player.dispose();
      playerRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!work || !playerRef.current) return;
    playerRef.current.configure(
      work.config.bgmPreset,
      work.config.customAudioUrl
    );
  }, [work]);

  const handleUnlockPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lockedMeta || !passInput.trim() || unlocking) return;
    setUnlocking(true);
    setPassError("");
    try {
      const res = await unlockWork(lockedMeta.id, passInput.trim());
      setWork(res.work);
      setLockedMeta(null);
      document.title = `${res.work.title} · 专属代码`;
    } catch (err) {
      setPassError(err instanceof Error ? err.message : "暗号不正确");
    } finally {
      setUnlocking(false);
    }
  };

  const handleEnterExperience = () => {
    setEntered(true);
    if (playerRef.current && work) {
      if (work.config.bgmPreset !== "none" || work.config.customAudioUrl) {
        playerRef.current.start();
        setMusicOn(true);
      }
    }
  };

  const handleToggleMusic = () => {
    if (!playerRef.current) return;
    const next = playerRef.current.toggle();
    setMusicOn(next);
  };

  if (loading) {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-[#0B0C10] px-6 text-center">
        <div className="h-12 w-12 animate-pulse rounded-full bg-rose-500/20" />
        <p className="mt-4 font-mono-code text-xs text-slate-400">
          正在解码你的专属惊喜...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-[#0B0C10] px-6 text-center">
        <h1 className="text-xl font-bold text-white">{error}</h1>
        <p className="mt-2 text-xs text-slate-400">
          链接可能已失效，你也可以立即免费制作一份新的专属代码
        </p>
        <Link
          to="/"
          className="mt-6 rounded-full bg-rose-500 px-6 py-2.5 text-xs font-semibold text-white transition hover:bg-rose-400"
        >
          返回专属代码工坊
        </Link>
      </div>
    );
  }

  if (lockedMeta) {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-[#0B0C10] px-5">
        <div className="w-full max-w-sm rounded-2xl border border-white/12 bg-[#12141B] p-6 text-center shadow-2xl">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-rose-500/15 text-rose-400">
            <LockSimple size={24} weight="fill" />
          </div>
          <p className="font-mono-code text-[11px] text-rose-300">
            ENCRYPTED GIFT · 私密访问
          </p>
          <h1 className="mt-2 text-xl font-bold text-white">
            {lockedMeta.title}
          </h1>
          <p className="mt-2 text-xs text-slate-400">
            创作者为这份专属代码设置了私密暗号，输入后即可查看
          </p>

          <form onSubmit={handleUnlockPassword} className="mt-5 space-y-3">
            <input
              type="password"
              value={passInput}
              onChange={(e) => setPassInput(e.target.value)}
              placeholder="请输入专属暗号"
              autoFocus
              className="w-full rounded-[10px] border border-white/12 bg-[#0B0C10] px-4 py-3 text-center text-sm tracking-widest text-white placeholder:tracking-normal placeholder:text-slate-500 focus:border-rose-400 focus:outline-none"
            />
            {passError && (
              <p className="text-xs text-rose-400">{passError}</p>
            )}
            <button
              type="submit"
              disabled={unlocking || !passInput.trim()}
              className="w-full rounded-full bg-rose-500 py-3 text-sm font-semibold text-white shadow-lg shadow-rose-500/25 transition hover:bg-rose-400 disabled:opacity-50"
            >
              {unlocking ? "正在解锁..." : "输入暗号 · 开启惊喜"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (!work) return null;

  const tplMeta = getTemplateById(work.templateId);
  const shareUrl = window.location.href;

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-[#0B0C10]">
      {/* WeChat-friendly cinematic stardust ripple opening cover */}
      {!entered && (
        <div
          onClick={handleEnterExperience}
          className="fixed inset-0 z-50 flex cursor-pointer flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-[#170A14] via-[#0B0912] to-[#05060A] px-6 text-center select-none"
        >
          <AmbientCanvas kind="stardust" density={68} interactive={false} />
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(244,63,94,0.28),transparent_58%)]" />

          <div className="relative z-10 flex max-w-sm flex-col items-center">
            <span className="rounded-full border border-rose-300/30 bg-black/35 px-4 py-1 text-xs font-medium text-rose-100 backdrop-blur-md">
              To {work.config.recipient || "最特别的人"}
            </span>

            <h1 className="font-serif-editorial mt-5 text-3xl font-bold leading-snug tracking-wide text-white drop-shadow-[0_4px_26px_rgba(244,63,94,0.65)]">
              {work.config.coverPrompt || "为你准备了一份专属代码惊喜"}
            </h1>

            <p className="mt-3 text-xs text-rose-100/70">
              {work.config.sender ? `来自 ${work.config.sender} 的专属心意` : "建议调大音量，开启沉浸式光影与音乐"}
            </p>

            {/* Pulsing luminous ripple emblem */}
            <div className="relative mt-10 flex h-28 w-28 items-center justify-center">
              <span className="animate-ripple-ring pointer-events-none absolute inset-0 rounded-full border border-rose-400/70" />
              <span
                style={{ animationDelay: "1.1s" }}
                className="animate-ripple-ring pointer-events-none absolute inset-0 rounded-full border border-amber-300/50"
              />
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleEnterExperience();
                }}
                className="flex h-24 w-24 flex-col items-center justify-center rounded-full border border-rose-200/60 bg-gradient-to-br from-rose-500 via-pink-600 to-rose-700 text-white shadow-[0_0_48px_rgba(244,63,94,0.65)] transition hover:scale-105 active:scale-95"
              >
                <Gift size={28} weight="fill" />
                <span className="mt-1 text-[11px] font-semibold tracking-wider">
                  轻触开启
                </span>
              </button>
            </div>

            <p className="mt-8 font-mono-code text-[11px] tracking-widest text-slate-400/80 uppercase">
              TAP ANYWHERE TO UNLOCK SOUND & LIGHT
            </p>
          </div>
        </div>
      )}

      {/* Main Template Canvas / Interactive Scene */}
      {entered && (
        <TemplateRenderer
          templateId={work.templateId}
          config={work.config}
        />
      )}

      {/* Top-Right Controls: Vinyl Music + Poster + Danmaku Toggle */}
      {entered && (
        <div className="fixed right-4 top-4 z-40 flex items-center gap-2">
          {!demoMode && (
            <button
              type="button"
              onClick={() => setDanmakuOn((v) => !v)}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-black/55 text-slate-200 backdrop-blur-md transition hover:bg-black/80"
              aria-label="开关弹幕"
              title={danmakuOn ? "隐藏弹幕" : "显示弹幕"}
            >
              {danmakuOn ? (
                <ChatCircleText size={17} />
              ) : (
                <ChatCircleSlash size={17} className="text-slate-500" />
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => setPosterOpen(true)}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-black/55 text-slate-200 backdrop-blur-md transition hover:bg-black/80"
            aria-label="分享二维码海报"
            title="生成分享海报"
          >
            <QrCode size={17} />
          </button>

          {(work.config.bgmPreset !== "none" || work.config.customAudioUrl) && (
            <button
              type="button"
              onClick={handleToggleMusic}
              className={`flex h-9 w-9 items-center justify-center rounded-full border backdrop-blur-md transition ${
                musicOn
                  ? "border-rose-400/50 bg-rose-500/25 text-rose-200"
                  : "border-white/15 bg-black/55 text-slate-400"
              }`}
              aria-label="开关背景音乐"
              title={musicOn ? "暂停音乐" : "播放音乐"}
            >
              <Disc
                size={19}
                weight="fill"
                className={musicOn ? "animate-vinyl" : ""}
              />
            </button>
          )}
        </div>
      )}

      {/* Live Danmaku Overlay & Composer (persisted works only) */}
      {entered && !demoMode && (
        <DanmakuLayer workId={work.id} enabled={danmakuOn} />
      )}

      {/* Viral Bottom-Right "一键同款" CTA */}
      {entered && !work.hideWatermark && (
        <Link
          to={`/create/${work.templateId}`}
          className="fixed bottom-4 right-4 z-40 inline-flex items-center gap-1.5 rounded-full border border-rose-400/40 bg-rose-500/90 px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-rose-500/30 backdrop-blur-md transition hover:bg-rose-400 active:scale-[0.98]"
        >
          <Sparkle size={14} weight="fill" />
          <span>我也要做同款</span>
        </Link>
      )}

      <PosterModal
        open={posterOpen}
        onClose={() => setPosterOpen(false)}
        shareUrl={shareUrl}
        title={work.title}
        recipient={work.config.recipient}
        sender={work.config.sender}
        templateName={tplMeta?.shortName || "专属代码"}
      />
    </div>
  );
}
