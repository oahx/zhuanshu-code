import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  DeviceMobile,
  Eye,
  Image as ImageIcon,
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
import { createWork, uploadMedia } from "../lib/api";
import { Navbar } from "../components/Navbar";
import { PosterModal } from "../components/PosterModal";
import { TemplateRenderer } from "../templates/TemplateRenderer";

export function CreatePage() {
  const { templateId: paramId } = useParams<{ templateId?: string }>();
  const navigate = useNavigate();

  const template = getTemplateById(paramId || "christmaseve") || TEMPLATES[0];

  const [config, setConfig] = useState<WorkConfig>(() => ({
    ...template.defaultConfig,
  }));
  const [password, setPassword] = useState("");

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
        headline: "平安夜快乐 · 愿岁岁常安",
        subtitle: "Silent Night",
        lines:
          "窗外的雪很轻，但想把最暖的星光留给你。\n这一年辛苦啦，愿圣诞的钟声替你带走所有疲惫。\n平安喜乐，不止今夜。",
        letterBody:
          "又是一年平安夜，窗外的风有些凉，但我把一整棵会发光的星尘圣诞树装进了这个夜晚送给你。\n这一年里你一直很认真地生活，辛苦啦。愿今晚落下的每一片雪花，都替我捎去最温柔的好运。\n平安喜乐，不止今夜。",
      },
      {
        headline: "星河万里，你是冬夜里的光",
        subtitle: "Merry Christmas",
        lines:
          "冬夜很长，但有星光和雪落就很温柔。\n世界很大，装下你就刚刚好。\n圣诞快乐，愿以后的每个冬天都温暖如常。",
        letterBody:
          "冬天虽然很冷，但想到你的时候，连雪夜都变得很温柔。\n希望这棵在屏幕里闪闪发光的圣诞树，能点亮你今晚的心情。\n圣诞快乐，愿你永远自由、热忱、被世界悄悄偏爱。",
      },
      {
        headline: "雪落无声，愿所有好运都偏心你",
        subtitle: "Warm Winter Wish",
        lines:
          "外面的风有点凉，记得多穿一点喝杯热饮。\n愿你新的一岁眼里总有星光，心里总有浪漫。\n平安夜快乐！",
        letterBody:
          "在这个安静的平安夜里，想认真地对你说一声：遇见你真的很开心。\n愿你新的一岁眼里总有星光，心里总有热望，所有的愿望都能如期而至。\n今晚早点休息，做个好梦。",
      },
    ];
    const picked = presets[Math.floor(Math.random() * presets.length)];
    setConfig((prev) => ({
      ...prev,
      headline: picked.headline,
      subtitle: picked.subtitle,
      lines: prev.lines !== undefined ? picked.lines : prev.lines,
      letterBody:
        prev.letterBody !== undefined ? picked.letterBody : prev.letterBody,
    }));
  };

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

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setSubmitError("");
    try {
      const res = await createWork({
        templateId: template.id,
        title: config.headline || `${config.recipient || "你"}的星光礼物`,
        config,
        password: password.trim() || undefined,
      });
      setPublished({
        shareUrl: res.shareUrl,
        title: res.work.title,
        hasPassword: Boolean(password.trim()),
      });
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "生成失败，请重试");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[100dvh] bg-[#05070D] text-slate-50">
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
                    ? "border border-[#f2d699]/60 bg-gradient-to-r from-[#d8b062] via-[#e8c987] to-[#cfa352] font-semibold text-[#130f07] shadow-[0_4px_18px_rgba(232,201,135,0.28)]"
                    : "border border-white/10 bg-[#0d111b] text-slate-300 hover:border-[#e8c987]/35 hover:text-[#FFF7E6]"
                }`}
              >
                <span>{t.shortName}</span>
              </button>
            );
          })}
        </div>

        <div className="mt-4 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left: Editor Form */}
          <form onSubmit={handlePublish} className="space-y-6 lg:col-span-7">
            <div className="rounded-2xl border border-[#e8c987]/18 bg-[#0b0f19] p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h1 className="font-serif-editorial text-xl font-semibold text-[#FFF7E6]">
                    {template.name}
                  </h1>
                  <p className="mt-1 text-xs text-slate-400">
                    {template.tagline}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full border border-[#e8c987]/35 bg-[#e8c987]/12 px-3 py-1 text-xs font-medium text-[#f3d99d]">
                  <span>{template.badge}</span>
                </span>
              </div>
            </div>

            {/* 3-Step Studio Switcher Tabs */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/10 bg-[#0b0f19] p-2">
              <div className="flex flex-1 gap-1.5">
                {[
                  { id: "content" as const, label: "1. 文案与氛围" },
                  { id: "media" as const, label: "2. 音乐与开场" },
                  { id: "privacy" as const, label: "3. 私密暗号" },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex-1 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                      activeTab === tab.id
                        ? "bg-[#e8c987]/18 text-[#FFF3D6] ring-1 ring-[#e8c987]/35"
                        : "text-slate-400 hover:bg-white/5 hover:text-white"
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
                  className="inline-flex items-center gap-1 rounded-xl border border-[#e8c987]/30 bg-[#e8c987]/10 px-3 py-2 text-xs font-medium text-[#f3d99d] transition hover:bg-[#e8c987]/20"
                >
                  <MagicWand size={14} weight="fill" />
                  <span>换组灵感文案</span>
                </button>
              )}
            </div>

            {/* Dynamic Template Fields */}
            <div
              className={`space-y-4 rounded-2xl border border-white/10 bg-[#0b0f19] p-5 ${
                activeTab === "content" ? "block" : "hidden"
              }`}
            >
              <h2 className="text-sm font-semibold text-[#FFF7E6]">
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
                        className="w-full rounded-[10px] border border-white/12 bg-[#05070D] px-3.5 py-2.5 text-sm leading-relaxed text-white placeholder:text-slate-500 focus:border-[#e8c987]/70 focus:outline-none"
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
                        value={
                          typeof rawVal === "string"
                            ? rawVal
                            : field.options[0].value
                        }
                        onChange={(e) => updateField(field.key, e.target.value)}
                        className="w-full rounded-[10px] border border-white/12 bg-[#05070D] px-3.5 py-2.5 text-sm text-white focus:border-[#e8c987]/70 focus:outline-none"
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
                        <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#e8c987]/30 bg-[#e8c987]/10 px-4 py-2 text-xs font-medium text-[#FFF3D6] transition hover:bg-[#e8c987]/20">
                          <UploadSimple size={15} />
                          <span>
                            {uploadingField === field.key
                              ? "压缩上传中..."
                              : imgUrl
                                ? "更换图片"
                                : "上传合照（自动优化）"}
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
                            className="inline-flex items-center gap-1 text-xs text-amber-300 hover:text-amber-200"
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
                          className="h-28 w-28 rounded-xl border border-[#e8c987]/25 object-cover"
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
                              className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/70 text-white hover:bg-amber-500"
                              aria-label="删除照片"
                            >
                              <X size={12} />
                            </button>
                          </div>
                        ))}
                        {urls.length < 4 && (
                          <label className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-white/20 bg-white/[0.03] text-xs text-slate-400 transition hover:border-[#e8c987]/50 hover:text-[#f3d99d]">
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
                      className="w-full rounded-[10px] border border-white/12 bg-[#05070D] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#e8c987]/70 focus:outline-none"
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
                <p className="text-xs text-amber-300">{uploadError}</p>
              )}
            </div>

            {/* BGM & Opening Cover */}
            <div
              className={`space-y-4 rounded-2xl border border-white/10 bg-[#0b0f19] p-5 ${
                activeTab === "media" ? "block" : "hidden"
              }`}
            >
              <div className="flex items-center gap-2 text-sm font-semibold text-[#FFF7E6]">
                <MusicNotes size={17} className="text-[#e8c987]" />
                <span>背景音乐与开场提示</span>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-200">
                  内置八音盒旋律（点击点亮后轻柔响起）
                </label>
                <select
                  value={config.bgmPreset}
                  onChange={(e) =>
                    updateField("bgmPreset", e.target.value as BgmPreset)
                  }
                  className="w-full rounded-[10px] border border-white/12 bg-[#05070D] px-3.5 py-2.5 text-sm text-white focus:border-[#e8c987]/70 focus:outline-none"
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
                  自定义背景音乐（可选，支持上传 MP3/M4A）
                </label>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#e8c987]/30 bg-[#e8c987]/10 px-4 py-2 text-xs font-medium text-[#FFF3D6] transition hover:bg-[#e8c987]/20">
                    <UploadSimple size={15} />
                    <span>
                      {uploadingField === "customAudioUrl"
                        ? "上传音频中..."
                        : config.customAudioUrl
                          ? "更换音频文件"
                          : "上传专属配乐 (≤8MB)"}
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
                      className="inline-flex items-center gap-1 text-xs text-amber-300"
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
                  开场按钮提示语
                </label>
                <input
                  type="text"
                  maxLength={40}
                  value={config.coverPrompt || ""}
                  onChange={(e) => updateField("coverPrompt", e.target.value)}
                  placeholder="例如：点亮这棵平安夜圣诞树"
                  className="w-full rounded-[10px] border border-white/12 bg-[#05070D] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#e8c987]/70 focus:outline-none"
                />
              </div>
            </div>

            {/* Optional Private Passphrase */}
            <div
              className={`space-y-4 rounded-2xl border border-white/10 bg-[#0b0f19] p-5 ${
                activeTab === "privacy" ? "block" : "hidden"
              }`}
            >
              <div className="flex items-center gap-2 text-sm font-semibold text-[#FFF7E6]">
                <LockSimple size={17} className="text-[#e8c987]" />
                <span>私密暗号保护（可选）</span>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-200">
                  专属暗号（留空则打开链接直接欣赏）
                </label>
                <input
                  type="text"
                  maxLength={24}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="例如：1224 或你们的纪念日"
                  className="w-full rounded-[10px] border border-white/12 bg-[#05070D] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#e8c987]/70 focus:outline-none"
                />
                <p className="text-[11px] text-slate-400">
                  设置后，只有输入正确暗号才能看到里面的星光画面和手写信。
                </p>
              </div>
            </div>

            {submitError && (
              <div className="rounded-xl border border-amber-400/40 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
                {submitError}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-full border border-[#f2d699]/60 bg-gradient-to-r from-[#d8b062] via-[#e8c987] to-[#cfa352] px-6 py-3.5 text-sm font-semibold text-[#130f07] shadow-[0_8px_30px_rgba(232,201,135,0.28)] transition hover:brightness-110 active:scale-[0.99] disabled:opacity-60"
            >
              <Sparkle size={18} weight="fill" />
              <span>
                {submitting ? "正在封存这份星光礼物..." : "生成专属链接送给 TA"}
              </span>
            </button>
          </form>

          {/* Right: Sticky Live Preview (Desktop) */}
          <div className="hidden lg:col-span-5 lg:block">
            <div className="sticky top-24 flex flex-col items-center">
              <div className="mb-3 flex items-center gap-2 text-xs text-slate-400">
                <DeviceMobile size={15} className="text-[#e8c987]" />
                <span>实时预览（可拖拽旋转 3D 画面，修改左侧即时生效）</span>
              </div>

              <div className="relative h-[640px] w-[348px] overflow-hidden rounded-[36px] border border-[#e8c987]/25 bg-[#05070D] shadow-[0_30px_90px_rgba(0,0,0,0.75)] ring-1 ring-white/10">
                <TemplateRenderer
                  templateId={template.id}
                  config={config}
                  preview
                />
              </div>

              <button
                type="button"
                onClick={() => setFullPreviewOpen(true)}
                className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-[#e8c987]/25 bg-[#e8c987]/8 px-5 py-2 text-xs font-medium text-[#FFF3D6] transition hover:bg-[#e8c987]/18"
              >
                <Eye size={14} />
                <span>全屏沉浸预览</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Desktop Fullscreen Interactive Preview Modal */}
      {fullPreviewOpen && (
        <div className="fixed inset-0 z-50 bg-[#05070D]">
          <button
            type="button"
            onClick={() => setFullPreviewOpen(false)}
            className="fixed right-5 top-5 z-50 inline-flex items-center gap-1.5 rounded-full border border-[#e8c987]/35 bg-[#0b101d]/80 px-4 py-2 text-xs font-medium text-[#FFF3D6] backdrop-blur-md transition hover:bg-[#141c2f]"
          >
            <X size={14} />
            <span>退出全屏</span>
          </button>
          <TemplateRenderer templateId={template.id} config={config} />
        </div>
      )}

      {/* Mobile floating preview toggle */}
      <button
        type="button"
        onClick={() => setMobilePreviewOpen(true)}
        className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-1.5 rounded-full border border-[#e8c987]/40 bg-[#0d1220]/95 px-4 py-2.5 text-xs font-semibold text-[#FFF3D6] shadow-xl backdrop-blur-md lg:hidden"
      >
        <DeviceMobile size={16} className="text-[#e8c987]" />
        <span>实时预览</span>
      </button>

      {mobilePreviewOpen && (
        <div
          onClick={() => setMobilePreviewOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md lg:hidden"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative h-[82dvh] w-full max-w-[360px] overflow-hidden rounded-[32px] border border-[#e8c987]/30 bg-[#05070D]"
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
