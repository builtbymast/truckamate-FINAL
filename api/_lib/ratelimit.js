// Rate limiting + failed-login lockout for the auth endpoints.
// Uses atomic Upstash Redis counters (INCR + TTL) when configured, so concurrent
// requests can't slip past the limit; otherwise an in-memory fallback (previews only).

const R_URL = process.env.UPSTASH_REDIS_REST_URL;
const R_TOK = process.env.UPSTASH_REDIS_REST_TOKEN;

export const MAX_FAILS = 5;            // failed logins before lockout
export const LOCK_SEC = 15 * 60;       // lockout length (also the window failures are counted in)
export const RATE_LIMIT = 10;          // requests per IP per endpoint...
export const RATE_WINDOW_SEC = 60;     // ...per minute

const mem = (globalThis.__tmLimits ||= new Map()); // key -> { count, exp }

async function redis(cmds) {
  const r = await fetch(`${R_URL}/pipeline`, {
    method: "POST",
    headers: { Authorization: `Bearer ${R_TOK}` },
    body: JSON.stringify(cmds),
  });
  if (!r.ok) throw new Error(`Redis ${r.status}`);
  return (await r.json()).map((x) => x.result);
}

function memGet(key) {
  const e = mem.get(key);
  if (e && e.exp <= Date.now()) { mem.delete(key); return null; }
  return e || null;
}

// Increment a counter whose window starts at the first hit. Returns { count, ttl }.
async function bump(key, windowSec) {
  if (R_URL) {
    const [, count, ttl] = await redis([
      ["SET", key, "0", "EX", windowSec, "NX"],
      ["INCR", key],
      ["TTL", key],
    ]);
    return { count: Number(count), ttl: Math.max(1, Number(ttl)) };
  }
  const e = memGet(key) || { count: 0, exp: Date.now() + windowSec * 1000 };
  e.count++;
  mem.set(key, e);
  return { count: e.count, ttl: Math.ceil((e.exp - Date.now()) / 1000) };
}

async function peek(key) {
  if (R_URL) {
    const [count, ttl] = await redis([["GET", key], ["TTL", key]]);
    return { count: Number(count) || 0, ttl: Math.max(1, Number(ttl)) };
  }
  const e = memGet(key);
  return e ? { count: e.count, ttl: Math.ceil((e.exp - Date.now()) / 1000) } : { count: 0, ttl: 0 };
}

async function expire(key, sec) {
  if (R_URL) return redis([["EXPIRE", key, sec]]);
  const e = memGet(key);
  if (e) e.exp = Date.now() + sec * 1000;
}

async function clear(key) {
  if (R_URL) return redis([["DEL", key]]);
  mem.delete(key);
}

// Vercel sets x-real-ip / x-forwarded-for itself (clients can't spoof them there).
export function clientIp(req) {
  return String(req.headers["x-real-ip"] || String(req.headers["x-forwarded-for"] || "").split(",")[0] || req.socket?.remoteAddress || "unknown").trim();
}

const failKeys = (handle, ip) => [`tm:fail:h:${handle}`, `tm:fail:ip:${ip}`];

// General per-IP rate limit. Returns seconds to wait, or 0 if allowed.
export async function rateLimited(route, ip) {
  const { count, ttl } = await bump(`tm:rl:${route}:${ip}`, RATE_WINDOW_SEC);
  return count > RATE_LIMIT ? ttl : 0;
}

// Seconds left on a lockout for this handle or IP, or 0 if not locked.
export async function lockedFor(handle, ip) {
  const states = await Promise.all(failKeys(handle, ip).map(peek));
  return Math.max(0, ...states.filter((s) => s.count >= MAX_FAILS).map((s) => s.ttl));
}

// Record a failed login against both the handle and the IP.
// Returns lockout seconds if this failure triggered (or hit) a lock, else 0.
export async function recordFail(handle, ip) {
  let lock = 0;
  for (const key of failKeys(handle, ip)) {
    const { count, ttl } = await bump(key, LOCK_SEC);
    if (count === MAX_FAILS) { await expire(key, LOCK_SEC); lock = LOCK_SEC; } // lock runs a full 15 min from the 5th failure
    else if (count > MAX_FAILS) lock = Math.max(lock, ttl);
  }
  return lock;
}

// Successful login clears the handle's counter. The IP counter is left to expire,
// so an attacker can't reset it by logging into their own account between guesses.
export async function clearFails(handle) {
  await clear(`tm:fail:h:${handle}`);
}

export function tooMany(res, sec, error) {
  res.setHeader("Retry-After", String(sec));
  return res.status(429).json({ error, retryAfter: sec });
}
