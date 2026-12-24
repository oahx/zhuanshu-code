import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Eye,
  LockSimple,
  MusicNotes,
  Sparkle,
  StarFour,
} from "@phosphor-icons/react";
import { TEMPLATES } from "../../shared/templates";
import type { TemplateCategory, TemplateId } from "../../shared/types";
import { Navbar } from "../components/Navbar";
import { AmbientCanvas } from "../components/AmbientCanvas";
import { TemplateRenderer } from "../templates/TemplateRenderer";
import { TemplatePosterArt } from "../components/TemplatePosterArt";

const CATEGORIES: { value: TemplateCategory; label: string }[] = [
  { value: "all", label: "全部作品" },
  { value: "festival", label: "平安夜 / 节日" },
  { value: "love", label: "浪漫表白" },
  { value: "birthday", label: "生日惊喜" },
  { value: "prank", label: "趣味互动" },
];

const HERO_DEMOS: { id: TemplateId; label: string }[] = [
  { id: "christmaseve", label: "平安夜鎏金树" },
  { id: "snowglobe", label: "3D 雪花水晶球" },
  { id: "countdown", label: "2027 跨年烟花" },
  { id: "icetree", label: "极光冰蓝树" },
];

export function HomePage() {
  const [category, setCategory] = useState<TemplateCategory>("all");
  const [heroDemo, setHeroDemo] = useState<TemplateId>("christmaseve");

  const activeHeroTemplate =
    TEMPLATES.find((t) => t.id === heroDemo) || TEMPLATES[0];

  const christmasPair = TEMPLATES.filter(
    (t) => t.id === "christmaseve" || t.id === "icetree"
  );

  const filtered =
    category === "all"
      ? TEMPLATES
      : TEMPLATES.filter((t) => t.category === category);

  return (
    <div className="min-h-[100dvh] bg-[#05070D] text-slate-50">
      <Navbar />

      {/* Cinema Dark-Night Hero Exhibition */}
      <section className="relative overflow-hidden border-b border-[#e8c987]/12">
        <AmbientCanvas kind="stardust" density={46} interactive={false} />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_70%_38%,rgba(232,201,135,0.16),transparent_58%)]" />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_20%_80%,rgba(56,189,248,0.08),transparent_55%)]" />

        <div className="relative z-10 mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 pb-16 pt-10 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:pb-20 lg:pt-14">
          {/* Left editorial title stack */}
          <div className="lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#e8c987]/30 bg-[#e8c987]/10 px-4 py-1.5 text-xs font-medium tracking-wider text-[#f3d99d]">
              <StarFour size={13} weight="fill" />
              <span>2026 平安夜 & 圣诞限定放映</span>
            </div>

            <p className="font-script-luxe mt-6 text-4xl text-[#e8c987]/90 sm:text-5xl">
              Silent Night, Starlight Gift
            </p>

            <h1 className="font-serif-editorial mt-2 text-4xl font-semibold leading-[1.2] tracking-[0.04em] text-[#FFF8EA] sm:text-5xl lg:text-[54px]">
              把今夜的星光圣诞树
              <br />
              <span className="bg-gradient-to-r from-[#f8e2ae] via-[#e8c987] to-[#bae6fd] bg-clip-text text-transparent">
                写进网页送给 TA
              </span>
            </h1>

            <p className="mt-5 max-w-lg text-sm leading-relaxed text-slate-300/90 sm:text-base">
              专为平安夜与圣诞打造的 3D WebGL 粒子星光场景——点亮鎏金垂枝圣诞树、欣赏流动极光星海、拆开一封冬夜手写信，改好名字就能发给在意的人。
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                to={`/demo/${activeHeroTemplate.id}`}
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-[#f5dfa9]/60 bg-gradient-to-r from-[#d8b062] via-[#e8c987] to-[#cfa352] px-6 py-3 text-sm font-semibold text-[#130f07] shadow-[0_8px_30px_rgba(232,201,135,0.28)] transition hover:brightness-110 active:scale-[0.98]"
              >
                <Eye size={16} weight="bold" />
                <span>全屏沉浸欣赏</span>
              </Link>
              <Link
                to={`/create/${activeHeroTemplate.id}`}
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-[#e8c987]/30 bg-[#0d1322]/75 px-6 py-3 text-sm font-medium text-[#FFF4DA] backdrop-blur-md transition hover:border-[#e8c987]/65 hover:bg-[#141d31] active:scale-[0.98]"
              >
                <span>写上 TA 的名字</span>
                <ArrowRight size={15} />
              </Link>
            </div>
          </div>

          {/* Right: Full-fidelity Interactive WebGL Stage */}
          <div className="flex flex-col items-center lg:col-span-6">
            <div className="relative h-[500px] w-full max-w-[360px] overflow-hidden rounded-[32px] border border-[#e8c987]/28 bg-[#05070D] shadow-[0_32px_90px_rgba(0,0,0,0.8),0_0_60px_rgba(232,201,135,0.12)] sm:h-[560px] sm:max-w-[400px]">
              <TemplateRenderer
                key={activeHeroTemplate.id}
                templateId={activeHeroTemplate.id}
                config={activeHeroTemplate.defaultConfig}
                preview
              />
              <div className="pointer-events-none absolute left-4 top-4 z-30 rounded-full border border-white/15 bg-black/45 px-3 py-1 text-[10px] tracking-widest text-[#f3d99d] backdrop-blur-md">
                LIVE 3D · 可拖拽旋转
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              {HERO_DEMOS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setHeroDemo(item.id)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                    heroDemo === item.id
                      ? "border border-[#f2d699]/60 bg-[#e8c987]/20 text-[#FFF5DC] shadow-[0_0_16px_rgba(232,201,135,0.2)]"
                      : "border border-white/10 bg-white/[0.04] text-slate-400 hover:border-white/20 hover:text-white"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Christmas Eve & Christmas Cinema Spotlight */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-display-en text-xs tracking-[0.26em] text-[#e8c987] uppercase">
              Christmas Eve Collection
            </p>
            <h2 className="font-serif-editorial mt-1.5 text-2xl font-semibold tracking-wide text-[#FFF7E6] sm:text-3xl">
              平安夜 · 圣诞双星限定
            </h2>
          </div>
          <p className="text-xs text-slate-400">
            WebGL 万级粒子 + 辉光后处理 + 平安夜八音盒，全部零门槛自由定制
          </p>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
          {christmasPair.map((tpl) => (
            <div
              key={tpl.id}
              className="group relative overflow-hidden rounded-3xl border border-[#e8c987]/20 bg-[#0a0e18] transition hover:border-[#e8c987]/45"
            >
              <div className="relative h-56 overflow-hidden sm:h-64">
                <TemplatePosterArt
                  templateId={tpl.id}
                  className="transition duration-700 group-hover:scale-105"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0a0e18] via-[#0a0e18]/25 to-transparent" />
                <div className="absolute left-5 top-5 flex items-center gap-2">
                  <span className="rounded-full border border-[#e8c987]/40 bg-black/55 px-3 py-1 text-[11px] font-medium text-[#f5dca2] backdrop-blur-md">
                    {tpl.badge}
                  </span>
                </div>
              </div>

              <div className="relative -mt-6 px-6 pb-6">
                <h3 className="font-serif-editorial text-xl font-semibold text-[#FFF7E6]">
                  {tpl.name}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-300/85">
                  {tpl.description}
                </p>

                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <Link
                    to={`/demo/${tpl.id}`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#f2d699]/55 bg-gradient-to-r from-[#d8b062] via-[#e8c987] to-[#cfa352] px-5 py-2 text-xs font-semibold text-[#130f07] transition hover:brightness-110"
                  >
                    <Eye size={14} weight="bold" />
                    <span>全屏试看</span>
                  </Link>
                  <Link
                    to={`/create/${tpl.id}`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#e8c987]/30 bg-white/[0.04] px-5 py-2 text-xs font-medium text-[#FFF4DA] transition hover:border-[#e8c987]/60 hover:bg-[#e8c987]/12"
                  >
                    <span>定制这份礼物</span>
                    <ArrowRight size={13} />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Full Exhibition Gallery */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-serif-editorial text-2xl font-semibold tracking-wide text-[#FFF7E6] sm:text-3xl">
              全部互动礼物展厅（{TEMPLATES.length} 款）
            </h2>
            <p className="mt-2 text-xs text-slate-400 sm:text-sm">
              每一款都可自由修改文案、合照与音乐，生成专属链接直接发给朋友或爱人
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
                    ? "border border-[#e8c987]/50 bg-[#e8c987]/18 text-[#FFF4DA]"
                    : "border border-white/10 bg-[#0b0f19] text-slate-400 hover:border-white/20 hover:text-white"
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((tpl) => (
            <div
              key={tpl.id}
              className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-[#0a0e18] transition hover:border-[#e8c987]/40"
            >
              <div>
                <div className="relative h-44 overflow-hidden">
                  <TemplatePosterArt
                    templateId={tpl.id}
                    className="transition duration-500 group-hover:scale-105"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0a0e18] via-transparent to-black/20" />
                  <div className="absolute inset-x-4 top-3.5 flex items-center justify-between">
                    <span className="rounded-full border border-white/15 bg-black/50 px-2.5 py-0.5 text-[10px] font-medium text-slate-200 backdrop-blur-md">
                      {tpl.categoryLabel}
                    </span>
                    <span className="rounded-full border border-[#e8c987]/35 bg-black/50 px-2.5 py-0.5 text-[10px] font-medium text-[#f3d99d] backdrop-blur-md">
                      {tpl.badge}
                    </span>
                  </div>
                </div>

                <div className="px-5 pb-4 pt-2">
                  <h3 className="font-serif-editorial text-base font-semibold text-[#FFF7E6]">
                    {tpl.name}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                    {tpl.tagline}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 border-t border-white/8 px-5 py-3.5">
                <Link
                  to={`/demo/${tpl.id}`}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-[#e8c987]/35 bg-[#e8c987]/12 px-4 py-2 text-xs font-medium text-[#FFF4DA] transition hover:bg-[#e8c987]/22"
                >
                  <Eye size={13} />
                  <span>沉浸试看</span>
                </Link>
                <Link
                  to={`/create/${tpl.id}`}
                  className="inline-flex items-center justify-center gap-1 rounded-full border border-white/12 bg-white/[0.04] px-4 py-2 text-xs font-medium text-slate-200 transition hover:border-white/25 hover:text-white"
                >
                  <span>定制</span>
                  <ArrowRight size={12} />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Pure Personal Features Strip */}
      <section className="border-t border-[#e8c987]/10 bg-[#070a12]">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-12 sm:px-6 md:grid-cols-3">
          <div className="flex gap-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#e8c987]/25 bg-[#e8c987]/10 text-[#f3d99d]">
              <Sparkle size={19} weight="fill" />
            </div>
            <div>
              <h3 className="font-serif-editorial text-sm font-semibold text-[#FFF7E6]">
                电影级 3D 星光与飘雪
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                基于 WebGL 实时渲染的粒子树、极光幕布与星尘辉光，手机和电脑打开都能流畅旋转观赏。
              </p>
            </div>
          </div>

          <div className="flex gap-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#e8c987]/25 bg-[#e8c987]/10 text-[#f3d99d]">
              <MusicNotes size={19} weight="fill" />
            </div>
            <div>
              <h3 className="font-serif-editorial text-sm font-semibold text-[#FFF7E6]">
                内置平安夜八音盒与配乐
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                自带《Silent Night》等轻柔八音盒旋律，也支持上传你们最喜欢的一首歌与珍藏合照。
              </p>
            </div>
          </div>

          <div className="flex gap-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#e8c987]/25 bg-[#e8c987]/10 text-[#f3d99d]">
              <LockSimple size={19} weight="fill" />
            </div>
            <div>
              <h3 className="font-serif-editorial text-sm font-semibold text-[#FFF7E6]">
                纯净无打扰 · 可选专属暗号
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                没有任何广告、水印或付费门槛；还可以设一个小暗号，只让懂的人打开这封冬夜来信。
              </p>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-white/8 py-8 text-center text-xs tracking-wider text-slate-500">
        星光工坊 · 愿每一个冬夜都有星光可循
      </footer>
    </div>
  );
}
