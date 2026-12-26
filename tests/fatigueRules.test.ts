// Run with: npm test  (needs Node 22.18+ or 23.6+, which run TypeScript directly)
import { test } from "node:test";
import assert from "node:assert/strict";
import { WORK_WINDOWS, windowStatus, tightest, longRestDeadline, type Ev } from "../src/lib/fatigueRules.ts";

const MIN = 60_000;
const H = 60 * MIN;
const T0 = Date.UTC(2026, 11, 23, 20, 0); // 6 am Brisbane

// Build a log from [type, minutes] blocks starting at T0. Returns events and the end time.
function log(blocks: [Ev["type"], number][]): { events: Ev[]; end: number } {
  let t = T0;
  const events: Ev[] = [];
  for (const [type, mins] of blocks) {
    events.push({ t, type });
    t += mins * MIN;
  }
  return { events, end: t };
}

const near = (actual: number, expected: number, msg?: string) =>
  assert.ok(Math.abs(actual - expected) <= 2000, `${msg ?? ""} expected ~${expected / MIN} min, got ${actual / MIN} min`);

test("empty log: every limit has its full allowance", () => {
  const ws = windowStatus([], T0, WORK_WINDOWS.standard);
  for (const w of ws) {
    assert.equal(w.workMs, 0);
    near(w.msLeft, w.maxWorkMin * MIN);
  }
});

test("standard: 5h15 straight hits the 5.5-hour limit", () => {
  const { events, end } = log([["work", 315]]);
  const ws = windowStatus(events, end, WORK_WINDOWS.standard);
  near(ws[0].msLeft, 0, "5.5h window");
  assert.equal(tightest(ws)?.periodMin, 330);
});

test("standard: 15-min break resets the 5.5h limit but the 8-hour limit still bites", () => {
  // 5h work, 15 min rest, 2h30 work = 7h30 work inside 7h45. The old tracker said "all good".
  const { events, end } = log([["work", 300], ["rest", 15], ["work", 150]]);
  const ws = windowStatus(events, end, WORK_WINDOWS.standard);
  const t = tightest(ws)!;
  assert.equal(t.periodMin, 480);
  near(t.msLeft, 0, "8h window");
  assert.ok(ws[0].msLeft > 0, "5.5h window is still fine");
});

test("standard: matches the NHVR daily planner (start 12:00 -> next break before 8:00)", () => {
  // NHVR planner: start at 12:00, a 15-min break before 5:30, another 15-min break before 8:00.
  // So after 5h15 work + 15 min rest, the driver has 2h15 before the next break.
  const { events, end } = log([["work", 315], ["rest", 15]]);
  const ws = windowStatus(events, end, WORK_WINDOWS.standard);
  near(ws[0].msLeft, 315 * MIN, "5.5h window starts fresh after the break");
  const t = tightest(ws)!;
  assert.equal(t.periodMin, 480);
  near(t.msLeft, 135 * MIN);
});

test("standard: a 10-minute break doesn't count as rest", () => {
  const { events, end } = log([["work", 300], ["rest", 10], ["work", 5]]);
  const ws = windowStatus(events, end, WORK_WINDOWS.standard);
  near(ws[0].workMs, 315 * MIN, "short rest counted as work");
  near(ws[0].msLeft, 0);
});

test("standard: an ongoing rest under 15 minutes counts as work if you start now", () => {
  const { events } = log([["work", 300], ["rest", 1]]);
  const now = T0 + 310 * MIN; // 10 minutes into the rest
  const ws = windowStatus(events, now, WORK_WINDOWS.standard);
  near(ws[0].workMs, 310 * MIN);
  near(ws[0].msLeft, 5 * MIN);
});

test("standard: an ongoing rest of 15+ minutes is real rest", () => {
  const { events } = log([["work", 300], ["rest", 1]]);
  const now = T0 + 320 * MIN;
  const ws = windowStatus(events, now, WORK_WINDOWS.standard);
  near(ws[0].workMs, 300 * MIN);
});

test("standard: a period that's about to close doesn't hold the driver back", () => {
  // 1h work, 30 min rest, 4h work. The period that began at the start of the shift closes now
  // with 5h in it (fine). The period that began after the 30-min rest has 4h in it, so the
  // driver has 1h15 left, not the 15 minutes a naive "5h15 minus 5h" would say.
  const { events, end } = log([["work", 60], ["rest", 30], ["work", 240]]);
  const ws = windowStatus(events, end, WORK_WINDOWS.standard);
  near(ws[0].workMs, 300 * MIN);
  near(ws[0].msLeft, 75 * MIN);
});

test("standard: 12 hours in 24 is the daily cap", () => {
  const blocks: [Ev["type"], number][] = [];
  for (let i = 0; i < 4; i++) blocks.push(["work", 180], ["rest", 30]);
  const { events, end } = log(blocks.slice(0, -1)); // 12h work, 1h30 rest, ends on work
  const ws = windowStatus(events, end, WORK_WINDOWS.standard);
  const day = ws.find((w) => w.periodMin === 1440)!;
  near(day.workMs, 720 * MIN);
  near(day.msLeft, 0);
});

test("BFM: 6 hours before the first break", () => {
  const { events, end } = log([["work", 330]]);
  const ws = windowStatus(events, end, WORK_WINDOWS.bfm);
  near(ws[0].msLeft, 30 * MIN);
  assert.equal(tightest(ws)?.periodMin, 375);
});

test("over the limit shows a negative msLeft", () => {
  const { events, end } = log([["work", 330]]);
  const ws = windowStatus(events, end, WORK_WINDOWS.standard);
  near(ws[0].msLeft, -15 * MIN);
});

test("7-hour rest deadline: 17 hours after the last long rest ended", () => {
  const { events, end } = log([["off", 480], ["work", 60]]);
  const restEnd = T0 + 480 * MIN;
  assert.equal(longRestDeadline(events, end), restEnd + 17 * H);
});

test("7-hour rest deadline: unknown without a long rest in the log", () => {
  const { events, end } = log([["work", 60], ["rest", 60], ["work", 60]]);
  assert.equal(longRestDeadline(events, end), null);
});

test("7-hour rest deadline: none while on a long rest right now", () => {
  const { events } = log([["work", 60], ["off", 1]]);
  assert.equal(longRestDeadline(events, T0 + 60 * MIN + 8 * H), null);
});
