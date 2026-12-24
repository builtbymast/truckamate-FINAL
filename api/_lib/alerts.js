// Shared rules for Heads-Up alerts and logins on the old handle+PIN API.
// Used by the Vercel functions in /api and the local dev server in /server.
// These routes get retired when the Supabase path (Step 2) ships; until then
// they follow the same privacy rules as the Supabase schema:
//   - the public feed never shows a driver's handle (it's their login name)
//   - one confirm per driver, and you can't confirm your own alert
//   - repeated wrong PINs lock that handle for a while

const LOCK_AFTER = 10; // wrong PINs in a row before a lock
const LOCK_MS = 15 * 60 * 1000; // 15 minutes

// What anyone (logged in or not) gets to see about an alert.
export function publicAlert(a) {
  const out = {
    id: a.id,
    type: a.type,
    message: a.message,
    location: a.location,
    name: a.name,
    t: a.t,
    confirms: a.confirms || 0,
  };
  if (typeof a.lat === "number" && typeof a.lon === "number") {
    out.lat = a.lat;
    out.lon = a.lon;
  }
  return out;
}

// Returns { status, error } on refusal, or { status: 200 } after counting it.
export function confirmAlert(a, handle) {
  if (a.handle && a.handle === handle) {
    return { status: 403, error: "You can't confirm your own alert" };
  }
  const by = Array.isArray(a.by) ? a.by : [];
  if (by.includes(handle)) {
    return { status: 409, error: "You've already confirmed this one" };
  }
  a.by = [...by, handle];
  a.confirms = (a.confirms || 0) + 1;
  return { status: 200 };
}

// Minutes left on a lock for this handle, or 0 if it can try again.
export function loginLockedFor(db, handle, now = Date.now()) {
  const f = db.loginFails && db.loginFails[handle];
  if (!f || !f.until || f.until <= now) return 0;
  return Math.ceil((f.until - now) / 60000);
}

export function recordLoginFail(db, handle, now = Date.now()) {
  db.loginFails ||= {};
  const f = db.loginFails[handle] || { n: 0, until: 0 };
  if (f.until && f.until <= now) {
    f.n = 0;
    f.until = 0;
  }
  f.n += 1;
  if (f.n >= LOCK_AFTER) f.until = now + LOCK_MS;
  db.loginFails[handle] = f;
}

export function clearLoginFails(db, handle) {
  if (db.loginFails) delete db.loginFails[handle];
}

export const LOGIN_LOCK = { after: LOCK_AFTER, ms: LOCK_MS };
