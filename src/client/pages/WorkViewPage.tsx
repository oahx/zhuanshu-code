import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowCounterClockwise,
  ChatCircleSlash,
  ChatCircleText,
  Gift,
  MusicNotes,
  MusicNotesSimple,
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

// These flagship scenes open immediately without any blocking cover overlay
const SELF_STAGING_TEMPLATES = new Set<TemplateId>([
  "cakeletter",
  "heartpopups",
  "icetree",
]);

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
    const tpl = getTemplateById(templateId || "cakeletter");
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

  const [entered, setEntered] = useState(() =>
    demoMode
      ? SELF_STAGING_TEMPLATES.has((templateId as TemplateId) || "cakeletter")
      : false
  );
  const [musicOn, setMusicOn] = useState(false);
  const [danmakuOn, setDanmakuOn] = useState(false);
  const [posterOpen, setPosterOpen] = useState(false);
  const [replayToken, setReplayToken] = useState(0);

  // Sync demo mode route switches
  useEffect(() => {
    if (!demoMode) return;
    const tpl = getTemplateById(templateId || "cakeletter");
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
    setEntered(SELF_STAGING_TEMPLATES.has(tpl.id));
    document.title = tpl.defaultConfig.headline || tpl.shortName;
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
          document.title = res.title || "专属惊喜";
        } else {
          setWork(res.work);
          setEntered(SELF_STAGING_TEMPLATES.has(res.work.templateId));
          document.title = res.work.title || "专属代码";
        }
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "无法打开这份专属代码");
      })
      .finally(() => setLoading(false));
  }, [demoMode, id]);

  // Setup Web Audio / custom audio player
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

  const startMusic = useCallback(() => {
    if (!playerRef.current || !work) return;
    if (work.config.bgmPreset !== "none" || work.config.customAudioUrl) {
      playerRef.current.start();
      setMusicOn(true);
    }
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
      setEntered(SELF_STAGING_TEMPLATES.has(res.work.templateId));
      document.title = res.work.title || "专属代码";
    } catch (err) {
      setPassError(err instanceof Error ? err.message : "暗号不正确");
    } finally {
      setUnlocking(false);
    }
  };

  const handleEnterExperience = () => {
    setEntered(true);
    startMusic();
  };

  const handleToggleMusic = () => {
    if (!playerRef.current) return;
    const next = playerRef.current.toggle();
    setMusicOn(next);
  };

  const handleReplay = () => {
    setReplayToken((n) => n + 1);
    if (work && !SELF_STAGING_TEMPLATES.has(work.templateId)) {
      setEntered(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-[#0B1017] px-6 text-center">
        <div className="h-10 w-10 animate-pulse rounded-full bg-rose-400/25" />
        <p className="mt-4 font-mono-code text-xs text-slate-400">
          正在点亮你的专属惊喜...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-[#0B1017] px-6 text-center">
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

  // Royal-Blue Floating-Squares Password Gate (inspired by 生日小惊喜)
  if (lockedMeta) {
    return (
      <div
        style={{
          background:
            "linear-gradient(160deg, #2B67F6 0%, #3F7BFF 50%, #558BFF 100%)",
        }}
        className="relative flex min-h-[100dvh] flex-col items-center justify-center overflow-hidden px-6 text-center"
      >
        {/* Decorative floating translucent geometric squares */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="animate-float-gentle absolute left-[10%] top-[14%] h-14 w-14 rotate-12 rounded-xl bg-white/12" />
          <div className="animate-float-gentle absolute right-[12%] top-[18%] h-24 w-24 -rotate-12 rounded-2xl bg-white/10" />
          <div className="animate-float-gentle absolute left-[18%] bottom-[16%] h-20 w-20 rotate-45 rounded-2xl bg-white/10" />
          <div className="animate-float-gentle absolute right-[16%] bottom-[22%] h-12 w-12 rotate-12 rounded-lg bg-white/14" />
        </div>

        <div className="relative z-10 w-full max-w-xs">
          <h1 className="text-3xl font-medium tracking-wide text-white drop-shadow-sm">
            {lockedMeta.title || "生日快乐"}
          </h1>

          <form onSubmit={handleUnlockPassword} className="mt-7 space-y-3">
            <div className="w-full rounded-lg border border-white/30 bg-white/18 px-4 py-3 text-sm font-medium text-white/95 backdrop-blur-sm">
              专属暗号解锁
            </div>
            <input
              type="password"
              value={passInput}
              onChange={(e) => setPassInput(e.target.value)}
              placeholder="输入暗号密码"
              autoFocus
              className="w-full rounded-lg border border-white/35 bg-white/18 px-4 py-3 text-center text-sm tracking-widest text-white placeholder:tracking-normal placeholder:text-white/75 backdrop-blur-sm focus:border-white focus:outline-none"
            />
            {passError && (
              <p className="text-xs font-medium text-amber-200">{passError}</p>
            )}
            <button
              type="submit"
              disabled={unlocking || !passInput.trim()}
              className="w-full rounded-lg bg-white py-3 text-sm font-semibold text-[#2B67F6] shadow-lg transition hover:bg-blue-50 active:scale-[0.98] disabled:opacity-60"
            >
              {unlocking ? "正在进入..." : "进入"}
            </button>
          </form>

          <p className="mt-4 text-xs text-white/75">
            输入创作者设定的专属暗号，开启隐藏惊喜
          </p>
        </div>
      </div>
    );
  }

  if (!work) return null;

  const tplMeta = getTemplateById(work.templateId);
  const shareUrl = window.location.href;
  const isLightScene = work.templateId === "heartpopups";
  const discClass = isLightScene
    ? "border-[#e18aa6]/35 bg-white/65 text-[#9d2d52] hover:bg-white/90"
    : "border-[#adbac6]/25 bg-[#192430]/78 text-[#c9c0ac] hover:bg-[#223041] hover:text-white";

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-[#0B1017]">
      {/* Opening Cover only for templates that don't self-stage */}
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

            <div className="relative mt-10 flex h-28 w-28 items-center justify-center">
              <span className="animate-ripple-ring pointer-events-none absolute inset-0 rounded-full border border-rose-400/70" />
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
          </div>
        </div>
      )}

      {/* Main Template Scene */}
      {entered && (
        <TemplateRenderer
          templateId={work.templateId}
          config={work.config}
          onRequestMusicStart={startMusic}
          replayToken={replayToken}
        />
      )}

      {/* Minimalist Top-Right Circular Control Discs (matches zhufu3d restraint) */}
      {entered && (
        <div className="fixed right-3.5 top-3.5 z-40 flex items-center gap-2">
          <button
            type="button"
            onClick={handleReplay}
            className={`flex h-9 w-9 items-center justify-center rounded-full border backdrop-blur-md transition ${discClass}`}
            aria-label="从头再看一次"
            title="从头再看一次"
          >
            <ArrowCounterClockwise size={16} />
          </button>

          {(work.config.bgmPreset !== "none" || work.config.customAudioUrl) && (
            <button
              type="button"
              onClick={handleToggleMusic}
              className={`flex h-9 w-9 items-center justify-center rounded-full border backdrop-blur-md transition ${discClass}`}
              aria-label={musicOn ? "关闭声音" : "开启声音"}
              title={musicOn ? "关闭声音" : "开启声音"}
            >
              {musicOn ? (
                <MusicNotes size={16} weight="fill" />
              ) : (
                <MusicNotesSimple size={16} className="opacity-55" />
              )}
            </button>
          )}

          {!demoMode && (
            <button
              type="button"
              onClick={() => setDanmakuOn((v) => !v)}
              className={`flex h-9 w-9 items-center justify-center rounded-full border backdrop-blur-md transition ${discClass}`}
              aria-label="开关弹幕"
              title={danmakuOn ? "关闭弹幕" : "开启弹幕"}
            >
              {danmakuOn ? (
                <ChatCircleText size={16} />
              ) : (
                <ChatCircleSlash size={16} className="opacity-60" />
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => setPosterOpen(true)}
            className={`flex h-9 w-9 items-center justify-center rounded-full border backdrop-blur-md transition ${discClass}`}
            aria-label="分享海报"
            title="分享二维码海报"
          >
            <QrCode size={16} />
          </button>
        </div>
      )}

      {/* Danmaku only appears when toggled on so the scene stays clean by default */}
      {entered && !demoMode && danmakuOn && (
        <DanmakuLayer workId={work.id} enabled />
      )}

      {/* Subtle Bottom-Right Viral "做同款" Pill */}
      {entered && !work.hideWatermark && (
        <Link
          to={`/create/${work.templateId}`}
          className={`fixed bottom-3.5 right-3.5 z-40 inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[11px] font-medium backdrop-blur-md transition active:scale-[0.97] ${discClass}`}
        >
          <Sparkle size={12} weight="fill" />
          <span>做同款</span>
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
