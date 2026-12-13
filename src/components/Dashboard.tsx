import { useEffect, useMemo, useState } from "react";
import { Lang, t } from "../i18n";
import { Tab } from "../App";
import { FUEL_CITIES, FUEL_ASOF, RULESETS } from "../data";
import { loadEvents, loadRuleset, computeStats, fmtDur } from "../fatigueStore";
import StillOnDutyBanner from "./StillOnDutyBanner";

export default function Dashboard({ lang, go }: { lang: Lang; go: (t: Tab) => void }) {
  const tr = (k: string) => t(lang, k);
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const ruleset = loadRuleset();
  const stats = useMemo(() => computeStats(loadEvents(), now, ruleset), [now, ruleset]);
  const cheapest = [...FUEL_CITIES].sort((a, b) => a.diesel - b.diesel)[0];

  const hour = new Date(now).getHours();
  const greet = hour < 12 ? tr("gday") : hour < 18 ? tr("gday") : tr("gday");
  const clock = new Date(now).toLocaleTimeString("en-AU", { hour: "2-digit", minute: "2-digit" });
  const date = new Date(now).toLocaleDateString("en-AU", { weekday: "long", day: "numeric", month: "long" });

  return (
    <div className="slide-up">
      {/* Hero — cinematic road train artwork */}
      <div className="relative overflow-hidden rounded-3xl border border-slate-700/70 mb-5 min-h-[300px] md:min-h-[340px] flex flex-col justify-end">
        <img
          src="/hero.jpg"
          alt=""
          className="absolute inset-0 w-full h-full object-cover object-[35%_40%]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0c1220] via-[#0c1220]/55 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0c1220]/70 via-transparent to-transparent" />

        {/* animated road line */}
        <svg className="absolute bottom-0 inset-x-0 w-full h-8 opacity-70" viewBox="0 0 800 24" preserveAspectRatio="none" aria-hidden>
          <line x1="0" y1="12" x2="800" y2="12" stroke="#f59e0b" strokeWidth="2.5" strokeDasharray="28 20" className="road-dash" strokeLinecap="round" />
        </svg>

        <div className="relative p-6 md:p-8">
          <div className="flex items-end justify-between gap-4 flex-wrap">
            <div>
              <div className="inline-flex items-center gap-2 glass rounded-full px-3 py-1 mb-3">
                <span className="w-2 h-2 rounded-full bg-emerald-400 pulse-soft" />
                <span className="text-[10px] font-black tracking-widest text-slate-300">EVERY TRUCKIE'S CO-PILOT</span>
              </div>
              <h1 className="text-3xl md:text-5xl font-black tracking-tight leading-none">
                <span className="text-white">{greet}, </span>
                <span className="grad-text">legend</span>
                <span> 👋</span>
              </h1>
              <p className="text-slate-300/90 mt-2 font-medium drop-shadow">{tr("driveSafe")}</p>
            </div>
            <div className="text-end glass rounded-2xl px-4 py-3">
              <div className="text-3xl md:text-4xl font-black grad-text tabular-nums leading-none">{clock}</div>
              <div className="text-[11px] text-slate-400 font-semibold mt-1">{date}</div>
            </div>
          </div>

          {/* Safety strip */}
          <div className="mt-5 flex items-center gap-3 glass-strong rounded-2xl px-4 py-3">
            <span className="text-2xl float-y">🦺</span>
            <p className="text-amber-200/90 text-sm font-semibold">{tr("safetyBanner")}</p>
          </div>
        </div>
      </div>

      {/* Forgot-to-change-status reminder; opens Hours, where Start Rest / Off Duty live */}
      <StillOnDutyBanner stats={stats} tr={tr} onClick={() => go("fatigue")} />

      {/* Quick glance */}
      <h3 className="text-xs font-black tracking-widest text-slate-500 mb-3">{tr("quickGlance").toUpperCase()}</h3>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        <GlanceCard
          onClick={() => go("fatigue")}
          icon="⏱️"
          label={tr("workIn24")}
          value={fmtDur(stats.workIn24Ms)}
          sub={`${RULESETS[ruleset].label} · max ${RULESETS[ruleset].maxWorkIn24Min / 60}h`}
          tone={stats.msLeft24 <= 0 ? "red" : stats.msLeft24 <= 3600000 ? "amber" : "green"}
        />
        <GlanceCard
          onClick={() => go("fatigue")}
          icon={stats.status === "work" ? "🟢" : stats.status === "rest" ? "🔵" : "⚪"}
          label={tr("yourStatus")}
          value={tr(stats.status === "work" ? "onDuty" : stats.status === "rest" ? "onRest" : "offDuty")}
          sub={stats.status === "work" ? `${tr("next15")}: ${fmtDur(stats.msToBreak)}` : "—"}
          tone={stats.status === "work" && stats.msToBreak <= 0 ? "red" : "neutral"}
        />
        <GlanceCard
          onClick={() => go("fuel")}
          icon="⛽"
          label={tr("fuelTitle")}
          value={`${cheapest.diesel.toFixed(1)}c`}
          sub={`Cheapest capital: ${cheapest.city} · ${FUEL_ASOF}`}
          tone="neutral"
        />
        <GlanceCard
          onClick={() => go("check")}
          icon="✅"
          label={tr("checkTitle")}
          value={checkProgress()}
          sub={tr("navCheck")}
          tone="neutral"
        />
      </div>

      {/* Feature tiles */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
        <Tile go={() => go("map")} icon="🗺️" title={tr("mapTitle")} desc={tr("mapSub")} accent="from-purple-500/20" />
        <Tile go={() => go("fatigue")} icon="⏱️" title={tr("fatigueTitle")} desc={tr("fatigueSub")} accent="from-emerald-500/20" />
        <Tile go={() => go("rest")} icon="🛏️" title={tr("restTitle")} desc={tr("restSub")} accent="from-sky-500/20" />
        <Tile go={() => go("fuel")} icon="⛽" title={tr("fuelTitle")} desc={tr("fuelSub")} accent="from-amber-500/20" />
        <Tile go={() => go("weather")} icon="🌦️" title={tr("weatherTitle")} desc={tr("weatherSub")} accent="from-indigo-500/20" />
        <Tile go={() => go("loads")} icon="⚖️" title={tr("loadsTitle")} desc={tr("loadsSub")} accent="from-rose-500/20" />
        <Tile go={() => go("check")} icon="✅" title={tr("checkTitle")} desc={tr("checkSub")} accent="from-lime-500/20" />
      </div>
    </div>
  );
}

function checkProgress(): string {
  try {
    const saved = JSON.parse(localStorage.getItem("tm_checklist") || "{}");
    const today = new Date().toDateString();
    if (saved.date !== today) return "0 / 12";
    const n = Object.values(saved.items || {}).filter(Boolean).length;
    return `${n} / 12`;
  } catch { return "0 / 12"; }
}

function GlanceCard({ icon, label, value, sub, tone, onClick }: {
  icon: string; label: string; value: string; sub: string; tone: string; onClick: () => void;
}) {
  const ring = tone === "red" ? "border-red-500/60" : tone === "amber" ? "border-amber-500/60" : tone === "green" ? "border-emerald-500/40" : "border-slate-700";
  return (
    <button onClick={onClick} className={`text-start glass border ${ring} rounded-2xl p-4 hover:border-amber-500/50 active:scale-[0.98] transition`}>
      <div className="text-xl mb-1.5">{icon}</div>
      <div className="text-[10px] font-black tracking-wider text-slate-500 uppercase">{label}</div>
      <div className="text-lg font-black text-white mt-0.5 leading-tight">{value}</div>
      <div className="text-[10px] text-slate-500 mt-1">{sub}</div>
    </button>
  );
}

function Tile({ go, icon, title, desc, accent }: { go: () => void; icon: string; title: string; desc: string; accent: string }) {
  return (
    <button onClick={go} className={`text-start rounded-2xl border border-slate-700 bg-gradient-to-br ${accent} to-slate-800/60 p-5 hover:border-amber-500/50 hover:-translate-y-0.5 active:scale-[0.98] transition`}>
      <div className="text-3xl mb-2">{icon}</div>
      <div className="font-black text-white">{title}</div>
      <div className="text-xs text-slate-400 mt-1 leading-relaxed">{desc}</div>
    </button>
  );
}


