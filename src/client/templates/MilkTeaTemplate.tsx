import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Coffee,
  SealCheck,
  Sparkle,
  Ticket,
  Vibrate,
} from "@phosphor-icons/react";
import type { WorkConfig } from "../../shared/types";
import { AmbientCanvas } from "../components/AmbientCanvas";

interface Props {
  config: WorkConfig;
  preview?: boolean;
}

const SWEETNESS = ["全糖·双倍快乐", "七分糖·刚刚好", "五分糖·微甜"];
const TEMPS = ["暖心热饮", "去冰温柔", "少冰清爽"];
const TOPPINGS = ["双倍黑糖珍珠", "厚芝士奶盖", "软糯芋泥波波"];

export function MilkTeaTemplate({ config }: Props) {
  const [sweet, setSweet] = useState(SWEETNESS[0]);
  const [temp, setTemp] = useState(TEMPS[0]);
  const [topping, setTopping] = useState(TOPPINGS[0]);
  const [shakes, setShakes] = useState(0);
  const [wobbleKey, setWobbleKey] = useState(0);

  const ready = shakes >= 3;
  const fillPct = Math.min(100, 28 + shakes * 24);

  const handleShake = () => {
    setWobbleKey((k) => k + 1);
    setShakes((s) => Math.min(3, s + 1));
  };

  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center overflow-y-auto bg-gradient-to-b from-[#1C120B] via-[#100B0C] to-[#08070A] px-5 pb-24 pt-12">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_50%_20%,rgba(245,158,11,0.24),transparent_58%)]" />
      <AmbientCanvas kind="bokeh" density={26} />

      <div className="relative z-10 w-full max-w-sm">
        <div className="text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/30 bg-amber-500/15 px-3 py-1 text-[11px] font-medium text-amber-200">
            <Coffee size={13} weight="fill" />
            <span>To {config.recipient || "最可爱的你"}</span>
          </span>
          <h1 className="mt-2.5 text-xl font-bold leading-snug text-white sm:text-2xl">
            {config.headline || "季节的第一杯热奶茶，我买单！"}
          </h1>
          <p className="mt-1.5 text-xs text-slate-300">
            {config.subtitle || "手心捧着热乎乎的甜，烦恼统统退散"}
          </p>
        </div>

        <AnimatePresence mode="wait">
          {!ready ? (
            <motion.div
              key="builder"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, scale: 0.92 }}
              className="mt-5 rounded-2xl border border-white/12 bg-[#12141B]/92 p-5 shadow-2xl backdrop-blur-xl"
            >
              {/* Animated Milk Tea Cup */}
              <div className="flex flex-col items-center">
                <motion.div
                  key={wobbleKey}
                  animate={
                    wobbleKey > 0
                      ? { rotate: [0, -10, 10, -7, 7, 0], scale: [1, 1.05, 1] }
                      : {}
                  }
                  transition={{ duration: 0.45 }}
                  onClick={handleShake}
                  className="relative h-36 w-24 cursor-pointer overflow-hidden rounded-b-[26px] rounded-t-[10px] border-2 border-amber-200/45 bg-white/5 shadow-inner"
                >
                  {/* Milk tea liquid fill */}
                  <div
                    style={{ height: `${fillPct}%` }}
                    className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-amber-700/90 via-amber-500/80 to-amber-200/85 transition-all duration-500"
                  />
                  {/* Cream foam cap */}
                  <div
                    style={{ bottom: `calc(${fillPct}% - 6px)` }}
                    className="absolute inset-x-0 h-3 rounded-full bg-rose-50/90 transition-all duration-500"
                  />
                  {/* Boba pearls */}
                  <div className="absolute inset-x-2 bottom-2 flex flex-wrap justify-center gap-1.5">
                    {Array.from({ length: 9 }).map((_, i) => (
                      <span
                        key={i}
                        className="h-2.5 w-2.5 rounded-full bg-[#24150E] shadow-sm"
                      />
                    ))}
                  </div>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="rounded-full bg-black/55 px-2 py-0.5 font-mono-code text-[10px] text-amber-100">
                      {shakes}/3
                    </span>
                  </div>
                </motion.div>

                <p className="mt-3 text-xs font-semibold text-amber-200">
                  {config.drinkName || "限定·焦糖珍珠烤牛乳"}
                </p>
              </div>

              {/* Customization pills */}
              <div className="mt-4 space-y-2.5 text-xs">
                <div className="flex flex-wrap justify-center gap-1.5">
                  {SWEETNESS.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setSweet(item)}
                      className={`rounded-full px-2.5 py-1 text-[11px] transition ${
                        sweet === item
                          ? "bg-rose-500 text-white"
                          : "border border-white/10 bg-white/5 text-slate-300"
                      }`}
                    >
                      {item}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap justify-center gap-1.5">
                  {TEMPS.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setTemp(item)}
                      className={`rounded-full px-2.5 py-1 text-[11px] transition ${
                        temp === item
                          ? "bg-amber-500 text-zinc-950 font-semibold"
                          : "border border-white/10 bg-white/5 text-slate-300"
                      }`}
                    >
                      {item}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap justify-center gap-1.5">
                  {TOPPINGS.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setTopping(item)}
                      className={`rounded-full px-2.5 py-1 text-[11px] transition ${
                        topping === item
                          ? "border border-rose-400/50 bg-rose-500/20 text-rose-100"
                          : "border border-white/10 bg-white/5 text-slate-300"
                      }`}
                    >
                      +{item}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={handleShake}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-rose-500 py-3 text-xs font-semibold text-white shadow-lg shadow-rose-500/30 transition hover:bg-rose-400 active:scale-[0.98]"
              >
                <Vibrate size={16} weight="bold" />
                <span>
                  {shakes === 0
                    ? "点我摇一摇，现做专属奶茶 (0/3)"
                    : `继续摇匀中 (${shakes}/3)，马上出杯！`}
                </span>
              </button>
            </motion.div>
          ) : (
            <motion.div
              key="voucher"
              initial={{ opacity: 0, scale: 0.9, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ type: "spring", stiffness: 250, damping: 20 }}
              className="mt-5 overflow-hidden rounded-2xl border border-amber-300/40 bg-gradient-to-b from-[#1E1712] to-[#12141B] p-5 shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-dashed border-amber-300/25 pb-3">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-200">
                  <Ticket size={17} weight="fill" />
                  <span>专属奶茶请客兑换券</span>
                </div>
                <SealCheck size={20} weight="fill" className="text-rose-400" />
              </div>

              <div className="mt-4 text-center">
                <p className="text-lg font-bold text-white">
                  {config.drinkName || "限定·焦糖珍珠烤牛乳"}
                </p>
                <div className="mt-2 flex flex-wrap justify-center gap-1.5 text-[11px] text-amber-100/90">
                  <span className="rounded-full bg-white/8 px-2.5 py-0.5">
                    {sweet}
                  </span>
                  <span className="rounded-full bg-white/8 px-2.5 py-0.5">
                    {temp}
                  </span>
                  <span className="rounded-full bg-white/8 px-2.5 py-0.5">
                    {topping}
                  </span>
                </div>
              </div>

              <p className="mt-4 rounded-xl border border-white/10 bg-black/30 p-3.5 text-center text-xs leading-relaxed text-slate-200">
                {config.drinkVoucher ||
                  "凭此截图随时找我报销任意一杯你想喝的奶茶，永久有效！"}
              </p>

              <div className="mt-4 flex items-center justify-between text-[11px] text-slate-400">
                <span>买单人：{config.sender || "专属金主"}</span>
                <button
                  type="button"
                  onClick={() => setShakes(0)}
                  className="inline-flex items-center gap-1 text-rose-300 hover:text-rose-200"
                >
                  <Sparkle size={12} weight="fill" />
                  <span>重调口味</span>
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
