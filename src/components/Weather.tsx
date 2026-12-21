import { useEffect, useState } from "react";
import { Lang, t } from "../i18n";
import { SectionHead } from "../App";
import { WEATHER_POINTS, WMO_CODES } from "../data";

interface Wx {
  temp: number;
  wind: number;
  gust: number;
  code: number;
  rain: number;
}

export default function Weather({ lang }: { lang: Lang }) {
  const tr = (k: string) => t(lang, k);
  const [data, setData] = useState<Record<string, Wx> | null>(null);
  const [err, setErr] = useState(false);
  const [updated, setUpdated] = useState<Date | null>(null);

  useEffect(() => {
    const lats = WEATHER_POINTS.map((p) => p.lat).join(",");
    const lons = WEATHER_POINTS.map((p) => p.lon).join(",");
    fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lons}&current=temperature_2m,precipitation,weather_code,wind_speed_10m,wind_gusts_10m&timezone=Australia%2FBrisbane`
    )
      .then((r) => r.json())
      .then((arr) => {
        const list = Array.isArray(arr) ? arr : [arr];
        const out: Record<string, Wx> = {};
        list.forEach((d: any, i: number) => {
          const c = d.current;
          out[WEATHER_POINTS[i].name] = {
            temp: c.temperature_2m,
            wind: c.wind_speed_10m,
            gust: c.wind_gusts_10m,
            code: c.weather_code,
            rain: c.precipitation,
          };
        });
        setData(out);
        setUpdated(new Date());
      })
      .catch(() => setErr(true));
  }, []);

  return (
    <div>
      <SectionHead icon="🌦️" title={tr("weatherTitle")} sub={tr("weatherSub")} />

      {err && (
        <div className="bg-red-500/10 border border-red-500/40 rounded-2xl p-4 text-red-300 text-sm font-semibold">
          Couldn't reach the weather service — check your connection and refresh.
        </div>
      )}
      {!data && !err && (
        <div className="text-slate-400 text-sm font-semibold py-10 text-center pulse-soft">🌏 {tr("loading")}</div>
      )}

      {data && (
        <>
          <p className="text-xs text-slate-500 mb-3">
            {tr("refreshed")}: {updated?.toLocaleTimeString("en-AU", { hour: "2-digit", minute: "2-digit" })} · Live data —{" "}
            <a
              href="https://open-meteo.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="underline decoration-slate-600 hover:text-amber-300"
            >
              Open-Meteo.com
            </a>{" "}
            (
            <a
              href="https://creativecommons.org/licenses/by/4.0/"
              target="_blank"
              rel="noopener noreferrer"
              className="underline decoration-slate-600 hover:text-amber-300"
            >
              CC BY 4.0
            </a>
            )
          </p>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {WEATHER_POINTS.map((p) => {
              const w = data[p.name];
              if (!w) return null;
              const meta = WMO_CODES[w.code] ?? { desc: "—", icon: "🌡️" };
              const windy = w.gust >= 60;
              const wet = w.rain > 0.2 || [61, 63, 65, 80, 81, 82, 95, 96, 99].includes(w.code);
              return (
                <div
                  key={p.name}
                  className={`rounded-2xl border p-4 slide-up ${
                    windy || wet ? "border-amber-500/50 bg-amber-500/5" : "border-slate-700 bg-slate-800/50"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <h3 className="font-black text-white text-sm">{p.name}</h3>
                    <span className="text-2xl">{meta.icon}</span>
                  </div>
                  <p className="text-[10px] text-slate-500 font-semibold">{p.corridor}</p>
                  <div className="mt-2 text-3xl font-black text-white tabular-nums">{Math.round(w.temp)}°</div>
                  <p className="text-xs text-slate-400">{meta.desc}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5 text-[10px] font-bold">
                    <span className={`rounded-full px-2 py-0.5 border ${windy ? "border-amber-500/60 text-amber-300" : "border-slate-700 text-slate-400"}`}>
                      💨 {Math.round(w.wind)} km/h (gust {Math.round(w.gust)})
                    </span>
                    {w.rain > 0 && (
                      <span className="rounded-full px-2 py-0.5 border border-sky-500/50 text-sky-300">🌧️ {w.rain} mm</span>
                    )}
                  </div>
                  {windy && <p className="text-[10px] text-amber-400 font-black mt-2">⚠️ High-sided vehicles take care</p>}
                </div>
              );
            })}
          </div>
        </>
      )}

      <div className="mt-5 bg-slate-800/40 border border-slate-700/60 rounded-2xl p-4">
        <h4 className="font-black text-white text-sm mb-1.5">🚧 Live road closures &amp; flooding</h4>
        <p className="text-xs text-slate-400 leading-relaxed">
          Always check the official feeds before a run: <b>QLDTraffic</b> (13 19 40) · <b>Live Traffic NSW</b> (132 701) ·
          <b> VicTraffic</b> · <b>Traffic SA</b> · <b>Main Roads WA</b> (138 138) · <b>NT Road Report</b> (1800 246 199) ·
          <b> Transport TAS</b>. Wet season up north and flooding out west can shut a highway in hours.
        </p>
      </div>
    </div>
  );
}
