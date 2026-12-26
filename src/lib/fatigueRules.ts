// Fatigue work-limit maths for the live tracker.
// Pure functions, no imports, so they can be tested with `node --test`.
//
// Source: NHVR work and rest hours, solo drivers (nhvr.gov.au/work-and-rest).
// This is a guide for the driver only. The written work diary or EWD is the legal record.

export type EvType = "work" | "rest" | "off";
export interface Ev { t: number; type: EvType }

export interface WorkWindow {
  periodMin: number;  // "in any period of ..."
  maxWorkMin: number; // "... no more than this much work"
}

// Solo driver tables. 7-day and 14-day rows aren't tracked live (the log keeps 500 events).
export const WORK_WINDOWS: Record<"standard" | "bfm", WorkWindow[]> = {
  standard: [
    { periodMin: 330, maxWorkMin: 315 },  // 5.5 h -> 5.25 h work
    { periodMin: 480, maxWorkMin: 450 },  // 8 h   -> 7.5 h work
    { periodMin: 660, maxWorkMin: 600 },  // 11 h  -> 10 h work
    { periodMin: 1440, maxWorkMin: 720 }, // 24 h  -> 12 h work
  ],
  bfm: [
    { periodMin: 375, maxWorkMin: 360 },  // 6.25 h -> 6 h work
    { periodMin: 540, maxWorkMin: 510 },  // 9 h    -> 8.5 h work
    { periodMin: 720, maxWorkMin: 660 },  // 12 h   -> 11 h work
    { periodMin: 1440, maxWorkMin: 840 }, // 24 h   -> 14 h work
  ],
};

const MIN = 60_000;
export const SHORT_REST_MS = 15 * MIN; // rest under 15 continuous minutes doesn't count as rest
export const LONG_REST_MS = 7 * 60 * MIN; // 7 continuous hours stationary rest in every 24 h
const DAY_MS = 24 * 60 * MIN;

export interface Seg { type: EvType; a: number; b: number; counts: boolean }

// Turn the event log into segments. A rest or off-duty block shorter than 15 minutes
// counts as work, because the NHVR says it doesn't count as rest time. That includes a
// rest that's still running: if the driver went back to work right now, it would be too short.
export function toSegments(events: Ev[], now: number): Seg[] {
  const segs: Seg[] = [];
  const sorted = [...events].sort((x, y) => x.t - y.t);
  for (let i = 0; i < sorted.length; i++) {
    const a = sorted[i].t;
    if (a >= now) break;
    const b = Math.min(i + 1 < sorted.length ? sorted[i + 1].t : now, now);
    if (b <= a) continue;
    const type = sorted[i].type;
    const counts = type === "work" || b - a < SHORT_REST_MS;
    segs.push({ type, a, b, counts });
  }
  return segs;
}

// Counted work time inside [from, to].
export function workBetween(segs: Seg[], from: number, to: number): number {
  let w = 0;
  for (const s of segs) {
    if (!s.counts) continue;
    const a = Math.max(s.a, from);
    const b = Math.min(s.b, to);
    if (b > a) w += b - a;
  }
  return w;
}

export interface WindowStatus extends WorkWindow {
  workMs: number; // most work counted in any period of this length that's still running
  msLeft: number; // more work, starting now, before this limit is broken (negative = over)
}

// Where periods start. The NHVR counts periods forward from the end of a rest break
// (15+ continuous minutes; a shorter break isn't rest). Periods of 24 hours or more count
// from the end of a 7-hour-plus rest, or from any rest if there hasn't been one.
// The start of the log counts as a start too (we assume the driver was rested before it).
// If the driver is on a 15-minute-plus rest right now, "now" is a start: going back to
// work now would begin a fresh period.
export function periodStarts(segs: Seg[], periodMin: number): number[] {
  const firstWork = segs.find((s) => s.type === "work");
  const restEnds = segs.filter((s) => s.type !== "work" && !s.counts);
  let starts = restEnds.map((s) => s.b);
  if (periodMin >= 24 * 60) {
    const major = restEnds.filter((s) => s.b - s.a >= LONG_REST_MS).map((s) => s.b);
    if (major.length) starts = major;
  }
  if (firstWork && !starts.some((s) => s <= firstWork.a)) starts.unshift(firstWork.a);
  return starts;
}

// For each window, how much more work the driver can do, starting now, before a period
// that's already running goes over its limit. A period that will close before the driver
// reaches its limit doesn't hold them back.
export function windowStatus(events: Ev[], now: number, windows: WorkWindow[]): WindowStatus[] {
  const segs = toSegments(events, now);
  return windows.map((w) => {
    const P = w.periodMin * MIN;
    const max = w.maxWorkMin * MIN;
    let workMs = 0;
    let msLeft = max; // nothing running: a full allowance
    for (const s of periodStarts(segs, w.periodMin)) {
      if (s < now - P || s > now) continue; // period already closed
      const done = workBetween(segs, s, now);
      workMs = Math.max(workMs, done);
      const left = max - done;
      const closesIn = s + P - now;
      if (left < 0 || left < closesIn) msLeft = Math.min(msLeft, left);
    }
    return { ...w, workMs, msLeft };
  });
}

// The limit that will bite first.
export function tightest(ws: WindowStatus[]): WindowStatus | null {
  if (!ws.length) return null;
  return ws.reduce((m, w) => (w.msLeft < m.msLeft ? w : m));
}

// Latest time the next 7-hour rest has to start: 24 h after the last 7 h+ rest ended,
// minus the 7 h itself. Returns null if the log has no 7-hour rest yet, or if the driver
// is on a 7-hour-plus rest right now.
export function longRestDeadline(events: Ev[], now: number): number | null {
  const segs = toSegments(events, now);
  let lastEnd: number | null = null;
  for (const s of segs) {
    if (s.type !== "work" && s.b - s.a >= LONG_REST_MS) lastEnd = s.b;
  }
  if (lastEnd === null || lastEnd >= now) return null;
  return lastEnd + DAY_MS - LONG_REST_MS;
}
