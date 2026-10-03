import { useState } from "react";
import { Lang, t } from "../i18n";
import { Session, register, login, logout, pushToCloud, pullFromCloud } from "../sync";

export default function Account({
  lang, session, onSession, onClose,
}: {
  lang: Lang;
  session: Session | null;
  onSession: (s: Session | null) => void;
  onClose: () => void;
}) {
  const tr = (k: string) => t(lang, k);
  const [mode, setMode] = useState<"login" | "register">("login");
  const [handle, setHandle] = useState("");
  const [pin, setPin] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true); setMsg(null);
    try { await fn(); }
    catch (e: any) { setMsg({ ok: false, text: e.message || "Something went wrong" }); }
    setBusy(false);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-6" onClick={onClose}>
      <div
        className="w-full sm:max-w-md bg-[#101828] border border-slate-700 rounded-t-3xl sm:rounded-3xl p-6 slide-up max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-black text-white">👤 {tr("account")}</h2>
          <button onClick={onClose} className="tap-big px-3 rounded-xl bg-slate-800 text-slate-400 font-black">✕</button>
        </div>

        {session ? (
          <div>
            <div className="bg-slate-800/60 border border-slate-700 rounded-2xl p-4 mb-4">
              <div className="text-2xl font-black text-amber-400">{session.name}</div>
              <div className="text-xs text-slate-500 font-bold">@{session.handle}</div>
              <div className="text-[11px] text-emerald-400 font-bold mt-1">● {tr("loggedIn")}</div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                disabled={busy}
                onClick={() => run(async () => { await pushToCloud(); setMsg({ ok: true, text: tr("syncPushed") }); })}
                className="tap-big rounded-2xl py-4 font-black bg-emerald-500 text-slate-900 hover:bg-emerald-400 disabled:opacity-40 transition"
              >
                ☁️⬆ {tr("syncPush")}
              </button>
              <button
                disabled={busy}
                onClick={() => run(async () => { await pullFromCloud(); setMsg({ ok: true, text: tr("syncPulled") }); setTimeout(() => location.reload(), 800); })}
                className="tap-big rounded-2xl py-4 font-black bg-sky-500 text-slate-900 hover:bg-sky-400 disabled:opacity-40 transition"
              >
                ☁️⬇ {tr("syncPull")}
              </button>
            </div>
            <p className="text-[11px] text-slate-500 mt-3 leading-relaxed">{tr("syncNote")}</p>

            <button
              onClick={() => { logout(); onSession(null); }}
              className="tap-big w-full mt-4 rounded-2xl py-3 font-bold text-sm bg-slate-800 text-red-300 border border-red-500/30 hover:bg-red-500/10 transition"
            >
              {tr("logout")}
            </button>
          </div>
        ) : (
          <div>
            <div className="flex gap-2 mb-4">
              {(["login", "register"] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => { setMode(m); setMsg(null); }}
                  className={`flex-1 tap-big rounded-2xl py-3 font-black text-sm border-2 transition ${
                    mode === m ? "bg-amber-500 text-slate-900 border-amber-500" : "bg-slate-800/60 text-slate-300 border-slate-700"
                  }`}
                >
                  {m === "login" ? tr("login") : tr("register")}
                </button>
              ))}
            </div>

            {mode === "register" && (
              <input
                value={name} onChange={(e) => setName(e.target.value)} placeholder={tr("yourName")}
                className="tap-big w-full mb-2.5 bg-slate-800 border border-slate-700 rounded-2xl px-4 py-3 placeholder:text-slate-500 focus:border-amber-500 focus:outline-none"
              />
            )}
            <input
              value={handle} onChange={(e) => setHandle(e.target.value)} placeholder={tr("handle")}
              autoCapitalize="none" autoCorrect="off"
              className="tap-big w-full mb-2.5 bg-slate-800 border border-slate-700 rounded-2xl px-4 py-3 placeholder:text-slate-500 focus:border-amber-500 focus:outline-none"
            />
            <input
              value={pin} onChange={(e) => setPin(e.target.value)} placeholder={tr("pin")} type="password" inputMode="text"
              className="tap-big w-full mb-4 bg-slate-800 border border-slate-700 rounded-2xl px-4 py-3 placeholder:text-slate-500 focus:border-amber-500 focus:outline-none"
            />

            <button
              disabled={busy || !handle || !pin}
              onClick={() =>
                run(async () => {
                  const s = mode === "login" ? await login(handle, pin) : await register(handle, pin, name || handle);
                  onSession(s);
                  await pullFromCloud().catch(() => {});
                  setMsg({ ok: true, text: tr("welcomeBack") });
                })
              }
              className="tap-big w-full rounded-2xl py-4 font-black text-lg bg-amber-500 text-slate-900 hover:bg-amber-400 disabled:opacity-40 active:scale-[0.98] transition"
            >
              {busy ? "…" : mode === "login" ? `🔓 ${tr("login")}` : `🚛 ${tr("register")}`}
            </button>
            <p className="text-[11px] text-slate-500 mt-3 leading-relaxed">{tr("accountNote")}</p>
          </div>
        )}

        {msg && (
          <div className={`mt-4 rounded-2xl px-4 py-3 text-sm font-bold border ${msg.ok ? "bg-emerald-500/10 border-emerald-500/40 text-emerald-300" : "bg-red-500/10 border-red-500/40 text-red-300"}`}>
            {msg.ok ? "✅" : "⚠️"} {msg.text}
          </div>
        )}
      </div>
    </div>
  );
}
