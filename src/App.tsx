import { useEffect, useState } from "react";
import { Lang, LANGS, t } from "./i18n";
import Dashboard from "./components/Dashboard";
import Fatigue from "./components/Fatigue";
import RestStops from "./components/RestStops";
import Fuel from "./components/Fuel";
import Weather from "./components/Weather";
import Loads from "./components/Loads";
import Checklist from "./components/Checklist";
import Account from "./components/Account";
import HeadsUp from "./components/HeadsUp";
import MapView from "./components/MapView";
import { getSession, Session } from "./sync";

export type Tab = "home" | "map" | "fatigue" | "alerts" | "rest" | "fuel" | "weather" | "loads" | "check";

const NAV: { id: Tab; key: string; icon: string }[] = [
  { id: "home", key: "navHome", icon: "🏠" },
  { id: "map", key: "navMap", icon: "🗺️" },
  { id: "fatigue", key: "navFatigue", icon: "⏱️" },
  { id: "alerts", key: "navAlerts", icon: "📢" },
  { id: "rest", key: "navRest", icon: "🛏️" },
  { id: "fuel", key: "navFuel", icon: "⛽" },
  { id: "weather", key: "navWeather", icon: "🌦️" },
  { id: "loads", key: "navLoads", icon: "⚖️" },
  { id: "check", key: "navCheck", icon: "✅" },
];

// Mobile bottom nav: max 5 slots (CLAUDE.md §6). The rest live under "More".
const MOBILE_MAIN: Tab[] = ["home", "map", "alerts", "fatigue"];
const MOBILE_MORE = NAV.filter((n) => !MOBILE_MAIN.includes(n.id));

export default function App() {
  const [lang, setLang] = useState<Lang>(() => (localStorage.getItem("tm_lang") as Lang) || "en");
  const [tab, setTab] = useState<Tab>("home");
  const [gate, setGate] = useState(() => sessionStorage.getItem("tm_gate") !== "ok");
  const [langOpen, setLangOpen] = useState(false);
  const [session, setSession] = useState<Session | null>(getSession);
  const [accountOpen, setAccountOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);

  const dir = LANGS.find((l) => l.code === lang)?.dir ?? "ltr";
  useEffect(() => {
    document.documentElement.dir = dir;
    localStorage.setItem("tm_lang", lang);
  }, [lang, dir]);

  // Close the "More" sheet with Escape (keyboard and switch-access users)
  useEffect(() => {
    if (!moreOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setMoreOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [moreOpen]);

  const go = (next: Tab) => { setTab(next); setMoreOpen(false); };

  const tr = (k: string) => t(lang, k);

  if (gate) {
    return (
      <div className="relative min-h-screen bg-[#0c1220] flex items-center justify-center p-6 overflow-hidden" dir={dir}>
        <img src="/gate.jpg" alt="" className="absolute inset-0 w-full h-full object-cover opacity-55" />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0c1220]/60 via-[#0c1220]/40 to-[#0c1220]" />
        <div className="relative max-w-md w-full text-center slide-up">
          <div className="inline-block float-y"><Logo size={88} /></div>
          <h1 className="text-5xl font-black mt-4 tracking-tight grad-text drop-shadow-lg">TruckaMate</h1>
          <p className="text-slate-300 mt-1 font-medium drop-shadow">{tr("tagline")}</p>
          <div className="h-px w-48 mx-auto mt-5 shimmer-line rounded-full" />
          <div className="mt-6 glass-strong rounded-3xl p-6 glow-ring">
            <div className="text-5xl mb-3">🛑</div>
            <p className="text-amber-200 text-lg font-semibold leading-snug">{tr("safetyBanner")}</p>
          </div>
          <button
            onClick={() => { sessionStorage.setItem("tm_gate", "ok"); setGate(false); }}
            className="tap-big mt-6 w-full bg-gradient-to-r from-amber-500 via-amber-400 to-orange-400 hover:brightness-110 active:scale-[0.98] transition text-slate-900 text-xl font-black rounded-2xl py-4 glow-amber"
          >
            {tr("imParked")} →
          </button>
          <div className="flex justify-center gap-2 mt-6 flex-wrap">
            {LANGS.map((l) => (
              <button
                key={l.code}
                onClick={() => setLang(l.code)}
                className={`px-3 py-2 rounded-xl text-sm font-semibold border transition ${
                  lang === l.code ? "bg-amber-500 text-slate-900 border-amber-500 glow-amber" : "glass text-slate-200 hover:border-amber-500/50"
                }`}
              >
                {l.flag} {l.label}
              </button>
            ))}
          </div>
          <p className="text-slate-500 text-xs mt-6 drop-shadow">{tr("emergency")}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0c1220] text-slate-200 pb-[calc(6rem+env(safe-area-inset-bottom))] md:pb-8" dir={dir}>
      {/* Top bar */}
      <header className="sticky top-0 z-40 glass-strong border-b border-slate-800/60">
        <div className="h-[2px] w-full shimmer-line" />
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
          <button onClick={() => setTab("home")} className="flex items-center gap-2.5">
            <Logo size={38} />
            <div className="text-start">
              <div className="text-xl font-black grad-text leading-none tracking-tight">TruckaMate</div>
              <div className="text-[10px] text-slate-500 font-medium">EVERY TRUCKIE'S CO-PILOT</div>
            </div>
          </button>

          {/* Desktop nav */}
          <nav className="hidden md:flex items-center gap-1">
            {NAV.map((n) => (
              <button
                key={n.id}
                onClick={() => setTab(n.id)}
                aria-current={tab === n.id ? "page" : undefined}
                className={`px-3 py-2 rounded-xl text-sm font-bold transition ${
                  tab === n.id ? "bg-amber-500 text-slate-900 glow-amber" : "text-slate-400 hover:text-amber-300 hover:bg-slate-800/70"
                }`}
              >
                <span className="me-1.5">{n.icon}</span>{tr(n.key)}
              </button>
            ))}
          </nav>

          {/* Account */}
          <button
            onClick={() => setAccountOpen(true)}
            className={`tap-big px-3 py-2 rounded-xl border text-sm font-bold transition ${
              session ? "bg-emerald-500/15 border-emerald-500/50 text-emerald-300" : "bg-slate-800 border-slate-700 text-slate-300 hover:border-amber-500/60"
            }`}
            aria-label={tr("account")}
          >
            👤<span className="hidden lg:inline ms-1">{session ? session.name : tr("login")}</span>
          </button>

          {/* Language */}
          <div className="relative">
            <button
              onClick={() => setLangOpen((v) => !v)}
              className="tap-big px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-sm font-bold hover:border-amber-500/60 transition"
              aria-label={tr("language")}
            >
              {LANGS.find((l) => l.code === lang)?.flag} <span className="hidden sm:inline">{LANGS.find((l) => l.code === lang)?.label}</span> ▾
            </button>
            {langOpen && (
              <div className="absolute end-0 mt-2 w-48 bg-slate-800 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden z-50">
                {LANGS.map((l) => (
                  <button
                    key={l.code}
                    onClick={() => { setLang(l.code); setLangOpen(false); }}
                    className={`w-full text-start px-4 py-3 text-sm font-semibold hover:bg-slate-700 transition ${lang === l.code ? "text-amber-400" : "text-slate-200"}`}
                  >
                    {l.flag} {l.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="max-w-6xl mx-auto px-4 py-6">
        {tab === "home" && <Dashboard lang={lang} go={setTab} />}
        {tab === "map" && <MapView lang={lang} />}
        {tab === "fatigue" && <Fatigue lang={lang} />}
        {tab === "alerts" && <HeadsUp lang={lang} openAccount={() => setAccountOpen(true)} />}
        {tab === "rest" && <RestStops lang={lang} />}
        {tab === "fuel" && <Fuel lang={lang} />}
        {tab === "weather" && <Weather lang={lang} />}
        {tab === "loads" && <Loads lang={lang} />}
        {tab === "check" && <Checklist lang={lang} />}

        <footer className="mt-10 border-t border-slate-800 pt-6 text-center">
          <p className="text-xs text-slate-500 max-w-2xl mx-auto leading-relaxed">{tr("disclaimer")}</p>
          <p className="text-xs text-slate-600 mt-3 font-semibold">{tr("emergency")}</p>
          <p className="text-[11px] text-slate-700 mt-2">TruckaMate v1.0 · Built for Aussie truckies, with your back covered 🇦🇺</p>
        </footer>
      </main>

      {accountOpen && (
        <Account lang={lang} session={session} onSession={setSession} onClose={() => setAccountOpen(false)} />
      )}

      {/* Mobile "More" sheet: the tabs that don't fit in the 5-slot bar */}
      {moreOpen && (
        <div className="md:hidden fixed inset-0 z-30" role="presentation">
          <button
            type="button"
            className="absolute inset-0 w-full h-full bg-black/60"
            onClick={() => setMoreOpen(false)}
            aria-label={tr("navMoreClose")}
            tabIndex={-1}
          />
          <div
            id="tm-more-sheet"
            role="dialog"
            aria-label={tr("navMore")}
            className="absolute inset-x-0 bottom-0 glass-strong rounded-t-3xl border-t border-slate-800/60 p-4 pb-[calc(5.5rem+env(safe-area-inset-bottom))] slide-up"
          >
            <div className="grid grid-cols-2 gap-3">
              {MOBILE_MORE.map((n, i) => (
                <button
                  key={n.id}
                  type="button"
                  autoFocus={i === 0}
                  onClick={() => go(n.id)}
                  aria-current={tab === n.id ? "page" : undefined}
                  className={`min-h-[56px] flex items-center gap-3 px-4 rounded-2xl border text-base font-bold transition ${
                    tab === n.id
                      ? "bg-amber-500 text-slate-900 border-amber-500 glow-amber"
                      : "bg-slate-800/80 border-slate-700 text-slate-200 active:bg-slate-700"
                  }`}
                >
                  <span className="text-2xl leading-none" aria-hidden="true">{n.icon}</span>
                  {tr(n.key)}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Mobile bottom nav: 5 slots, 56px tall targets, 12px labels (gloves) */}
      <nav
        aria-label={tr("navMain")}
        className="md:hidden fixed bottom-0 inset-x-0 z-40 glass-strong border-t border-slate-800/60 pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-5">
          {MOBILE_MAIN.map((id) => NAV.find((n) => n.id === id)!).map((n) => {
            const active = tab === n.id && !moreOpen;
            return (
              <button
                key={n.id}
                type="button"
                onClick={() => go(n.id)}
                aria-current={active ? "page" : undefined}
                className={`min-h-[56px] flex flex-col items-center justify-center py-2 gap-1 transition ${active ? "text-amber-400" : "text-slate-400"}`}
              >
                <span className="text-2xl leading-none" aria-hidden="true">{n.icon}</span>
                <span className="text-xs font-bold leading-tight">{tr(n.key)}</span>
              </button>
            );
          })}
          {(() => {
            const inMore = MOBILE_MORE.some((n) => n.id === tab);
            const active = moreOpen || inMore;
            return (
              <button
                type="button"
                onClick={() => setMoreOpen((v) => !v)}
                aria-expanded={moreOpen}
                aria-controls="tm-more-sheet"
                aria-current={inMore && !moreOpen ? "page" : undefined}
                className={`min-h-[56px] flex flex-col items-center justify-center py-2 gap-1 transition ${active ? "text-amber-400" : "text-slate-400"}`}
              >
                <span className="text-2xl leading-none" aria-hidden="true">☰</span>
                <span className="text-xs font-bold leading-tight">{tr("navMore")}</span>
              </button>
            );
          })()}
        </div>
      </nav>
    </div>
  );
}

export function Logo({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
      <rect width="64" height="64" rx="14" fill="#f59e0b" />
      <g fill="#0c1220">
        <rect x="8" y="26" width="26" height="16" rx="2" />
        <path d="M34 30h10l8 8v4H34z" />
        <circle cx="17" cy="46" r="5" />
        <circle cx="27" cy="46" r="5" />
        <circle cx="45" cy="46" r="5" />
        <rect x="36" y="32" width="7" height="5" rx="1" fill="#f59e0b" />
      </g>
      <path d="M8 20h48" stroke="#0c1220" strokeWidth="3" strokeDasharray="6 4" strokeLinecap="round" />
    </svg>
  );
}

export function SectionHead({ title, sub, icon }: { title: string; sub: string; icon: string }) {
  return (
    <div className="mb-5 slide-up">
      <h2 className="text-2xl md:text-3xl font-black text-white tracking-tight">
        <span className="me-2">{icon}</span>{title}
      </h2>
      <p className="text-slate-400 text-sm mt-1">{sub}</p>
    </div>
  );
}
