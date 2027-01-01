import { useMemo, useState } from "react";
import { Lang, t } from "../i18n";
import { SectionHead } from "../App";
import { REST_STOPS, HIGHWAYS, TOWN_COORDS, haversineKm } from "../data";
import NearbyOfficialStops from "./NearbyOfficialStops";

const FAC_META: Record<string, { icon: string; key: string }> = {
  fuel24: { icon: "⛽", key: "fuel24" },
  showers: { icon: "🚿", key: "showers" },
  food: { icon: "🍔", key: "food" },
  parking: { icon: "🅿️", key: "parking" },
  mechanics: { icon: "🔧", key: "mechanics" },
};

export default function RestStops({ lang }: { lang: Lang }) {
  const tr = (k: string) => t(lang, k);
  const [q, setQ] = useState("");
  const [hwy, setHwy] = useState(HIGHWAYS[0]);
  const [pos, setPos] = useState<{ lat: number; lon: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [locErr, setLocErr] = useState("");

  const locate = () => {
    setLocErr("");
    if (!navigator.geolocation) { setLocErr("No GPS available on this device/browser."); return; }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (p) => { setPos({ lat: p.coords.latitude, lon: p.coords.longitude }); setLocating(false); },
      () => { setLocErr("Couldn't get a GPS fix — check location permission."); setLocating(false); },
      { enableHighAccuracy: false, timeout: 12000, maximumAge: 120000 }
    );
  };

  const filtered = useMemo(() => {
    const ql = q.trim().toLowerCase();
    let list = REST_STOPS.filter((s) => {
      const hwyOk = hwy === HIGHWAYS[0] || s.highway === hwy || s.highway.includes(hwy.split(" ")[0]);
      const qOk = !ql || [s.name, s.town, s.state, s.highway].some((f) => f.toLowerCase().includes(ql));
      return hwyOk && qOk;
    }).map((s) => {
      const c = TOWN_COORDS[s.town];
      const dist = pos && c ? haversineKm(pos.lat, pos.lon, c.lat, c.lon) : null;
      return { ...s, dist };
    });
    if (pos) list = list.sort((a, b) => (a.dist ?? 1e9) - (b.dist ?? 1e9));
    return list;
  }, [q, hwy, pos]);

  return (
    <div>
      <SectionHead icon="🛏️" title={tr("restTitle")} sub={tr("restSub")} />

      <div className="flex flex-col sm:flex-row gap-2 mb-3">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={tr("searchStops")}
          className="tap-big flex-1 bg-slate-800 border border-slate-700 rounded-2xl px-4 py-3 text-base placeholder:text-slate-500 focus:border-amber-500 focus:outline-none"
        />
        <button
          onClick={locate}
          disabled={locating}
          className={`tap-big shrink-0 px-5 py-3 rounded-2xl font-black text-sm border-2 transition active:scale-[0.98] ${
            pos ? "bg-emerald-500 text-slate-900 border-emerald-500" : "bg-slate-800 text-amber-300 border-amber-500/50 hover:border-amber-500"
          }`}
        >
          {locating ? <span className="pulse-soft">📡 {tr("locating")}</span> : pos ? `📍 ${tr("nearMeOn")}` : `📍 ${tr("nearMe")}`}
        </button>
      </div>

      {locErr && <p className="text-xs text-red-400 font-semibold mb-2">⚠️ {locErr}</p>}
      {pos && (
        <p className="text-xs text-emerald-400 font-semibold mb-2">
          ✅ {tr("sortedByDistance")} · {pos.lat.toFixed(3)}, {pos.lon.toFixed(3)}
          <button onClick={() => setPos(null)} className="ms-2 text-slate-400 underline">{tr("clear")}</button>
        </p>
      )}

      <NearbyOfficialStops lang={lang} pos={pos} />

      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1 mb-3">
        {HIGHWAYS.map((h) => (
          <button
            key={h}
            onClick={() => setHwy(h)}
            className={`whitespace-nowrap px-3.5 py-2.5 rounded-xl text-xs font-black border transition ${
              hwy === h ? "bg-amber-500 text-slate-900 border-amber-500" : "bg-slate-800/60 text-slate-300 border-slate-700 hover:border-amber-500/50"
            }`}
          >
            {h}
          </button>
        ))}
      </div>

      <p className="text-xs text-slate-500 mb-3">{filtered.length} stops</p>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {filtered.map((s, i) => (
          <div key={i} className="bg-slate-800/50 border border-slate-700 rounded-2xl p-4 hover:border-amber-500/40 transition slide-up">
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-black text-white leading-snug">{s.name}</h3>
              <div className="shrink-0 flex flex-col items-end gap-1">
                <span className="text-[10px] font-black bg-slate-700 text-amber-300 rounded-lg px-2 py-1">{s.state}</span>
                {s.dist != null && (
                  <span className={`text-[11px] font-black rounded-lg px-2 py-1 ${i === 0 ? "bg-emerald-500 text-slate-900" : "bg-slate-900 text-emerald-300 border border-emerald-500/40"}`}>
                    {s.dist < 100 ? s.dist.toFixed(0) : Math.round(s.dist)} km
                  </span>
                )}
              </div>
            </div>
            <p className="text-xs text-slate-400 mt-1">📍 {s.town} · {s.highway}</p>
            <p className="text-[11px] text-slate-500">{s.km}</p>
            <div className="flex flex-wrap gap-1.5 mt-3">
              {s.facilities.map((f) => (
                <span key={f} className="text-[10px] font-bold bg-slate-900/80 border border-slate-700 text-slate-300 rounded-full px-2.5 py-1">
                  {FAC_META[f].icon} {tr(FAC_META[f].key)}
                </span>
              ))}
            </div>
            {TOWN_COORDS[s.town] && (
              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${TOWN_COORDS[s.town].lat},${TOWN_COORDS[s.town].lon}`}
                target="_blank" rel="noreferrer"
                className="inline-block mt-3 text-[11px] font-black text-sky-300 bg-sky-500/10 border border-sky-500/40 rounded-xl px-3 py-1.5 hover:bg-sky-500/20 transition"
              >
                🗺️ {tr("navigate")}
              </a>
            )}
          </div>
        ))}
      </div>

      <p className="text-xs text-slate-500 mt-5 leading-relaxed">
        💡 Major stops and roadhouses on the key freight corridors. Facilities can change — ring ahead on remote runs (Nullarbor &amp; Stuart Hwy especially).
        Distances are straight-line from your GPS fix — road distance will be longer. Only navigate when parked.
      </p>
    </div>
  );
}
