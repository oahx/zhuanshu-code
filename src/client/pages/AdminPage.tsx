import { useState } from "react";
import { Check, Copy, Key, Plus, ShieldCheck } from "@phosphor-icons/react";
import {
  adminCreateCodes,
  adminListCodes,
  type AdminCodeItem,
} from "../lib/api";
import { Navbar } from "../components/Navbar";

export function AdminPage() {
  const [secret, setSecret] = useState("");
  const [authed, setAuthed] = useState(false);
  const [codes, setCodes] = useState<AdminCodeItem[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [count, setCount] = useState(5);
  const [maxUses, setMaxUses] = useState(1);
  const [prefix, setPrefix] = useState("LOVE");
  const [note, setNote] = useState("小红书/闲鱼批次");
  const [creating, setCreating] = useState(false);
  const [freshCodes, setFreshCodes] = useState<string[]>([]);
  const [copiedAll, setCopiedAll] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const list = await adminListCodes(secret.trim());
      setCodes(list);
      setAuthed(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "验证失败");
    } finally {
      setLoading(false);
    }
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setError("");
    try {
      const created = await adminCreateCodes(secret.trim(), {
        count,
        maxUses,
        prefix,
        plan: maxUses > 1 ? "vip_unlimited" : "vip_single",
        note,
      });
      setFreshCodes(created);
      const list = await adminListCodes(secret.trim());
      setCodes(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : "生成失败");
    } finally {
      setCreating(false);
    }
  };

  const copyFresh = async () => {
    if (freshCodes.length === 0) return;
    await navigator.clipboard.writeText(freshCodes.join("\n"));
    setCopiedAll(true);
    window.setTimeout(() => setCopiedAll(false), 2000);
  };

  return (
    <div className="min-h-[100dvh] bg-[#0B0C10] text-slate-50">
      <Navbar />

      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-500/15 text-rose-400">
            <ShieldCheck size={22} weight="fill" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">
              卡密发卡管理后台
            </h1>
            <p className="text-xs text-slate-400">
              批量生成 VIP 卡密并同步至 Cloudflare D1，适合对接发卡网 / 小红书 / 闲鱼变现
            </p>
          </div>
        </div>

        {!authed ? (
          <form
            onSubmit={handleLogin}
            className="max-w-md space-y-4 rounded-2xl border border-white/10 bg-[#12141B] p-6"
          >
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-200">
                管理员密钥（ADMIN_SECRET）
              </label>
              <input
                type="password"
                value={secret}
                onChange={(e) => setSecret(e.target.value)}
                placeholder="本地开发默认：dev-admin-2026"
                required
                className="w-full rounded-[10px] border border-white/12 bg-[#0B0C10] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-rose-400 focus:outline-none"
              />
              <p className="text-[11px] text-slate-400">
                线上部署请使用 <code className="font-mono-code text-rose-300">wrangler secret put ADMIN_SECRET</code> 设置高强度密钥
              </p>
            </div>
            {error && <p className="text-xs text-rose-400">{error}</p>}
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-full bg-rose-500 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-rose-400 disabled:opacity-50"
            >
              <Key size={15} weight="bold" />
              <span>{loading ? "校验中..." : "进入管理台"}</span>
            </button>
          </form>
        ) : (
          <div className="space-y-6">
            {/* Batch generator */}
            <form
              onSubmit={handleGenerate}
              className="rounded-2xl border border-white/10 bg-[#12141B] p-5"
            >
              <h2 className="mb-4 text-sm font-semibold text-white">
                批量生成新卡密
              </h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                <div className="space-y-1">
                  <label className="block text-xs text-slate-300">
                    生成数量 (1-50)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={count}
                    onChange={(e) => setCount(Number(e.target.value))}
                    className="w-full rounded-[10px] border border-white/12 bg-[#0B0C10] px-3 py-2 text-sm text-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs text-slate-300">
                    单码可用次数
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={999}
                    value={maxUses}
                    onChange={(e) => setMaxUses(Number(e.target.value))}
                    className="w-full rounded-[10px] border border-white/12 bg-[#0B0C10] px-3 py-2 text-sm text-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs text-slate-300">
                    卡密前缀
                  </label>
                  <input
                    type="text"
                    maxLength={6}
                    value={prefix}
                    onChange={(e) => setPrefix(e.target.value)}
                    className="w-full rounded-[10px] border border-white/12 bg-[#0B0C10] px-3 py-2 font-mono-code text-sm uppercase text-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs text-slate-300">备注</label>
                  <input
                    type="text"
                    maxLength={40}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    className="w-full rounded-[10px] border border-white/12 bg-[#0B0C10] px-3 py-2 text-sm text-white"
                  />
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  disabled={creating}
                  className="inline-flex items-center gap-1.5 rounded-full bg-rose-500 px-5 py-2 text-xs font-semibold text-white transition hover:bg-rose-400 disabled:opacity-50"
                >
                  <Plus size={14} weight="bold" />
                  <span>{creating ? "生成中..." : "立即生成"}</span>
                </button>
                {freshCodes.length > 0 && (
                  <button
                    type="button"
                    onClick={copyFresh}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/8 px-4 py-2 text-xs text-white hover:bg-white/15"
                  >
                    {copiedAll ? <Check size={14} /> : <Copy size={14} />}
                    <span>
                      {copiedAll
                        ? "已复制本批卡密"
                        : `复制刚生成的 ${freshCodes.length} 个卡密`}
                    </span>
                  </button>
                )}
              </div>

              {freshCodes.length > 0 && (
                <pre className="mt-4 rounded-xl border border-emerald-400/25 bg-emerald-500/10 p-3 font-mono-code text-xs text-emerald-200">
                  {freshCodes.join("\n")}
                </pre>
              )}
            </form>

            {/* Existing codes list */}
            <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#12141B]">
              <div className="border-b border-white/8 px-5 py-3.5 text-sm font-semibold text-white">
                近期卡密列表（共 {codes.length} 条）
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-white/8 bg-white/[0.02] text-slate-400">
                    <tr>
                      <th className="px-5 py-3 font-medium">卡密</th>
                      <th className="px-4 py-3 font-medium">已用 / 上限</th>
                      <th className="px-4 py-3 font-medium">备注</th>
                      <th className="px-4 py-3 font-medium">创建时间</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/6">
                    {codes.map((c) => {
                      const exhausted = c.used_count >= c.max_uses;
                      return (
                        <tr key={c.code} className="hover:bg-white/[0.02]">
                          <td className="px-5 py-3 font-mono-code font-medium text-rose-200">
                            {c.code}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={
                                exhausted
                                  ? "text-slate-500 line-through"
                                  : "text-emerald-300"
                              }
                            >
                              {c.used_count} / {c.max_uses}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-slate-300">
                            {c.note || "-"}
                          </td>
                          <td className="px-4 py-3 text-slate-500">
                            {new Date(c.created_at).toLocaleString("zh-CN")}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
