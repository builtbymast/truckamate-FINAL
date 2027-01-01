/// <reference types="vite/client" />
import { useEffect, useState } from "react";
import { Lang, t } from "../i18n";
import {
  attributions,
  fetchStopsNear,
  keyAmenities,
  nearest,
  type StopWithDistance,
  type SupabaseConfig,
} from "../lib/stops/officialStops";

const SEARCH_KM = 150;
const MAX_SHOWN = 20;

function supabaseConfig(): SupabaseConfig | null {
  const url = import.meta.env.VITE_SUPABASE_URL;
  const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  return typeof url === "string" && url && typeof key === "string" && key ? { url, key } : null;
}

const TYPE_KEY: Record<string, string> = {
  rest_area: "stopTypeRestArea",
  roadhouse: "stopTypeRoadhouse",
  truck_parking: "stopTypeTruckParking",
};

type State =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "error" }
  | { kind: "ready"; stops: StopWithDistance[]; credits: string[] };

/**
 * Official state rest-area data (Supabase `stops_geo`), nearest first.
 * Shows nothing at all until the Supabase env vars are set, so the Rest tab
 * keeps working exactly as before on any build without them.
 */
export default function NearbyOfficialStops({ lang, pos }: { lang: Lang; pos: { lat: number; lon: number } | null }) {
  const tr = (k: string) => t(lang, k);
  const cfg = supabaseConfig();
  const [state, setState] = useState<State>({ kind: "idle" });

  useEffect(() => {
    if (!cfg || !pos) { setState({ kind: "idle" }); return; }
    const ctrl = new AbortController();
    setState({ kind: "loading" });
    fetchStopsNear(cfg, pos.lat, pos.lon, SEARCH_KM, fetch, ctrl.signal)
      .then((rows) => {
        const stops = nearest(rows, pos.lat, pos.lon, SEARCH_KM, MAX_SHOWN);
        setState({ kind: "ready", stops, credits: attributions(rows) });
      })
      .catch(() => { if (!ctrl.signal.aborted) setState({ kind: "error" }); });
    return () => ctrl.abort();
    // cfg comes from build-time env, so it never changes while the app runs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pos?.lat, pos?.lon]);

  if (!cfg) return null;

  return (
    <section aria-labelledby="official-stops-head" className="mb-5">
      <h3 id="official-stops-head" className="font-black text-white text-base mb-1">{tr("officialStopsTitle")}</h3>
      <p className="text-xs text-slate-400 mb-3">{tr("officialStopsSub")}</p>

      {state.kind === "idle" && <p className="text-sm text-slate-300">{tr("officialStopsNeedGps")}</p>}
      {state.kind === "loading" && <p className="text-sm text-slate-300 pulse-soft" role="status">{tr("officialStopsLoading")}</p>}
      {state.kind === "error" && <p className="text-sm text-amber-300" role="status">{tr("officialStopsError")}</p>}

      {state.kind === "ready" && state.stops.length === 0 && (
        <p className="text-sm text-slate-300" role="status">{tr("officialStopsNone")}</p>
      )}

      {state.kind === "ready" && state.stops.length > 0 && (
        <>
          <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {state.stops.map((s) => {
              const amen = keyAmenities(s.amenities);
              return (
                <li key={s.id} className="bg-slate-800/50 border border-emerald-500/30 rounded-2xl p-4">
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="font-black text-white leading-snug">{s.name}</h4>
                    <div className="shrink-0 flex flex-col items-end gap-1">
                      <span className="text-xs font-black bg-slate-700 text-amber-300 rounded-lg px-2 py-1">{s.state}</span>
                      <span className="text-xs font-black rounded-lg px-2 py-1 bg-slate-900 text-emerald-300 border border-emerald-500/40">
                        {s.distKm < 10 ? s.distKm.toFixed(1) : Math.round(s.distKm)} km
                      </span>
                    </div>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">{tr(TYPE_KEY[s.type] ?? "stopTypeRestArea")}</p>
                  {amen.length > 0 ? (
                    <ul className="flex flex-wrap gap-1.5 mt-3" aria-label={tr("officialStopsAmenities")}>
                      {amen.map((k) => (
                        <li key={k} className="text-xs font-bold bg-slate-900/80 border border-slate-700 text-slate-300 rounded-full px-2.5 py-1">
                          {tr(k)}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-slate-500 mt-3">{tr("officialStopsNoAmenities")}</p>
                  )}
                  <a
                    href={`https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lng}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center min-h-12 mt-3 text-xs font-black text-sky-300 bg-sky-500/10 border border-sky-500/40 rounded-xl px-4 hover:bg-sky-500/20 transition"
                  >
                    {tr("navigate")}
                  </a>
                </li>
              );
            })}
          </ul>
          {state.credits.length > 0 && (
            <p className="text-xs text-slate-500 mt-3 leading-relaxed">
              {tr("officialStopsCredit")} {state.credits.join(" · ")}
            </p>
          )}
        </>
      )}
    </section>
  );
}
