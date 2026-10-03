import { useEffect, useState } from "react";
import { Lang, t } from "../i18n";
import { SectionHead } from "../App";
import { FUEL_CITIES, FUEL_ASOF, FUEL_5CITY_AVG, FUEL_REGIONAL_AVG } from "../data";

interface WaLive {
  source: string;
  date: string;
  count: number;
  avg: number;
  min: number;
  max: number;
  cheapest: { price: number; brand: string; location: string; address: string }[];
}

export default function Fuel({ lang }: { lang: Lang }) {
  const tr = (k: string) => t(lang, k);
  const sorted = [...FUEL_CITIES].sort((a, b) => a.diesel - b.diesel);
  const min = sorted[0].diesel;
  const max = sorted[sorted.length - 1].diesel;
  const [wa, setWa] = useState<WaLive | null>(null);

  useEffect(() => {
    fetch("/api/fuel/wa").then((r) => (r.ok ? r.json() : null)).then(setWa).catch(() => {});
  }, []);

  return (
    <div>
      <SectionHead icon="⛽" title={tr("fuelTitle")} sub={`${tr("fuelSub")} — ${FUEL_ASOF}`} />

      <div className="grid grid-cols-2 gap-3 mb-5">
        <div className="bg-gradient-to-br from-amber-500/20 to-slate-800/60 border border-amber-500/40 rounded-2xl p-5">
          <div className="text-[10px] font-black tracking-wider text-amber-300/80 uppercase">5-city average</div>
          <div className="text-4xl font-black text-white mt-1 tabular-nums">{FUEL_5CITY_AVG.toFixed(1)}<span className="text-lg text-slate-400"> c/L</span></div>
          <div className="text-xs text-slate-400 mt-1">Sydney · Melbourne · Brisbane · Adelaide · Perth</div>
        </div>
        <div className="bg-slate-800/50 border border-slate-700 rounded-2xl p-5">
          <div className="text-[10px] font-black tracking-wider text-slate-500 uppercase">Regional average</div>
          <div className="text-4xl font-black text-white mt-1 tabular-nums">{FUEL_REGIONAL_AVG.toFixed(1)}<span className="text-lg text-slate-400"> c/L</span></div>
          <div className="text-xs text-slate-400 mt-1">190+ regional locations (ACCC)</div>
        </div>
      </div>

      <div className="bg-slate-800/50 border border-slate-700 rounded-2xl p-5">
        <h3 className="font-black text-white mb-4">Capital city diesel (average retail)</h3>
        <div className="space-y-3">
          {sorted.map((c) => {
            const pct = 20 + ((c.diesel - min) / (max - min)) * 80;
            const cheapest = c.diesel === min;
            return (
              <div key={c.city} className="flex items-center gap-3">
                <div className="w-28 shrink-0 text-sm font-bold text-slate-300">{c.city} <span className="text-[10px] text-slate-500">{c.state}</span></div>
                <div className="flex-1 h-7 bg-slate-900 rounded-lg overflow-hidden border border-slate-700/60">
                  <div
                    className={`h-full rounded-lg flex items-center justify-end px-2 text-[11px] font-black transition-all ${
                      cheapest ? "bg-emerald-500 text-slate-900" : "bg-amber-500/80 text-slate-900"
                    }`}
                    style={{ width: `${pct}%` }}
                  >
                    {c.diesel.toFixed(1)}c
                  </div>
                </div>
                {cheapest && <span className="text-[10px] font-black text-emerald-400">CHEAPEST</span>}
              </div>
            );
          })}
        </div>
      </div>

      {wa && (
        <div className="mt-4 rounded-2xl border-2 border-emerald-500/40 bg-emerald-500/5 overflow-hidden slide-up">
          <div className="px-5 py-3 bg-emerald-500/15 flex items-center justify-between flex-wrap gap-2">
            <h3 className="font-black text-emerald-300 text-sm">🟢 {tr("liveWa")} — {wa.date}</h3>
            <span className="text-[11px] font-bold text-emerald-400/80">{wa.count} sites · avg {wa.avg}c · range {wa.min}–{wa.max}c</span>
          </div>
          <div className="p-4">
            <h4 className="text-xs font-black text-slate-400 uppercase tracking-wider mb-2">{tr("cheapestSites")}</h4>
            <div className="grid sm:grid-cols-2 gap-2">
              {wa.cheapest.map((s, i) => (
                <div key={i} className="flex items-center gap-3 bg-slate-900/60 border border-slate-700/60 rounded-xl px-3 py-2.5">
                  <span className={`shrink-0 text-lg font-black tabular-nums ${i === 0 ? "text-emerald-400" : "text-white"}`}>{s.price.toFixed(1)}c</span>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-200 truncate">{s.brand}</div>
                    <div className="text-[10px] text-slate-500 truncate">{s.address}, {s.location}</div>
                  </div>
                </div>
              ))}
            </div>
            <p className="text-[10px] text-slate-500 mt-3">Live from WA FuelWatch — tomorrow's prices are locked in daily at 2:30pm WST. NSW FuelCheck &amp; QLD feeds plug in the same way once API keys are registered (both free).</p>
          </div>
        </div>
      )}

      <div className="mt-4 grid sm:grid-cols-2 gap-3">
        <div className="bg-slate-800/40 border border-slate-700/60 rounded-2xl p-4">
          <h4 className="font-black text-white text-sm mb-1.5">💰 Fuel Tax Credits</h4>
          <p className="text-xs text-slate-400 leading-relaxed">
            Running a heavy vehicle &gt; 4.5 t GVM on public roads for business? You can likely claim fuel tax credits
            (excise minus the road user charge). Rates change every February and August — check the ATO fuel tax credit
            calculator for the current cents-per-litre before you lodge.
          </p>
        </div>
        <div className="bg-slate-800/40 border border-slate-700/60 rounded-2xl p-4">
          <h4 className="font-black text-white text-sm mb-1.5">📊 {tr("refreshed")}</h4>
          <p className="text-xs text-slate-400 leading-relaxed">{tr("fuelNote")}</p>
          <p className="text-xs text-slate-500 mt-2">Source: ACCC weekly petrol &amp; diesel monitoring report.</p>
        </div>
      </div>
    </div>
  );
}
