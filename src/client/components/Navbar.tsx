import { Link, useLocation } from "react-router-dom";
import { LockSimple, Sparkle, StarFour } from "@phosphor-icons/react";
import { clearStoredStudioKey } from "../lib/api";

export function Navbar() {
  const { pathname } = useLocation();

  return (
    <header className="sticky top-0 z-40 h-16 border-b border-[#e8c987]/12 bg-[#05070D]/80 backdrop-blur-xl">
      <div className="mx-auto flex h-full max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link
          to="/"
          className="inline-flex items-center gap-2.5 text-sm font-semibold tracking-wide text-[#FFF7E6]"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[#e8c987]/35 bg-gradient-to-br from-[#e8c987]/25 to-[#0d1424] text-[#f3d99d] shadow-[0_0_20px_rgba(232,201,135,0.22)]">
            <StarFour size={16} weight="fill" />
          </span>
          <span className="font-serif-editorial whitespace-nowrap text-base tracking-[0.06em]">
            星光工坊
          </span>
        </Link>

        <nav className="flex items-center gap-1.5 sm:gap-2.5">
          <Link
            to="/"
            className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
              pathname === "/"
                ? "border border-[#e8c987]/25 bg-[#e8c987]/12 text-[#FFF3D6]"
                : "text-slate-300 hover:bg-white/5 hover:text-white"
            }`}
          >
            作品展厅
          </Link>
          <Link
            to="/demo/christmaseve"
            className={`hidden whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-medium transition sm:inline-flex ${
              pathname === "/demo/christmaseve"
                ? "border border-[#e8c987]/25 bg-[#e8c987]/12 text-[#FFF3D6]"
                : "text-slate-300 hover:bg-white/5 hover:text-white"
            }`}
          >
            平安夜放映
          </Link>
          <Link
            to="/create/christmaseve"
            className="ml-1 inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[#f2d699]/50 bg-gradient-to-r from-[#d8b062] via-[#e8c987] to-[#cfa352] px-4 py-1.5 text-xs font-semibold text-[#130f07] shadow-[0_4px_20px_rgba(232,201,135,0.3)] transition hover:brightness-110 active:scale-[0.98]"
          >
            <Sparkle size={13} weight="fill" />
            <span>定制礼物</span>
          </Link>
          <button
            type="button"
            onClick={clearStoredStudioKey}
            title="锁定工坊"
            aria-label="锁定工坊"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-slate-400 transition hover:border-[#e8c987]/40 hover:text-[#f3d99d]"
          >
            <LockSimple size={14} />
          </button>
        </nav>
      </div>
    </header>
  );
}
