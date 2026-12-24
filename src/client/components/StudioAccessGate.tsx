import { useEffect, useState, type ReactNode } from "react";
import { Eye, EyeSlash, Key, StarFour } from "@phosphor-icons/react";
import {
  clearStoredStudioKey,
  getStoredStudioKey,
  setStoredStudioKey,
  verifyStudioKey,
} from "../lib/api";
import { AmbientCanvas } from "./AmbientCanvas";

interface Props {
  children: ReactNode;
}

export function StudioAccessGate({ children }: Props) {
  const [status, setStatus] = useState<"checking" | "locked" | "unlocked">(
    "checking"
  );
  const [inputKey, setInputKey] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const saved = getStoredStudioKey();
    if (!saved) {
      setStatus("locked");
      return;
    }

    verifyStudioKey(saved)
      .then(() => {
        if (active) setStatus("unlocked");
      })
      .catch(() => {
        if (active) {
          clearStoredStudioKey();
          setStatus("locked");
        }
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onLock = () => {
      setStatus("locked");
      setInputKey("");
      setError("");
    };
    window.addEventListener("studio-lock", onLock);
    return () => window.removeEventListener("studio-lock", onLock);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputKey.trim();
    if (!trimmed || submitting) return;
    setSubmitting(true);
    setError("");
    try {
      await verifyStudioKey(trimmed);
      setStoredStudioKey(trimmed);
      setStatus("unlocked");
    } catch (err) {
      setError(err instanceof Error ? err.message : "秘钥不正确");
    } finally {
      setSubmitting(false);
    }
  };

  if (status === "unlocked") {
    return <>{children}</>;
  }

  if (status === "checking") {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-[#05070D] px-6 text-center">
        <div className="flex h-11 w-11 animate-pulse items-center justify-center rounded-full border border-[#e8c987]/35 bg-[#e8c987]/12 text-[#f3d99d]">
          <StarFour size={20} weight="fill" />
        </div>
        <p className="font-serif-editorial mt-4 text-xs tracking-[0.2em] text-[#e8d5ad]/75">
          正在核验访问秘钥...
        </p>
      </div>
    );
  }

  return (
    <div className="relative flex min-h-[100dvh] flex-col items-center justify-center overflow-hidden bg-[#05070D] px-5 text-slate-50">
      <AmbientCanvas kind="stardust" density={48} interactive={false} />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_38%,rgba(232,201,135,0.14),transparent_58%)]" />

      <div className="glass-luxe relative z-10 w-full max-w-sm rounded-3xl p-7 text-center sm:p-8">
        <div className="pointer-events-none absolute inset-2.5 rounded-[20px] border border-[#e8c987]/14" />

        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#e8c987]/40 bg-gradient-to-br from-[#e8c987]/25 to-[#0b1120] text-[#f3d99d] shadow-[0_0_24px_rgba(232,201,135,0.25)]">
          <Key size={22} weight="fill" />
        </div>

        <p className="font-script-luxe mt-4 text-3xl text-[#e8c987]">
          Private Studio
        </p>
        <h1 className="font-serif-editorial mt-1 text-xl font-semibold tracking-wider text-[#FFF7E6]">
          私人星光工坊
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-slate-400">
          请输入访问秘钥后进入展厅浏览与定制内容
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-3.5 text-left">
          <div className="relative">
            <input
              type={showKey ? "text" : "password"}
              value={inputKey}
              onChange={(e) => {
                setInputKey(e.target.value);
                setError("");
              }}
              placeholder="输入访问秘钥"
              autoFocus
              required
              className="w-full rounded-xl border border-[#e8c987]/30 bg-[#05070D]/80 py-3 pl-4 pr-11 text-sm tracking-wider text-[#FFF7E6] placeholder:tracking-normal placeholder:text-slate-500 focus:border-[#e8c987] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowKey((v) => !v)}
              aria-label={showKey ? "隐藏秘钥" : "显示秘钥"}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 transition hover:text-[#f3d99d]"
            >
              {showKey ? <EyeSlash size={16} /> : <Eye size={16} />}
            </button>
          </div>

          {error && (
            <p className="text-center text-xs font-medium text-amber-300">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting || !inputKey.trim()}
            className="w-full rounded-xl border border-[#f5dfa9]/60 bg-gradient-to-r from-[#d8b062] via-[#e8c987] to-[#cfa352] py-3 text-sm font-semibold text-[#130f07] shadow-[0_8px_28px_rgba(232,201,135,0.26)] transition hover:brightness-110 active:scale-[0.98] disabled:opacity-55"
          >
            {submitting ? "正在验证..." : "进入星光工坊"}
          </button>
        </form>

        <p className="mt-5 text-[11px] text-slate-500">
          已分享给朋友的专属礼物链接不受此秘钥限制
        </p>
      </div>
    </div>
  );
}
