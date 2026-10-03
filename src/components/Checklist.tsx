import { useEffect, useState } from "react";
import { Lang, t } from "../i18n";
import { SectionHead } from "../App";
import { CHECKLIST } from "../data";

const KEY = "tm_checklist";

function load(): Record<string, boolean> {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || "{}");
    if (saved.date === new Date().toDateString()) return saved.items || {};
  } catch { /* noop */ }
  return {};
}

export default function Checklist({ lang }: { lang: Lang }) {
  const tr = (k: string) => t(lang, k);
  const [items, setItems] = useState<Record<string, boolean>>(load);

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify({ date: new Date().toDateString(), items }));
  }, [items]);

  const done = CHECKLIST.filter((c) => items[c.id]).length;
  const pct = Math.round((done / CHECKLIST.length) * 100);
  const complete = done === CHECKLIST.length;

  return (
    <div>
      <SectionHead icon="✅" title={tr("checkTitle")} sub={tr("checkSub")} />

      {/* Progress */}
      <div className={`rounded-2xl border-2 p-5 mb-4 flex items-center gap-5 transition ${complete ? "border-emerald-500/60 bg-emerald-500/10" : "border-slate-700 bg-slate-800/50"}`}>
        <div className="relative w-20 h-20 shrink-0">
          <svg viewBox="0 0 80 80" className="w-full h-full -rotate-90">
            <circle cx="40" cy="40" r="34" fill="none" stroke="#1e293b" strokeWidth="9" />
            <circle
              cx="40" cy="40" r="34" fill="none"
              stroke={complete ? "#10b981" : "#f59e0b"}
              strokeWidth="9" strokeLinecap="round"
              strokeDasharray={`${(pct / 100) * 213.6} 213.6`}
              className="transition-all duration-500"
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center font-black text-white text-lg">{pct}%</div>
        </div>
        <div className="flex-1">
          <div className="text-2xl font-black text-white">{done} / {CHECKLIST.length}</div>
          {complete
            ? <p className="text-emerald-400 font-black text-sm mt-1">🎉 {tr("allChecked")}</p>
            : <p className="text-slate-400 text-sm mt-1">{tr("checkSub")}</p>}
        </div>
        <button
          onClick={() => setItems({})}
          className="tap-big shrink-0 px-4 py-3 rounded-xl bg-slate-700 hover:bg-slate-600 text-xs font-black transition"
        >
          🔄 {tr("resetChecklist")}
        </button>
      </div>

      <div className="grid md:grid-cols-2 gap-2.5">
        {CHECKLIST.map((c, i) => {
          const on = !!items[c.id];
          return (
            <button
              key={c.id}
              onClick={() => setItems((prev) => ({ ...prev, [c.id]: !prev[c.id] }))}
              className={`tap-big text-start flex items-center gap-3.5 rounded-2xl border-2 px-4 py-3.5 transition active:scale-[0.99] slide-up ${
                on ? "border-emerald-500/50 bg-emerald-500/10" : "border-slate-700 bg-slate-800/50 hover:border-amber-500/40"
              }`}
              style={{ animationDelay: `${i * 30}ms` }}
            >
              <span className={`shrink-0 w-8 h-8 rounded-xl border-2 flex items-center justify-center text-lg font-black transition ${
                on ? "bg-emerald-500 border-emerald-500 text-slate-900" : "border-slate-600 text-transparent"
              }`}>✓</span>
              <span className={`text-sm font-semibold leading-snug ${on ? "text-emerald-200/80 line-through decoration-emerald-500/40" : "text-slate-200"}`}>
                {c.label}
              </span>
            </button>
          );
        })}
      </div>

      <p className="text-xs text-slate-500 mt-5 leading-relaxed">
        📋 Based on standard heavy vehicle daily inspection practice. Your operator's NHVAS Maintenance Management
        checklist takes priority — this is your quick memory-jogger so nothing gets missed at 4am.
      </p>
    </div>
  );
}
