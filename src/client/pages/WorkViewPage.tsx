import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowCounterClockwise,
  Gift,
  MusicNotes,
  MusicNotesSimple,
  QrCode,
} from "@phosphor-icons/react";
import { getTemplateById } from "../../shared/templates";
import type { TemplateId, WorkRecord } from "../../shared/types";
import { fetchWork, unlockWork } from "../lib/api";
import { BgmPlayer } from "../lib/audio";
import { PosterModal } from "../components/PosterModal";
import { AmbientCanvas } from "../components/AmbientCanvas";
import { TemplateRenderer } from "../templates/TemplateRenderer";

interface Props {
  demoMode?: boolean;
}

// These flagship scenes open immediately with their own in-scene cinematic ritual
const SELF_STAGING_TEMPLATES = new Set<TemplateId>([
  "christmaseve",
  "icetree",
  "cakeletter",
  "heartpopups",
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
    const tpl = getTemplateById(templateId || "christmaseve");
    if (!tpl) return null;
    return {
      id: `demo-${tpl.id}`,
      templateId: tpl.id,
      title: tpl.defaultConfig.headline,
      config: tpl.defaultConfig,
      isPremium: false,
      hideWatermark: true,
      views: 1,
      createdAt: Date.now(),
      expiresAt: null,
    };
  });

  const [entered, setEntered] = useState(() =>
    demoMode
      ? SELF_STAGING_TEMPLATES.has(
          (templateId as TemplateId) || "christmaseve"
        )
      : false
  );
  const [musicOn, setMusicOn] = useState(false);
  const [posterOpen, setPosterOpen] = useState(false);
  const [replayToken, setReplayToken] = useState(0);

  useEffect(() => {
    if (!demoMode) return;
    const tpl = getTemplateById(templateId || "christmaseve");
    if (!tpl) {
      setError("模板不存在");
      return;
    }
    setWork({
      id: `demo-${tpl.id}`,
      templateId: tpl.id,
      title: tpl.defaultConfig.headline,
      config: tpl.defaultConfig,
      isPremium: false,
      hideWatermark: true,
      views: 1,
      createdAt: Date.now(),
      expiresAt: null,
    });
    setEntered(SELF_STAGING_TEMPLATES.has(tpl.id));
    document.title = tpl.defaultConfig.headline || tpl.shortName;
  }, [demoMode, templateId]);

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
          document.title = res.title || "星光惊喜";
        } else {
          setWork(res.work);
          setEntered(SELF_STAGING_TEMPLATES.has(res.work.templateId));
          document.title = res.work.title || "星光工坊";
        }
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "无法打开这份星光礼物");
      })
      .finally(() => setLoading(false));
  }, [demoMode, id]);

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
      document.title = res.work.title || "星光工坊";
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
      <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-[#05070D] px-6 text-center">
        <div className="h-10 w-10 animate-pulse rounded-full bg-[#e8c987]/25" />
        <p className="mt-4 font-serif-editorial text-xs tracking-widest text-[#d6bc84]/80">
          正在点亮星光...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-[#05070D] px-6 text-center">
        <h1 className="font-serif-editorial text-xl font-semibold text-[#FFF7E6]">
          {error}
        </h1>
        <p className="mt-2 text-xs text-slate-400">
          链接可能已失效，可以返回展厅重新挑选或定制一份新的礼物
        </p>
        <Link
          to="/"
          className="mt-6 rounded-full border border-[#e8c987]/40 bg-[#e8c987]/15 px-6 py-2.5 text-xs font-medium text-[#FFF3D6] transition hover:bg-[#e8c987]/25"
        >
          返回作品展厅
        </Link>
      </div>
    );
  }

  if (lockedMeta) {
    return (
      <div
        style={{
          background:
            "radial-gradient(ellipse at 50% 35%, #161d34 0%, #090d1a 55%, #04060c 100%)",
        }}
        className="relative flex min-h-[100dvh] flex-col items-center justify-center overflow-hidden px-6 text-center"
      >
        <AmbientCanvas kind="stardust" density={48} interactive={false} />
        <div className="glass-luxe relative z-10 w-full max-w-xs rounded-2xl p-7">
          <p className="font-script-luxe text-3xl text-[#e8c987]">
            Secret Whisper
          </p>
          <h1 className="font-serif-editorial mt-2 text-xl font-semibold tracking-wide text-[#FFF7E6]">
            {lockedMeta.title || "专属星光惊喜"}
          </h1>

          <form onSubmit={handleUnlockPassword} className="mt-6 space-y-3">
            <input
              type="password"
              value={passInput}
              onChange={(e) => setPassInput(e.target.value)}
              placeholder="输入我们的专属暗号"
              autoFocus
              className="w-full rounded-xl border border-[#e8c987]/30 bg-black/40 px-4 py-3 text-center text-sm tracking-widest text-[#FFF7E6] placeholder:tracking-normal placeholder:text-slate-400 focus:border-[#e8c987] focus:outline-none"
            />
            {passError && (
              <p className="text-xs font-medium text-amber-300">{passError}</p>
            )}
            <button
              type="submit"
              disabled={unlocking || !passInput.trim()}
              className="w-full rounded-xl bg-gradient-to-r from-[#d8b062] via-[#e8c987] to-[#cfa352] py-3 text-sm font-semibold text-[#130f07] shadow-lg transition hover:brightness-110 active:scale-[0.98] disabled:opacity-60"
            >
              {unlocking ? "正在解锁..." : "开启惊喜"}
            </button>
          </form>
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
    : "border-[#e8c987]/25 bg-[#0b111d]/72 text-[#e8d5ad] hover:border-[#e8c987]/55 hover:bg-[#141e30] hover:text-white";

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-[#05070D]">
      {!entered && (
        <div
          onClick={handleEnterExperience}
          className="fixed inset-0 z-50 flex cursor-pointer flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-[#121626] via-[#070912] to-[#04050a] px-6 text-center select-none"
        >
          <AmbientCanvas kind="stardust" density={64} interactive={false} />
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(232,201,135,0.22),transparent_56%)]" />

          <div className="relative z-10 flex max-w-sm flex-col items-center">
            <span className="rounded-full border border-[#e8c987]/30 bg-black/40 px-4 py-1 text-xs font-medium tracking-widest text-[#f3d99d] backdrop-blur-md">
              To {work.config.recipient || "最特别的人"}
            </span>

            <h1 className="font-serif-editorial mt-5 text-3xl font-semibold leading-snug tracking-wide text-[#FFF7E6] drop-shadow-[0_4px_26px_rgba(232,201,135,0.45)]">
              {work.config.coverPrompt || "为你准备了一份星光惊喜"}
            </h1>

            <div className="relative mt-10 flex h-28 w-28 items-center justify-center">
              <span className="animate-ripple-ring pointer-events-none absolute inset-0 rounded-full border border-[#e8c987]/60" />
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleEnterExperience();
                }}
                className="flex h-24 w-24 flex-col items-center justify-center rounded-full border border-[#f5dfa9]/70 bg-gradient-to-br from-[#d9b265] via-[#c79543] to-[#8f6525] text-[#140e06] shadow-[0_0_48px_rgba(232,201,135,0.45)] transition hover:scale-105 active:scale-95"
              >
                <Gift size={26} weight="fill" />
                <span className="mt-1 text-[11px] font-semibold tracking-wider">
                  轻触开启
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {entered && (
        <TemplateRenderer
          templateId={work.templateId}
          config={work.config}
          onRequestMusicStart={startMusic}
          replayToken={replayToken}
        />
      )}

      {/* Minimalist Top-Right Circular Control Discs (pure, zero commercial watermarks) */}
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
              onClick={() => setPosterOpen(true)}
              className={`flex h-9 w-9 items-center justify-center rounded-full border backdrop-blur-md transition ${discClass}`}
              aria-label="保存分享二维码"
              title="保存分享二维码"
            >
              <QrCode size={16} />
            </button>
          )}
        </div>
      )}

      <PosterModal
        open={posterOpen}
        onClose={() => setPosterOpen(false)}
        shareUrl={shareUrl}
        title={work.title}
        recipient={work.config.recipient}
        sender={work.config.sender}
        templateName={tplMeta?.shortName || "星光礼物"}
      />
    </div>
  );
}
