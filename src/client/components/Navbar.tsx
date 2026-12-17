import { Link, useLocation } from "react-router-dom";
import { Code, Key, Sparkle } from "@phosphor-icons/react";

export function Navbar() {
  const { pathname } = useLocation();

  return (
    <header className="sticky top-0 z-40 h-16 border-b border-white/8 bg-[#0B0C10]/85 backdrop-blur-xl">
      <div className="mx-auto flex h-full max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link
          to="/"
          className="inline-flex items-center gap-2.5 text-sm font-bold tracking-tight text-white"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose-500 text-white shadow-md shadow-rose-500/30">
            <Code size={18} weight="bold" />
          </span>
          <span className="whitespace-nowrap">专属代码工坊</span>
        </Link>

        <nav className="flex items-center gap-1 sm:gap-2">
          <Link
            to="/"
            className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
              pathname === "/"
                ? "bg-white/10 text-white"
                : "text-slate-300 hover:bg-white/5 hover:text-white"
            }`}
          >
            模板广场
          </Link>
          <Link
            to="/admin"
            className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition ${
              pathname === "/admin"
                ? "bg-white/10 text-white"
                : "text-slate-400 hover:bg-white/5 hover:text-white"
            }`}
          >
            <Key size={13} />
            <span className="hidden sm:inline">卡密管理</span>
          </Link>
          <Link
            to="/create/cakeletter"
            className="ml-1 inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-rose-500 px-4 py-1.5 text-xs font-semibold text-white shadow-md shadow-rose-500/25 transition hover:bg-rose-400 active:scale-[0.98]"
          >
            <Sparkle size={14} weight="fill" />
            <span>立即制作</span>
          </Link>
        </nav>
      </div>
    </header>
  );
}
