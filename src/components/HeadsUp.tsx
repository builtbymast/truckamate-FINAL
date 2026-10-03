import { useEffect, useState } from "react";
import { Lang, t } from "../i18n";
import { SectionHead } from "../App";
import { ALERT_TYPES } from "../data";
import { getSession } from "../sync";

interface Alert {
  id: string;
  type: string;
  message: string;
  location: string;
  handle: string;
  name: string;
  t: number;
  confirms: number;
}

function ago(ts: number): string {
  const m = Math.floor((Date.now() - ts) / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  return `${h}h ${m % 60}m ago`;
}

export default function HeadsUp({ lang, openAccount }: { lang: Lang; openAccount: () => void }) {
  const tr = (k: string) => t(lang, k);
  const session = getSession();
  const [alerts, setAlerts] = useState<Alert[] | null>(null);
  const [type, setType] = useState(ALERT_TYPES[0].id);
  const [location, setLocation] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [confirmed, setConfirmed] = useState<Record<string, boolean>>({});
  const [gps, setGps] = useState<{ lat: number; lon: number } | null>(null);
  const [gpsBusy, setGpsBusy] = useState(false);

  const grabGps = () => {
    if (gps) { setGps(null); return; }
    if (!navigator.geolocation) return;
    setGpsBusy(true);
    navigator.geolocation.getCurrentPosition(
      (p) => { setGps({ lat: p.coords.latitude, lon: p.coords.longitude }); setGpsBusy(false); },
      () => setGpsBusy(false),
      { enableHighAccuracy: false, timeout: 12000, maximumAge: 60000 }
    );
  };

  const refresh = () => {
    fetch("/api/alerts").then((r) => r.json()).then(setAlerts).catch(() => setAlerts([]));
  };
  useEffect(() => {
    refresh();
    const id = setInterval(refresh, 60000);
    return () => clearInterval(id);
  }, []);

  const post = async () => {
    if (!session) { openAccount(); return; }
    setBusy(true); setErr("");
    try {
      const res = await fetch("/api/alerts", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.token}` },
        body: JSON.stringify({ type, location, message, lat: gps?.lat, lon: gps?.lon }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || "Couldn't post");
      setLocation(""); setMessage(""); setGps(null);
      refresh();
    } catch (e: any) { setErr(e.message); }
    setBusy(false);
  };

  const confirm = async (id: string) => {
    if (!session || confirmed[id]) return;
    setConfirmed((c) => ({ ...c, [id]: true }));
    await fetch(`/api/alerts/${id}/confirm`, {
      method: "POST",
      headers: { Authorization: `Bearer ${session.token}` },
    }).catch(() => {});
    refresh();
  };

  return (
    <div>
      <SectionHead icon="📢" title={tr("alertsTitle")} sub={tr("alertsSub")} />

      {/* Post form */}
      <div className="bg-slate-800/50 border border-slate-700 rounded-2xl p-5 mb-5 slide-up">
        <h3 className="font-black text-white text-sm mb-3">✍️ {tr("postAlert")}</h3>
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-2 mb-3">
          {ALERT_TYPES.map((a) => (
            <button
              key={a.id}
              onClick={() => setType(a.id)}
              className={`whitespace-nowrap px-3.5 py-2.5 rounded-xl text-xs font-black border transition ${
                type === a.id ? "bg-amber-500 text-slate-900 border-amber-500" : "bg-slate-900/60 text-slate-300 border-slate-700 hover:border-amber-500/50"
              }`}
            >
              {a.icon} {a.label}
            </button>
          ))}
        </div>
        <div className="grid sm:grid-cols-2 gap-2.5 mb-3">
          <input
            value={location} onChange={(e) => setLocation(e.target.value)}
            placeholder={tr("alertWhere")}
            className="tap-big bg-slate-900/70 border border-slate-700 rounded-2xl px-4 py-3 placeholder:text-slate-500 focus:border-amber-500 focus:outline-none"
          />
          <input
            value={message} onChange={(e) => setMessage(e.target.value)}
            placeholder={tr("alertWhat")}
            maxLength={200}
            className="tap-big bg-slate-900/70 border border-slate-700 rounded-2xl px-4 py-3 placeholder:text-slate-500 focus:border-amber-500 focus:outline-none"
          />
        </div>
        <button
          onClick={grabGps}
          disabled={gpsBusy}
          className={`tap-big w-full mb-3 rounded-2xl py-3 font-black text-sm border-2 transition ${
            gps
              ? "bg-emerald-500/15 border-emerald-500/50 text-emerald-300"
              : "bg-slate-900/60 border-slate-700 text-slate-300 hover:border-sky-500/50"
          }`}
        >
          {gpsBusy ? <span className="pulse-soft">📡 {tr("locating")}</span>
            : gps ? `✅ ${tr("gpsAttached")} (${gps.lat.toFixed(3)}, ${gps.lon.toFixed(3)}) — shows on the Map`
            : `📍 ${tr("attachGps")} — puts your alert on the Map`}
        </button>
        {err && <p className="text-xs text-red-400 font-bold mb-2">⚠️ {err}</p>}
        <button
          onClick={post}
          disabled={busy || (!!session && (!location.trim() || !message.trim()))}
          className="tap-big w-full rounded-2xl py-4 font-black text-lg bg-amber-500 text-slate-900 hover:bg-amber-400 disabled:opacity-40 active:scale-[0.98] transition"
        >
          {session ? `📢 ${tr("postAlert")}` : `🔑 ${tr("loginToPost")}`}
        </button>
        <p className="text-[11px] text-slate-500 mt-2">{tr("alertNote")}</p>
      </div>

      {/* Feed */}
      {!alerts && <div className="text-slate-400 text-sm font-semibold py-8 text-center pulse-soft">{tr("loading")}</div>}
      {alerts && alerts.length === 0 && (
        <div className="text-center py-10 bg-slate-800/30 border border-slate-700/50 rounded-2xl">
          <div className="text-4xl mb-2">🛣️</div>
          <p className="text-slate-400 font-bold">{tr("noAlerts")}</p>
          <p className="text-xs text-slate-500 mt-1">{tr("noAlertsSub")}</p>
        </div>
      )}
      <div className="space-y-2.5">
        {alerts?.map((a) => {
          const meta = ALERT_TYPES.find((x) => x.id === a.type) ?? ALERT_TYPES[5];
          return (
            <div key={a.id} className="flex gap-3.5 bg-slate-800/50 border border-slate-700 rounded-2xl p-4 slide-up">
              <div className="text-3xl shrink-0">{meta.icon}</div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[10px] font-black tracking-wide text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-full px-2 py-0.5">{meta.label}</span>
                  <span className="text-[10px] text-slate-500 font-bold">{ago(a.t)}</span>
                </div>
                <div className="font-black text-white mt-1">📍 {a.location}</div>
                <p className="text-sm text-slate-300 leading-snug">{a.message}</p>
                <div className="flex items-center gap-3 mt-2">
                  <span className="text-[11px] text-slate-500 font-semibold">— {a.name}</span>
                  <button
                    onClick={() => confirm(a.id)}
                    disabled={!session || confirmed[a.id]}
                    className={`text-[11px] font-black rounded-full px-3 py-1 border transition ${
                      confirmed[a.id]
                        ? "bg-emerald-500/20 border-emerald-500/50 text-emerald-300"
                        : "bg-slate-900/60 border-slate-700 text-slate-300 hover:border-emerald-500/50 disabled:opacity-40"
                    }`}
                  >
                    👍 {tr("confirmAlert")} {a.confirms > 0 ? `· ${a.confirms}` : ""}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
