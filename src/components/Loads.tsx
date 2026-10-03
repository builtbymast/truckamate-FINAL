import { Lang, t } from "../i18n";
import { SectionHead } from "../App";
import { AXLE_LIMITS, COMBO_LIMITS, DIMENSIONS, HML_NOTE, WEIGHBRIDGES, WEIGH_NOTE } from "../data";

export default function Loads({ lang }: { lang: Lang }) {
  const tr = (k: string) => t(lang, k);

  return (
    <div>
      <SectionHead icon="⚖️" title={tr("loadsTitle")} sub={tr("loadsSub")} />

      {/* Combination limits with silhouettes */}
      <div className="grid sm:grid-cols-2 gap-3 mb-5">
        {COMBO_LIMITS.map((c) => (
          <div key={c.combo} className="bg-slate-800/50 border border-slate-700 rounded-2xl p-5 hover:border-amber-500/40 transition slide-up">
            <TruckSil combo={c.combo} />
            <h3 className="font-black text-white mt-3">{c.combo}</h3>
            <p className="text-[11px] text-slate-500">Max length {c.length}</p>
            <div className="flex gap-3 mt-3">
              <div className="flex-1 bg-slate-900/70 rounded-xl px-3 py-2 border border-slate-700/60">
                <div className="text-[9px] font-black text-slate-500 tracking-wider">GML</div>
                <div className="text-xl font-black text-white">{c.gml}</div>
              </div>
              <div className="flex-1 bg-amber-500/10 rounded-xl px-3 py-2 border border-amber-500/40">
                <div className="text-[9px] font-black text-amber-400/80 tracking-wider">HML</div>
                <div className="text-xl font-black text-amber-300">{c.hml}</div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        {/* Axle limits */}
        <div className="rounded-2xl border border-slate-700 overflow-hidden">
          <div className="px-4 py-3 bg-slate-800 font-black text-sm text-slate-200">🔩 Axle group mass limits</div>
          <table className="w-full text-xs bg-slate-800/40">
            <thead>
              <tr className="text-slate-500 border-b border-slate-700/60">
                <th className="text-start px-4 py-2 font-bold">Axle configuration</th>
                <th className="text-start px-2 py-2 font-bold">GML</th>
                <th className="text-start px-4 py-2 font-bold">HML*</th>
              </tr>
            </thead>
            <tbody>
              {AXLE_LIMITS.map((a) => (
                <tr key={a.config} className="border-b border-slate-800/60 last:border-0">
                  <td className="px-4 py-2.5 font-bold text-white">{a.config}</td>
                  <td className="px-2 py-2.5 text-slate-300 whitespace-nowrap">{a.gml}</td>
                  <td className="px-4 py-2.5 text-amber-300 font-bold">{a.hml}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Dimensions */}
        <div className="rounded-2xl border border-slate-700 overflow-hidden">
          <div className="px-4 py-3 bg-slate-800 font-black text-sm text-slate-200">📏 Legal dimensions &amp; speed</div>
          <table className="w-full text-xs bg-slate-800/40">
            <tbody>
              {DIMENSIONS.map((d) => (
                <tr key={d.item} className="border-b border-slate-800/60 last:border-0">
                  <td className="px-4 py-2.5 font-bold text-white">{d.item}</td>
                  <td className="px-2 py-2.5 text-amber-300 font-black whitespace-nowrap">{d.value}</td>
                  <td className="px-4 py-2.5 text-slate-500">{d.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="mt-4 bg-amber-500/5 border border-amber-500/30 rounded-2xl p-4">
        <p className="text-xs text-amber-200/80 leading-relaxed"><b>*HML:</b> {HML_NOTE}</p>
        <p className="text-xs text-amber-400/80 font-semibold mt-2">Source: NHVR mass &amp; dimension limits — always confirm route access on the NHVR Route Planner before you load to HML.</p>
      </div>

      {/* Weighbridges & checking stations */}
      <div className="mt-8">
        <h2 className="text-xl font-black text-white tracking-tight mb-1">🚦 {tr("weighTitle")}</h2>
        <p className="text-xs text-slate-400 mb-4">{WEIGH_NOTE}</p>

        <h3 className="text-xs font-black tracking-widest text-red-400/90 uppercase mb-2">🚨 {tr("weighHvss")}</h3>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5 mb-5">
          {WEIGHBRIDGES.filter((w) => w.type === "hvss").map((w) => (
            <div key={w.name} className="bg-red-500/5 border border-red-500/25 rounded-2xl p-3.5 slide-up">
              <div className="flex items-start justify-between gap-2">
                <h4 className="font-black text-white text-sm leading-snug">{w.name}</h4>
                <span className="shrink-0 text-[10px] font-black bg-red-500/15 text-red-300 border border-red-500/40 rounded-lg px-2 py-0.5">{w.state}</span>
              </div>
              <p className="text-xs text-slate-400 mt-1">🛣️ {w.road}</p>
              <p className="text-[11px] text-slate-500">{w.note}</p>
            </div>
          ))}
        </div>

        <h3 className="text-xs font-black tracking-widest text-emerald-400/90 uppercase mb-2">⚖️ {tr("weighPublic")}</h3>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {WEIGHBRIDGES.filter((w) => w.type === "public").map((w) => (
            <div key={w.name} className="bg-emerald-500/5 border border-emerald-500/25 rounded-2xl p-3.5 slide-up">
              <div className="flex items-start justify-between gap-2">
                <h4 className="font-black text-white text-sm leading-snug">{w.name}</h4>
                <span className="shrink-0 text-[10px] font-black bg-emerald-500/15 text-emerald-300 border border-emerald-500/40 rounded-lg px-2 py-0.5">{w.state}</span>
              </div>
              <p className="text-xs text-slate-400 mt-1">🛣️ {w.road}</p>
              <p className="text-[11px] text-slate-500">{w.note}</p>
              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${w.lat},${w.lon}`}
                target="_blank" rel="noreferrer"
                className="inline-block mt-2 text-[11px] font-black text-sky-300 bg-sky-500/10 border border-sky-500/40 rounded-xl px-3 py-1 hover:bg-sky-500/20 transition"
              >
                🗺️ Navigate (when parked)
              </a>
            </div>
          ))}
        </div>
        <p className="text-[11px] text-slate-500 mt-3">More 24/7 sites in the GoWeigh &amp; Netweigh networks — goweigh.com.au / netweigh.com.au.</p>
      </div>
    </div>
  );
}

function TruckSil({ combo }: { combo: string }) {
  const isSemi = combo.includes("semi");
  const isBd = combo.includes("B-double");
  const isT1 = combo.includes("Type 1");
  return (
    <svg viewBox="0 0 300 44" className="w-full h-11" aria-hidden>
      <line x1="0" y1="40" x2="300" y2="40" stroke="#334155" strokeWidth="2" />
      <g fill="#f59e0b">
        {/* prime mover */}
        <path d="M10 18h20l10 10v8H10z" />
        <circle cx="20" cy="38" r="5" fill="#fbbf24" />
        <circle cx="34" cy="38" r="5" fill="#fbbf24" />
        {/* trailer 1 */}
        <rect x="44" y="14" width={isSemi ? 90 : 70} height="18" rx="2" />
        <circle cx={isSemi ? 118 : 100} cy="38" r="5" fill="#fbbf24" />
        <circle cx={isSemi ? 130 : 110} cy="38" r="5" fill="#fbbf24" />
        {/* trailer 2 */}
        {(isBd || isT1 || combo.includes("Type 2")) && (
          <>
            <rect x={isBd ? 120 : 118} y="14" width="70" height="18" rx="2" />
            <circle cx={isBd ? 172 : 172} cy="38" r="5" fill="#fbbf24" />
            <circle cx={isBd ? 184 : 184} cy="38" r="5" fill="#fbbf24" />
          </>
        )}
        {/* trailer 3 */}
        {combo.includes("Type 2") && (
          <>
            <rect x="196" y="14" width="70" height="18" rx="2" />
            <circle cx="248" cy="38" r="5" fill="#fbbf24" />
            <circle cx="260" cy="38" r="5" fill="#fbbf24" />
          </>
        )}
      </g>
    </svg>
  );
}
