import { useEffect, useMemo, useState } from "react";
import { Lang, t } from "../i18n";
import { SectionHead } from "../App";
import { STANDARD_SOLO, BFM_SOLO, FATIGUE_NOTES, RULESETS } from "../data";
import { loadEvents, saveEvents, loadRuleset, saveRuleset, computeStats, fmtDur, Ev, RulesetKey } from "../fatigueStore";

export default function Fatigue({ lang }: { lang: Lang }) {
  const tr = (k: string) => t(lang, k);
  const [events, setEvents] = useState<Ev[]>(loadEvents);
  const [ruleset, setRuleset] = useState<RulesetKey>(loadRuleset);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const stats = useMemo(() => computeStats(events, now, ruleset), [events, now, ruleset]);
  const rs = RULESETS[ruleset];

  const push = (type: Ev["type"]) => {
    const next = [...events, { t: Date.now(), type }];
    setEvents(next);
    saveEvents(next);
  };

  const breakPct = Math.min(100, (stats.workSinceBreakMs / (rs.firstBreakAfterMin * 60000)) * 100);
  const dayPct = Math.min(100, (stats.workIn24Ms / (rs.maxWorkIn24Min * 60000)) * 100);

  const breakState = stats.msToBreak <= 0 ? "red" : stats.msToBreak <= 30 * 60000 ? "amber" : "green";
  const dayState = stats.msLeft24 <= 0 ? "red" : stats.msLeft24 <= 60 * 60000 ? "amber" : "green";

  // Every work limit (5.5h/8h/11h/24h, or the BFM ones) plus the 7-hour rest deadline.
  const nextLeft = stats.next ? stats.next.msLeft : Infinity;
  const restLeft = stats.longRestBy !== null ? stats.longRestBy - now : Infinity;
  const limitState =
    nextLeft <= 0 || restLeft <= 0 ? "red" :
    nextLeft <= 30 * 60000 || restLeft <= 60 * 60000 ? "amber" : "green";

  const banner =
    breakState === "red" || dayState === "red" || limitState === "red" ? { cls: "bg-red-500/15 border-red-500/50 text-red-300", txt: tr("breakOverdue"), icon: "🚨" } :
    breakState === "amber" || dayState === "amber" || limitState === "amber" ? { cls: "bg-amber-500/15 border-amber-500/50 text-amber-300", txt: tr("limitClose"), icon: "⚠️" } :
    { cls: "bg-emerald-500/10 border-emerald-500/40 text-emerald-300", txt: tr("allGood"), icon: "👍" };

  return (
    <div>
      <SectionHead icon="⏱️" title={tr("fatigueTitle")} sub={tr("fatigueSub")} />

      {/* Ruleset toggle */}
      <div className="flex gap-2 mb-4">
        {(Object.keys(RULESETS) as RulesetKey[]).map((k) => (
          <button
            key={k}
            onClick={() => { setRuleset(k); saveRuleset(k); }}
            className={`tap-big flex-1 rounded-2xl px-4 py-3 font-black text-sm border-2 transition ${
              ruleset === k ? "bg-amber-500 text-slate-900 border-amber-500" : "bg-slate-800/60 text-slate-300 border-slate-700 hover:border-amber-500/50"
            }`}
          >
            {RULESETS[k].label}
          </button>
        ))}
      </div>

      {/* Status banner */}
      <div className={`border-2 rounded-2xl px-4 py-3 mb-4 font-bold flex items-center gap-3 ${banner.cls}`}>
        <span className="text-2xl">{banner.icon}</span> {banner.txt}
      </div>

      {/* Live tracker */}
      <div className="grid md:grid-cols-2 gap-4 mb-4">
        <div className="glass border border-slate-700/60 rounded-2xl p-5 slide-up">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-black tracking-widest text-slate-400">{tr("yourStatus")}</span>
            <StatusPill status={stats.status} tr={tr} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <button onClick={() => push("work")} disabled={stats.status === "work"}
              className="tap-big rounded-2xl py-5 font-black text-lg bg-emerald-500 text-slate-900 disabled:opacity-30 hover:bg-emerald-400 active:scale-[0.98] transition">
              ▶ {tr("startWork")}
            </button>
            <button onClick={() => push("rest")} disabled={stats.status === "rest"}
              className="tap-big rounded-2xl py-5 font-black text-lg bg-sky-500 text-slate-900 disabled:opacity-30 hover:bg-sky-400 active:scale-[0.98] transition">
              ⏸ {tr("startRest")}
            </button>
          </div>
          <button onClick={() => push("off")} disabled={stats.status === "off"}
            className="tap-big w-full mt-3 rounded-2xl py-3 font-bold text-sm bg-slate-700 text-slate-200 disabled:opacity-30 hover:bg-slate-600 transition">
            ⏻ {tr("offDuty")}
          </button>
        </div>

        <div className="glass border border-slate-700/60 rounded-2xl p-5 slide-up">
          <div className="grid grid-cols-2 gap-3">
            <ArcGauge
              label={tr("workedThisShift")}
              value={fmtDur(stats.workSinceBreakMs)}
              sub={`${tr("next15")}: ${fmtDur(stats.msToBreak)}`}
              pct={breakPct}
              state={breakState}
            />
            <ArcGauge
              label={tr("workIn24")}
              value={fmtDur(stats.workIn24Ms)}
              sub={`${rs.maxWorkIn24Min / 60}h ${tr("sinceMidnight").toLowerCase()} · ${fmtDur(stats.msLeft24)} left`}
              pct={dayPct}
              state={dayState}
            />
          </div>
          <p className="text-[11px] text-slate-500 mt-3">{tr("ewdNote")}</p>
        </div>
      </div>

      {/* Every work limit, tightest first */}
      <section aria-labelledby="limits-title" className="glass border border-slate-700/60 rounded-2xl p-5 mb-4">
        <h3 id="limits-title" className="text-xs font-black tracking-widest text-slate-400 mb-3">{tr("limitsTitle")}</h3>
        <ul className="space-y-2">
          {[...stats.windows].sort((a, b) => a.msLeft - b.msLeft).map((w) => {
            const isNext = stats.next !== null && w.periodMin === stats.next.periodMin;
            const over = w.msLeft <= 0;
            const close = !over && w.msLeft <= 30 * 60000;
            return (
              <li key={w.periodMin}
                className={`flex items-center justify-between gap-3 rounded-xl px-3 py-2 text-sm border ${
                  over ? "border-red-500/50 bg-red-500/10" : close ? "border-amber-500/50 bg-amber-500/10" : isNext ? "border-slate-600 bg-slate-800/60" : "border-transparent"
                }`}>
                <span className="text-slate-300">
                  <span className="font-black text-white">{fmtMins(w.maxWorkMin)}</span> {tr("workInAny")} <span className="font-black text-white">{fmtMins(w.periodMin)}</span>
                </span>
                <span className={`font-black tabular-nums ${over ? "text-red-400" : close ? "text-amber-300" : "text-emerald-300"}`}>
                  {over ? `${tr("overBy")} ${fmtDur(-w.msLeft)}` : `${fmtDur(w.msLeft)} ${tr("timeLeft")}`}
                </span>
              </li>
            );
          })}
        </ul>
        <p className={`mt-3 text-sm font-bold ${restLeft <= 0 ? "text-red-400" : restLeft <= 60 * 60000 ? "text-amber-300" : "text-slate-300"}`}>
          {stats.longRestBy !== null
            ? `${tr("longRestBy")} ${new Date(stats.longRestBy).toLocaleString(lang === "en" ? "en-AU" : undefined, { weekday: "short", hour: "numeric", minute: "2-digit" })}`
            : tr("longRestUnknown")}
        </p>
        <p className="text-xs text-slate-400 mt-2">{tr("limitsNote")}</p>
      </section>

      {/* Official tables */}
      <div className="grid lg:grid-cols-2 gap-4">
        <RuleTable title={`📘 ${tr("standardHours")} — solo`} rows={STANDARD_SOLO} tr={tr} active={ruleset === "standard"} />
        <RuleTable title={`📗 ${tr("bfmHours")} — solo (NHVAS accredited)`} rows={BFM_SOLO} tr={tr} active={ruleset === "bfm"} />
      </div>

      <div className="mt-4 bg-slate-800/40 border border-slate-700/60 rounded-2xl p-4 space-y-1.5">
        {FATIGUE_NOTES.map((n, i) => (
          <p key={i} className="text-xs text-slate-400 leading-relaxed">{n}</p>
        ))}
        <p className="text-xs text-amber-400/80 font-semibold pt-1">
          Source: NHVR work &amp; rest hours tables — nhvr.gov.au
        </p>
      </div>
    </div>
  );
}

// 315 -> "5h 15m", 480 -> "8h"
function fmtMins(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m ? `${h}h ${m}m` : `${h}h`;
}

function StatusPill({ status, tr }: { status: string; tr: (k: string) => string }) {
  const map: Record<string, { cls: string; key: string }> = {
    work: { cls: "bg-emerald-500/20 text-emerald-300 border-emerald-500/50", key: "onDuty" },
    rest: { cls: "bg-sky-500/20 text-sky-300 border-sky-500/50", key: "onRest" },
    off: { cls: "bg-slate-600/30 text-slate-400 border-slate-600", key: "offDuty" },
  };
  const m = map[status];
  return <span className={`text-[11px] font-black px-3 py-1.5 rounded-full border ${m.cls} ${status === "work" ? "pulse-soft" : ""}`}>{tr(m.key)}</span>;
}

function ArcGauge({ label, value, sub, pct, state }: { label: string; value: string; sub: string; pct: number; state: string }) {
  const ARC = 188.5; // length of the semicircle path
  const clamped = Math.max(0, Math.min(100, pct));
  const offset = ARC * (1 - clamped / 100);
  const color = state === "red" ? "#ef4444" : state === "amber" ? "#fbbf24" : "#10b981";
  const glow = state === "red" ? "drop-shadow(0 0 6px rgba(239,68,68,0.7))" : state === "amber" ? "drop-shadow(0 0 6px rgba(251,191,36,0.6))" : "drop-shadow(0 0 5px rgba(16,185,129,0.5))";
  // needle angle: -90° (empty) → +90° (full)
  const angle = -90 + (clamped / 100) * 180;
  return (
    <div className="text-center">
      <div className="relative inline-block w-full max-w-[170px]">
        <svg viewBox="0 0 140 84" className="w-full">
          {/* tick marks */}
          {Array.from({ length: 11 }).map((_, i) => {
            const a = (-180 + i * 18) * (Math.PI / 180);
            const x1 = 70 + Math.cos(a) * 62, y1 = 70 + Math.sin(a) * 62;
            const x2 = 70 + Math.cos(a) * 56, y2 = 70 + Math.sin(a) * 56;
            return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#334155" strokeWidth={i % 5 === 0 ? 2.5 : 1.2} strokeLinecap="round" />;
          })}
          {/* track */}
          <path d="M 10 70 A 60 60 0 0 1 130 70" fill="none" stroke="#1e293b" strokeWidth="9" strokeLinecap="round" />
          {/* value arc */}
          <path
            d="M 10 70 A 60 60 0 0 1 130 70"
            fill="none" stroke={color} strokeWidth="9" strokeLinecap="round"
            strokeDasharray={ARC} strokeDashoffset={offset}
            className="gauge-arc" style={{ filter: glow }}
          />
          {/* needle */}
          <g transform={`rotate(${angle} 70 70)`} style={{ transition: "transform 0.8s cubic-bezier(0.22,1,0.36,1)" }}>
            <line x1="70" y1="70" x2="70" y2="22" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
          </g>
          <circle cx="70" cy="70" r="5.5" fill="#0e1526" stroke={color} strokeWidth="2.5" />
        </svg>
        <div className={`absolute inset-x-0 bottom-0 text-lg font-black tabular-nums ${state === "red" ? "text-red-400" : state === "amber" ? "text-amber-300" : "text-white"}`}>
          {value}
        </div>
      </div>
      <div className="text-[10px] font-black tracking-wider text-slate-400 uppercase mt-1.5">{label}</div>
      <p className="text-[10px] text-slate-500 mt-0.5 leading-snug">{sub}</p>
    </div>
  );
}

function RuleTable({ title, rows, tr, active }: { title: string; rows: typeof STANDARD_SOLO; tr: (k: string) => string; active: boolean }) {
  return (
    <div className={`rounded-2xl border overflow-hidden ${active ? "border-amber-500/60 bg-amber-500/5" : "border-slate-700 bg-slate-800/40"}`}>
      <div className={`px-4 py-3 font-black text-sm ${active ? "bg-amber-500/15 text-amber-300" : "bg-slate-800 text-slate-300"}`}>{title}</div>
      <table className="w-full text-xs">
        <thead>
          <tr className="text-slate-500 border-b border-slate-700/60">
            <th className="text-start px-4 py-2 font-bold">{tr("inAnyPeriod")}</th>
            <th className="text-start px-2 py-2 font-bold">{tr("maxWork")}</th>
            <th className="text-start px-4 py-2 font-bold">{tr("restRequired")}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-b border-slate-800/60 last:border-0">
              <td className="px-4 py-2.5 font-black text-white whitespace-nowrap">{r.period}</td>
              <td className="px-2 py-2.5 text-slate-300">{r.maxWork}</td>
              <td className="px-4 py-2.5 text-slate-400">{r.minRest}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
