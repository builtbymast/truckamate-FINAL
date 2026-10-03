import { RULESETS } from "./data";

export type EvType = "work" | "rest" | "off";
export interface Ev { t: number; type: EvType }
export type RulesetKey = keyof typeof RULESETS;

const KEY = "tm_fatigue_events";
const RS_KEY = "tm_ruleset";

export function loadEvents(): Ev[] {
  try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; }
}
export function saveEvents(evs: Ev[]) {
  localStorage.setItem(KEY, JSON.stringify(evs.slice(-500)));
}
export function loadRuleset(): RulesetKey {
  return (localStorage.getItem(RS_KEY) as RulesetKey) || "standard";
}
export function saveRuleset(r: RulesetKey) {
  localStorage.setItem(RS_KEY, r);
}

export interface Stats {
  status: EvType;
  workSinceBreakMs: number;   // continuous-ish work since last ≥15min rest
  workIn24Ms: number;         // total work in trailing 24h
  msToBreak: number;          // time of work remaining before 15-min break due
  msLeft24: number;           // work time remaining in 24h window
}

const M15 = 15 * 60 * 1000;

export function computeStats(events: Ev[], now: number, ruleset: RulesetKey): Stats {
  const rs = RULESETS[ruleset];
  const status: EvType = events.length ? events[events.length - 1].type : "off";

  // build segments
  const segs: { type: EvType; a: number; b: number }[] = [];
  for (let i = 0; i < events.length; i++) {
    const a = events[i].t;
    const b = i + 1 < events.length ? events[i + 1].t : now;
    if (b > a) segs.push({ type: events[i].type, a, b });
  }

  let acc = 0; // work since last qualifying (≥15 min) rest
  for (const s of segs) {
    if (s.type === "work") acc += s.b - s.a;
    else if (s.b - s.a >= M15) acc = 0;
  }

  const from = now - 24 * 3600 * 1000;
  let w24 = 0;
  for (const s of segs) {
    if (s.type !== "work") continue;
    const a = Math.max(s.a, from);
    const b = Math.min(s.b, now);
    if (b > a) w24 += b - a;
  }

  return {
    status,
    workSinceBreakMs: acc,
    workIn24Ms: w24,
    msToBreak: rs.firstBreakAfterMin * 60000 - acc,
    msLeft24: rs.maxWorkIn24Min * 60000 - w24,
  };
}

export function fmtDur(ms: number): string {
  const neg = ms < 0;
  ms = Math.abs(ms);
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  const core = h > 0 ? `${h}h ${String(m).padStart(2, "0")}m` : `${m}m ${String(s).padStart(2, "0")}s`;
  return (neg ? "-" : "") + core;
}
