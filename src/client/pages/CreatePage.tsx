import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  CheckCircle,
  Crown,
  DeviceMobile,
  Eye,
  Image as ImageIcon,
  Key,
  LockSimple,
  MagicWand,
  MusicNotes,
  Sparkle,
  Trash,
  UploadSimple,
  X,
} from "@phosphor-icons/react";
import { BGM_OPTIONS, TEMPLATES, getTemplateById } from "../../shared/templates";
import type { BgmPreset, TemplateId, WorkConfig } from "../../shared/types";
import { createWork, uploadMedia, verifyRedeemCode } from "../lib/api";
import { Navbar } from "../components/Navbar";
import { PosterModal } from "../components/PosterModal";
import { TemplateRenderer } from "../templates/TemplateRenderer";

export function CreatePage() {
  const { templateId: paramId } = useParams<{ templateId?: string }>();
  const navigate = useNavigate();

  const template = getTemplateById(paramId || "cakeletter") || TEMPLATES[0];

  const [config, setConfig] = useState<WorkConfig>(() => ({
    ...template.defaultConfig,
  }));
  const [password, setPassword] = useState("");
  const [redeemCode, setRedeemCode] = useState("");
  const [redeemStatus, setRedeemStatus] = useState<{
    checked: boolean;
    valid: boolean;
    message: string;
  } | null>(null);
  const [hideWatermark, setHideWatermark] = useState(false);

  const [uploadingField, setUploadingField] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [mobilePreviewOpen, setMobilePreviewOpen] = useState(false);
  const [fullPreviewOpen, setFullPreviewOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"content" | "media" | "privacy">(
    "content"
  );

  const [published, setPublished] = useState<{
    shareUrl: string;
    title: string;
    hasPassword: boolean;
  } | null>(null);

  const applyInspirationPreset = () => {
    const presets = [
      {
        headline: "星河万里，你是我的唯一偏爱",
        subtitle: "所有温柔与浪漫，都想毫无保留地奔向你",
        lines:
          "遇见你之后，连风吹过来的方向都是甜的。\n世界很大，但装下你就刚刚好。\n以后的春夏秋冬，都想和你一起慢慢走。",
      },
      {
        headline: "岁岁常欢愉 · 生日快乐",
        subtitle: "愿你眼里总有光芒，永远自由热烈",
        lines:
          "这一年辛苦啦，谢谢你一直那么认真地生活。\n新的一岁，愿所有好运都偏心于你。\n不管几岁，在我这里你永远可以做小朋友。",
      },
      {
        headline: "降温啦，把满屏温柔都寄给你",
        subtitle: "记得多穿一点，想我的时候随时发消息",
        lines:
          "外面的风有点凉，记得围好围巾喝杯热奶茶。\n累了就停下来靠一会儿，我一直都在。\n今天也要顺顺利利，把烦恼全部清空！",
      },
    ];
    const picked = presets[Math.floor(Math.random() * presets.length)];
    setConfig((prev) => ({
      ...prev,
      headline: picked.headline,
      subtitle: picked.subtitle,
      lines: prev.lines !== undefined ? picked.lines : prev.lines,
    }));
  };

  // Sync defaults when switching templates
  useEffect(() => {
    setConfig({ ...template.defaultConfig });
    setSubmitError("");
  }, [template.id]);

  const updateField = (key: string, value: string | string[]) => {
    setConfig((prev) => ({ ...prev, [key]: value }));
  };

  const handleSelectTemplate = (id: TemplateId) => {
    navigate(`/create/${id}`);
  };

  const handleFileUpload = async (
    fieldKey: string,
    file: File,
    mode: "single-image" | "gallery-image" | "audio"
  ) => {
    setUploadingField(fieldKey);
    setUploadError("");
    try {
      const res = await uploadMedia(file);
      if (mode === "single-image") {
        updateField(fieldKey, res.url);
      } else if (mode === "audio") {
        updateField("customAudioUrl", res.url);
      } else {
        const current = config.galleryUrls || [];
        if (current.length < 4) {
          updateField("galleryUrls", [...current, res.url]);
        }
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "上传失败");
    } finally {
      setUploadingField(null);
    }
  };

  const handleCheckRedeem = async () => {
    const code = redeemCode.trim().toUpperCase();
    if (!code) return;
    const res = await verifyRedeemCode(code);
    setRedeemStatus({
      checked: true,
      valid: res.valid,
      message: res.message,
    });
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setSubmitError("");
    try {
      const res = await createWork({
        templateId: template.id,
        title: config.headline || `${config.recipient || "你"}的专属代码`,
        config,
        password: password.trim() || undefined,
        hideWatermark,
        redeemCode: redeemCode.trim().toUpperCase() || undefined,
      });
      setPublished({
        shareUrl: res.shareUrl,
        title: res.work.title,
        hasPassword: Boolean(password.trim()),
      });
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "发布失败，请重试");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[100dvh] bg-[#0B0C10] text-slate-50">
      <Navbar />

      <div className="mx-auto max-w-7xl px-4 pb-24 pt-6 sm:px-6 lg:pb-14">
        {/* Template Switcher Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-3">
          {TEMPLATES.map((t) => {
            const active = t.id === template.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => handleSelectTemplate(t.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium transition ${
                  active
                    ? "bg-rose-500 text-white shadow-md shadow-rose-500/25"
                    : "border border-white/10 bg-[#12141B] text-slate-300 hover:border-white/25 hover:text-white"
                }`}
              >
                {t.isPremium && <Crown size={13} weight="fill" />}
                <span>{t.shortName}</span>
              </button>
            );
          })}
        </div>

        <div className="mt-4 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left: Editor Form */}
          <form
            onSubmit={handlePublish}
            className="space-y-6 lg:col-span-7"
          >
            {/* Header info */}
            <div className="rounded-2xl border border-white/10 bg-[#12141B] p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h1 className="text-xl font-bold text-white">
                    {template.name}
                  </h1>
                  <p className="mt-1 text-xs text-slate-400">
                    {template.tagline}
                  </p>
                </div>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${
                    template.isPremium
                      ? "border border-amber-300/35 bg-amber-400/15 text-amber-200"
                      : "border border-rose-400/30 bg-rose-500/15 text-rose-200"
                  }`}
                >
                  {template.isPremium && <Crown size={13} weight="fill" />}
                  <span>{template.badge}</span>
                </span>
              </div>
            </div>

            {/* Clean 3-Step Studio Switcher Tabs */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/10 bg-[#12141B] p-2">
              <div className="flex flex-1 gap-1.5">
                {[
                  { id: "content" as const, label: "1. 文案与效果" },
                  { id: "media" as const, label: "2. 音乐与开屏" },
                  { id: "privacy" as const, label: "3. 暗号与卡密" },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex-1 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                      activeTab === tab.id
                        ? "bg-rose-500 text-white shadow-md shadow-rose-500/25"
                        : "text-slate-300 hover:bg-white/6 hover:text-white"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              {activeTab === "content" && (
                <button
                  type="button"
                  onClick={applyInspirationPreset}
                  className="inline-flex items-center gap-1 rounded-xl border border-rose-400/30 bg-rose-500/12 px-3 py-2 text-xs font-medium text-rose-200 transition hover:bg-rose-500/20"
                >
                  <MagicWand size={14} weight="fill" />
                  <span>换组文案</span>
                </button>
              )}
            </div>

            {/* Dynamic Template Fields */}
            <div
              className={`space-y-4 rounded-2xl border border-white/10 bg-[#12141B] p-5 ${
                activeTab === "content" ? "block" : "hidden"
              }`}
            >
              <h2 className="text-sm font-semibold text-white">
                自定义内容与文案
              </h2>

              {template.fields.map((field) => {
                const rawVal = config[field.key];

                if (field.type === "textarea") {
                  return (
                    <div key={field.key} className="space-y-1.5">
                      <label className="block text-xs font-medium text-slate-200">
                        {field.label}
                      </label>
                      <textarea
                        rows={field.rows || 4}
                        maxLength={field.maxLength}
                        placeholder={field.placeholder}
                        value={typeof rawVal === "string" ? rawVal : ""}
                        onChange={(e) => updateField(field.key, e.target.value)}
                        className="w-full rounded-[10px] border border-white/12 bg-[#0B0C10] px-3.5 py-2.5 text-sm leading-relaxed text-white placeholder:text-slate-500 focus:border-rose-400 focus:outline-none"
                      />
                      {field.helper && (
                        <p className="text-[11px] text-slate-400">
                          {field.helper}
                        </p>
                      )}
                    </div>
                  );
                }

                if (field.type === "select" && field.options) {
                  return (
                    <div key={field.key} className="space-y-1.5">
                      <label className="block text-xs font-medium text-slate-200">
                        {field.label}
                      </label>
                      <select
                        value={typeof rawVal === "string" ? rawVal : field.options[0].value}
                        onChange={(e) => updateField(field.key, e.target.value)}
                        className="w-full rounded-[10px] border border-white/12 bg-[#0B0C10] px-3.5 py-2.5 text-sm text-white focus:border-rose-400 focus:outline-none"
                      >
                        {field.options.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  );
                }

                if (field.type === "image") {
                  const imgUrl = typeof rawVal === "string" ? rawVal : "";
                  return (
                    <div key={field.key} className="space-y-2">
                      <label className="block text-xs font-medium text-slate-200">
                        {field.label}
                      </label>
                      <div className="flex flex-wrap items-center gap-3">
                        <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/15 bg-white/6 px-4 py-2 text-xs font-medium text-white transition hover:bg-white/12">
                          <UploadSimple size={15} />
                          <span>
                            {uploadingField === field.key
                              ? "压缩上传至边缘存储中..."
                              : imgUrl
                                ? "更换图片"
                                : "上传合照（自动 WebP 压缩）"}
                          </span>
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp,image/gif"
                            className="hidden"
                            disabled={uploadingField !== null}
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                void handleFileUpload(
                                  field.key,
                                  file,
                                  "single-image"
                                );
                              }
                              e.target.value = "";
                            }}
                          />
                        </label>
                        {imgUrl && (
                          <button
                            type="button"
                            onClick={() => updateField(field.key, "")}
                            className="inline-flex items-center gap-1 text-xs text-rose-400 hover:text-rose-300"
                          >
                            <Trash size={14} />
                            <span>移除</span>
                          </button>
                        )}
                      </div>
                      {imgUrl && (
                        <img
                          src={imgUrl}
                          alt="已上传图片预览"
                          className="h-28 w-28 rounded-xl border border-white/10 object-cover"
                        />
                      )}
                      {field.helper && (
                        <p className="text-[11px] text-slate-400">
                          {field.helper}
                        </p>
                      )}
                    </div>
                  );
                }

                if (field.type === "images") {
                  const urls = config.galleryUrls || [];
                  return (
                    <div key={field.key} className="space-y-2">
                      <label className="block text-xs font-medium text-slate-200">
                        {field.label}（{urls.length}/4）
                      </label>
                      <div className="grid grid-cols-4 gap-2.5">
                        {urls.map((u, idx) => (
                          <div
                            key={`${idx}-${u}`}
                            className="relative aspect-square overflow-hidden rounded-xl border border-white/10"
                          >
                            <img
                              src={u}
                              alt={`相册 ${idx + 1}`}
                              className="h-full w-full object-cover"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                updateField(
                                  "galleryUrls",
                                  urls.filter((_, i) => i !== idx)
                                )
                              }
                              className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/70 text-white hover:bg-rose-500"
                              aria-label="删除照片"
                            >
                              <X size={12} />
                            </button>
                          </div>
                        ))}
                        {urls.length < 4 && (
                          <label className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-white/20 bg-white/[0.03] text-xs text-slate-400 transition hover:border-rose-400/50 hover:text-rose-200">
                            <ImageIcon size={20} />
                            <span>
                              {uploadingField === field.key ? "上传中" : "添加"}
                            </span>
                            <input
                              type="file"
                              accept="image/jpeg,image/png,image/webp,image/gif"
                              className="hidden"
                              disabled={uploadingField !== null}
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  void handleFileUpload(
                                    field.key,
                                    file,
                                    "gallery-image"
                                  );
                                }
                                e.target.value = "";
                              }}
                            />
                          </label>
                        )}
                      </div>
                      {field.helper && (
                        <p className="text-[11px] text-slate-400">
                          {field.helper}
                        </p>
                      )}
                    </div>
                  );
                }

                return (
                  <div key={field.key} className="space-y-1.5">
                    <label className="block text-xs font-medium text-slate-200">
                      {field.label}
                    </label>
                    <input
                      type={field.type === "date" ? "date" : "text"}
                      required={field.required}
                      maxLength={field.maxLength}
                      placeholder={field.placeholder}
                      value={typeof rawVal === "string" ? rawVal : ""}
                      onChange={(e) => updateField(field.key, e.target.value)}
                      className="w-full rounded-[10px] border border-white/12 bg-[#0B0C10] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-rose-400 focus:outline-none"
                    />
                    {field.helper && (
                      <p className="text-[11px] text-slate-400">
                        {field.helper}
                      </p>
                    )}
                  </div>
                );
              })}

              {uploadError && (
                <p className="text-xs text-rose-400">{uploadError}</p>
              )}
            </div>

            {/* BGM & Opening Cover */}
            <div
              className={`space-y-4 rounded-2xl border border-white/10 bg-[#12141B] p-5 ${
                activeTab === "media" ? "block" : "hidden"
              }`}
            >
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <MusicNotes size={17} className="text-rose-400" />
                <span>背景音乐与微信开屏引导</span>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-200">
                  内置音乐盒旋律（微信点击拆开后自动播放）
                </label>
                <select
                  value={config.bgmPreset}
                  onChange={(e) =>
                    updateField("bgmPreset", e.target.value as BgmPreset)
                  }
                  className="w-full rounded-[10px] border border-white/12 bg-[#0B0C10] px-3.5 py-2.5 text-sm text-white focus:border-rose-400 focus:outline-none"
                >
                  {BGM_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-200">
                  自定义背景音乐（可选，上传 MP3/M4A 存入边缘存储）
                </label>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/15 bg-white/6 px-4 py-2 text-xs font-medium text-white transition hover:bg-white/12">
                    <UploadSimple size={15} />
                    <span>
                      {uploadingField === "customAudioUrl"
                        ? "上传音频中..."
                        : config.customAudioUrl
                          ? "更换音频文件"
                          : "上传专属情歌 (≤8MB)"}
                    </span>
                    <input
                      type="file"
                      accept="audio/mpeg,audio/mp3,audio/mp4,audio/ogg,audio/wav"
                      className="hidden"
                      disabled={uploadingField !== null}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          void handleFileUpload("customAudioUrl", file, "audio");
                        }
                        e.target.value = "";
                      }}
                    />
                  </label>
                  {config.customAudioUrl && (
                    <button
                      type="button"
                      onClick={() => updateField("customAudioUrl", "")}
                      className="inline-flex items-center gap-1 text-xs text-rose-400"
                    >
                      <Trash size={14} />
                      <span>恢复内置旋律</span>
                    </button>
                  )}
                </div>
                {config.customAudioUrl && (
                  <p className="font-mono-code text-[11px] text-emerald-300">
                    已绑定自定义音频：{config.customAudioUrl}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-200">
                  开屏信封引导语
                </label>
                <input
                  type="text"
                  maxLength={40}
                  value={config.coverPrompt || ""}
                  onChange={(e) => updateField("coverPrompt", e.target.value)}
                  placeholder="例如：为你写了一段专属代码惊喜"
                  className="w-full rounded-[10px] border border-white/12 bg-[#0B0C10] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-rose-400 focus:outline-none"
                />
              </div>
            </div>

            {/* Password & VIP Redeem Code */}
            <div
              className={`space-y-4 rounded-2xl border border-white/10 bg-[#12141B] p-5 ${
                activeTab === "privacy" ? "block" : "hidden"
              }`}
            >
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <LockSimple size={17} className="text-rose-400" />
                <span>隐私暗号与卡密特权</span>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-200">
                  访问密码 / 专属暗号（留空则所有人扫码直接看）
                </label>
                <input
                  type="text"
                  maxLength={24}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="例如：0520 或 TA 的生日，服务端加盐哈希存储"
                  className="w-full rounded-[10px] border border-white/12 bg-[#0B0C10] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-rose-400 focus:outline-none"
                />
              </div>

              <div className="space-y-2 border-t border-white/8 pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-200">
                    <Key size={14} className="text-amber-300" />
                    <span>
                      VIP 卡密兑换码
                      {template.isPremium
                        ? "（当前为 VIP 模板，发布必填）"
                        : "（可选，用于隐藏底部「一键同款」标识）"}
                    </span>
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setRedeemCode("DEMO-VIP-2026");
                      setRedeemStatus(null);
                    }}
                    className="text-[11px] text-rose-300 underline decoration-rose-400/40 underline-offset-2 hover:text-rose-200"
                  >
                    填入测试体验码 DEMO-VIP-2026
                  </button>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={redeemCode}
                    onChange={(e) => {
                      setRedeemCode(e.target.value.toUpperCase());
                      setRedeemStatus(null);
                    }}
                    placeholder="输入卡密，如 DEMO-VIP-2026"
                    className="min-w-0 flex-1 rounded-[10px] border border-white/12 bg-[#0B0C10] px-3.5 py-2.5 font-mono-code text-sm text-white placeholder:text-slate-500 focus:border-rose-400 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleCheckRedeem}
                    disabled={!redeemCode.trim()}
                    className="shrink-0 rounded-full border border-white/15 bg-white/8 px-4 py-2 text-xs font-medium text-white transition hover:bg-white/15 disabled:opacity-40"
                  >
                    校验卡密
                  </button>
                </div>

                {redeemStatus && (
                  <p
                    className={`flex items-center gap-1.5 text-xs ${
                      redeemStatus.valid ? "text-emerald-300" : "text-rose-400"
                    }`}
                  >
                    {redeemStatus.valid && (
                      <CheckCircle size={14} weight="fill" />
                    )}
                    <span>{redeemStatus.message}</span>
                  </p>
                )}

                <label className="mt-2 flex cursor-pointer items-center gap-2.5 pt-1 text-xs text-slate-300">
                  <input
                    type="checkbox"
                    checked={hideWatermark}
                    onChange={(e) => setHideWatermark(e.target.checked)}
                    className="h-4 w-4 rounded border-white/20 bg-[#0B0C10] accent-rose-500"
                  />
                  <span>隐藏观看页底部「一键同款」悬浮按钮（需有效 VIP 卡密）</span>
                </label>
              </div>
            </div>

            {submitError && (
              <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
                {submitError}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-rose-500 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-rose-500/30 transition hover:bg-rose-400 active:scale-[0.99] disabled:opacity-60"
            >
              <Sparkle size={18} weight="fill" />
              <span>
                {submitting
                  ? "正在写入 Cloudflare D1 并生成短链..."
                  : "一键生成专属代码短链与海报"}
              </span>
            </button>
          </form>

          {/* Right: Sticky Live Phone Mockup (Desktop) */}
          <div className="hidden lg:col-span-5 lg:block">
            <div className="sticky top-24 flex flex-col items-center">
              <div className="mb-3 flex items-center gap-2 text-xs text-slate-400">
                <DeviceMobile size={15} className="text-rose-400" />
                <span>实时手机预览（修改左侧内容即时生效）</span>
              </div>

              <div className="relative h-[620px] w-[328px] overflow-hidden rounded-[42px] border-[7px] border-[#1F2330] bg-[#0B0C10] shadow-2xl shadow-rose-950/40">
                <div className="pointer-events-none absolute left-1/2 top-2.5 z-30 h-5 w-24 -translate-x-1/2 rounded-full bg-black/80" />
                <TemplateRenderer
                  templateId={template.id}
                  config={config}
                  preview
                />
              </div>

              <button
                type="button"
                onClick={() => setFullPreviewOpen(true)}
                className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/6 px-4 py-2 text-xs font-medium text-slate-200 transition hover:bg-white/12"
              >
                <Eye size={14} />
                <span>全屏沉浸预览当前效果</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Desktop Fullscreen Interactive Preview Modal */}
      {fullPreviewOpen && (
        <div className="fixed inset-0 z-50 bg-[#05060A]">
          <button
            type="button"
            onClick={() => setFullPreviewOpen(false)}
            className="fixed right-5 top-5 z-50 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/70 px-4 py-2 text-xs font-semibold text-white backdrop-blur-md transition hover:bg-black/90"
          >
            <X size={14} />
            <span>退出全屏预览</span>
          </button>
          <TemplateRenderer templateId={template.id} config={config} />
        </div>
      )}

      {/* Mobile floating preview toggle */}
      <button
        type="button"
        onClick={() => setMobilePreviewOpen(true)}
        className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-1.5 rounded-full border border-rose-400/40 bg-[#12141B]/95 px-4 py-2.5 text-xs font-semibold text-white shadow-xl backdrop-blur-md lg:hidden"
      >
        <DeviceMobile size={16} className="text-rose-400" />
        <span>实时预览</span>
      </button>

      {mobilePreviewOpen && (
        <div
          onClick={() => setMobilePreviewOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md lg:hidden"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative h-[82dvh] w-full max-w-[360px] overflow-hidden rounded-[32px] border-4 border-[#1F2330] bg-[#0B0C10]"
          >
            <button
              type="button"
              onClick={() => setMobilePreviewOpen(false)}
              className="absolute right-3 top-3 z-50 flex h-8 w-8 items-center justify-center rounded-full bg-black/70 text-white"
              aria-label="关闭预览"
            >
              <X size={16} />
            </button>
            <TemplateRenderer
              templateId={template.id}
              config={config}
              preview
            />
          </div>
        </div>
      )}

      {/* Published Result + QR Poster Modal */}
      <PosterModal
        open={Boolean(published)}
        onClose={() => setPublished(null)}
        shareUrl={published?.shareUrl || ""}
        title={published?.title || config.headline}
        recipient={config.recipient}
        sender={config.sender}
        templateName={template.shortName}
        hasPassword={published?.hasPassword}
      />
    </div>
  );
}
