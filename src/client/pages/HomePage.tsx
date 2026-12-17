import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Crown,
  Eye,
  Heart,
  LockSimple,
  QrCode,
  Sparkle,
} from "@phosphor-icons/react";
import { TEMPLATES } from "../../shared/templates";
import type { TemplateCategory, TemplateId } from "../../shared/types";
import { Navbar } from "../components/Navbar";
import { AmbientCanvas } from "../components/AmbientCanvas";
import { TemplateRenderer } from "../templates/TemplateRenderer";

const CATEGORIES: { value: TemplateCategory; label: string }[] = [
  { value: "all", label: "全部模板" },
  { value: "love", label: "恋爱表白" },
  { value: "birthday", label: "生日 / 告白" },
  { value: "festival", label: "节气 / 弹窗" },
  { value: "prank", label: "整蛊互动" },
];

const HERO_DEMOS: { id: TemplateId; label: string }[] = [
  { id: "cakeletter", label: "3D 烟花蛋糕" },
  { id: "heartpopups", label: "爱心弹窗墙" },
  { id: "icetree", label: "冰蓝星光树" },
  { id: "heart3d", label: "3D 粒子爱心" },
];

export function HomePage() {
  const [category, setCategory] = useState<TemplateCategory>("all");
  const [heroDemo, setHeroDemo] = useState<TemplateId>("cakeletter");

  const activeHeroTemplate =
    TEMPLATES.find((t) => t.id === heroDemo) || TEMPLATES[0];

  const filtered =
    category === "all"
      ? TEMPLATES
      : TEMPLATES.filter((t) => t.category === category);

  return (
    <div className="min-h-[100dvh] bg-[#0B0C10] text-slate-50">
      <Navbar />

      {/* Split-Screen Atmospheric Hero */}
      <section className="relative overflow-hidden border-b border-white/8">
        <AmbientCanvas kind="stardust" density={42} interactive={false} />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_72%_32%,rgba(244,63,94,0.24),transparent_56%)]" />
        <div className="relative z-10 mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 pb-16 pt-12 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:pb-20 lg:pt-16">
          {/* Left copy stack (strictly <= 4 elements) */}
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-rose-400/25 bg-rose-500/10 px-3.5 py-1 text-xs font-medium text-rose-200">
              <Sparkle size={14} weight="fill" />
              <span>Cloudflare 边缘全栈驱动 · 微信扫码直达</span>
            </div>

            <h1 className="font-serif-editorial mt-5 text-4xl font-bold leading-[1.16] tracking-tight text-white sm:text-5xl lg:text-6xl">
              三分钟写一份
              <br />
              <span className="bg-gradient-to-r from-rose-400 via-pink-300 to-amber-200 bg-clip-text text-transparent">
                让 TA 心动的专属代码
              </span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300">
              零编程门槛，内置 15 款高颜值 3D 与粒子互动模板——真 Three.js 烟花生日蛋糕、粉黄梦幻爱心弹窗墙、冰蓝星光圣诞树与 3D 粒子爱心，一键生成专属短链与海报。
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                to="/create/cakeletter"
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-full bg-rose-500 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-rose-500/30 transition hover:bg-rose-400 active:scale-[0.98]"
              >
                <span>开始免费制作</span>
                <ArrowRight size={16} weight="bold" />
              </Link>
              <Link
                to="/demo/cakeletter"
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-white/15 bg-white/5 px-6 py-3 text-sm font-medium text-slate-100 transition hover:bg-white/10 active:scale-[0.98]"
              >
                <Eye size={16} />
                <span>全屏体验 3D 蛋糕</span>
              </Link>
            </div>
          </div>

          {/* Right: Live interactive phone showcase */}
          <div className="flex flex-col items-center lg:col-span-5">
            <div className="relative h-[490px] w-[278px] overflow-hidden rounded-[36px] border-[6px] border-[#1F2330] bg-[#0B0C10] shadow-2xl shadow-rose-950/40 sm:h-[530px] sm:w-[296px]">
              <div className="pointer-events-none absolute left-1/2 top-2.5 z-30 h-5 w-24 -translate-x-1/2 rounded-full bg-black/80" />
              <TemplateRenderer
                key={activeHeroTemplate.id}
                templateId={activeHeroTemplate.id}
                config={activeHeroTemplate.defaultConfig}
                preview
              />
            </div>

            <div className="mt-4 flex items-center gap-2">
              {HERO_DEMOS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setHeroDemo(item.id)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                    heroDemo === item.id
                      ? "bg-rose-500 text-white"
                      : "border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Template Gallery */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
              全场景爆款互动模板（{TEMPLATES.length} 款）
            </h2>
            <p className="mt-2 text-sm text-slate-400">
              点击任意模板即可修改文案、上传合照与背景音乐，实时预览并永久保存短链
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((c) => (
              <button
                key={c.value}
                type="button"
                onClick={() => setCategory(c.value)}
                className={`rounded-full px-4 py-1.5 text-xs font-medium transition ${
                  category === c.value
                    ? "bg-rose-500 text-white"
                    : "border border-white/10 bg-[#12141B] text-slate-300 hover:border-white/20 hover:text-white"
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>

        {/* Balanced responsive 3-column grid for all 12 templates */}
        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((tpl) => {
            return (
              <div
                key={tpl.id}
                className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-[#12141B] transition hover:border-rose-400/40"
              >
                <div>
                  <div
                    className={`relative h-40 overflow-hidden bg-gradient-to-br p-5 ${tpl.previewGradient}`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="rounded-full border border-white/15 bg-black/35 px-3 py-1 text-[11px] font-medium text-white backdrop-blur-sm">
                        {tpl.categoryLabel}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                          tpl.isPremium
                            ? "bg-amber-400/20 text-amber-200 border border-amber-300/35"
                            : "bg-rose-500/25 text-rose-100 border border-rose-400/30"
                        }`}
                      >
                        {tpl.isPremium && <Crown size={12} weight="fill" />}
                        <span>{tpl.badge}</span>
                      </span>
                    </div>

                    <div className="mt-7">
                      <p className="font-mono-code text-[11px] text-white/60">
                        template://{tpl.id}
                      </p>
                      <h3 className="mt-1 text-lg font-bold text-white">
                        {tpl.name}
                      </h3>
                    </div>
                  </div>

                  <div className="p-5">
                    <p className="text-sm font-medium text-rose-200">
                      {tpl.tagline}
                    </p>
                    <p className="mt-2 text-xs leading-relaxed text-slate-400">
                      {tpl.description}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 border-t border-white/8 px-5 py-4">
                  <Link
                    to={`/create/${tpl.id}`}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-rose-500 px-4 py-2 text-xs font-semibold text-white transition hover:bg-rose-400 active:scale-[0.98]"
                  >
                    <span>制作同款</span>
                    <ArrowRight size={13} weight="bold" />
                  </Link>
                  <Link
                    to={`/demo/${tpl.id}`}
                    className="inline-flex items-center justify-center gap-1 rounded-full border border-white/12 bg-white/5 px-4 py-2 text-xs font-medium text-slate-200 transition hover:bg-white/10"
                  >
                    <Eye size={13} />
                    <span>试看</span>
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Capability Strip (no cards-inside-cards, clean dividers) */}
      <section className="border-t border-white/8 bg-[#0E1016]">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-14 sm:px-6 md:grid-cols-3">
          <div className="flex gap-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-500/15 text-rose-400">
              <QrCode size={20} weight="fill" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white">
                一键生成高清二维码海报
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                前端画布直出 900×1400 质感海报，微信内长按保存，贴在礼物盒或直接发朋友圈都能扫码开启。
              </p>
            </div>
          </div>

          <div className="flex gap-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-500/15 text-rose-400">
              <LockSimple size={20} weight="fill" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white">
                专属暗号保护 + 实时弹幕互动
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                支持设置私人访问密码，未输入暗号前不泄露任何文案与照片；解锁后支持好友实时发弹幕互动。
              </p>
            </div>
          </div>

          <div className="flex gap-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-500/15 text-rose-400">
              <Heart size={20} weight="fill" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white">
                Cloudflare 全栈极速托管
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                作品存 D1、热点走 KV 缓存、照片音频走 R2 零出站费，内置卡密兑换系统方便个人运营变现。
              </p>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-white/8 py-8 text-center text-xs text-slate-500">
        专属代码工坊 · Cloudflare Workers + D1 + KV + R2 全栈复刻版
      </footer>
    </div>
  );
}
