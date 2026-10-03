// Cloud sync client — pushes/pulls localStorage state to the TruckaMate API

export interface Session { token: string; handle: string; name: string }

const SES_KEY = "tm_session";
const SYNC_KEYS = ["tm_fatigue_events", "tm_ruleset", "tm_checklist", "tm_lang"];

export function getSession(): Session | null {
  try { return JSON.parse(localStorage.getItem(SES_KEY) || "null"); } catch { return null; }
}
export function setSession(s: Session | null) {
  if (s) localStorage.setItem(SES_KEY, JSON.stringify(s));
  else localStorage.removeItem(SES_KEY);
}

async function api(path: string, opts: RequestInit = {}, token?: string) {
  const res = await fetch(path, {
    ...opts,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(opts.headers || {}),
    },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || `Error ${res.status}`);
  return body;
}

export async function register(handle: string, password: string, name: string): Promise<Session> {
  const s = await api("/api/auth/register", { method: "POST", body: JSON.stringify({ handle, password, name }) });
  setSession(s);
  return s;
}

export async function login(handle: string, password: string): Promise<Session> {
  const s = await api("/api/auth/login", { method: "POST", body: JSON.stringify({ handle, password }) });
  setSession(s);
  return s;
}

export function logout() { setSession(null); }

function collectLocal(): Record<string, string | null> {
  const out: Record<string, string | null> = {};
  for (const k of SYNC_KEYS) out[k] = localStorage.getItem(k);
  return out;
}

export async function pushToCloud(): Promise<number> {
  const s = getSession();
  if (!s) throw new Error("Not logged in");
  const r = await api("/api/sync", { method: "PUT", body: JSON.stringify({ data: collectLocal() }) }, s.token);
  return r.updated;
}

export async function pullFromCloud(): Promise<number> {
  const s = getSession();
  if (!s) throw new Error("Not logged in");
  const r = await api("/api/sync", {}, s.token);
  if (r.data) {
    for (const k of SYNC_KEYS) {
      if (r.data[k] != null) localStorage.setItem(k, r.data[k]);
    }
  }
  return r.updated || 0;
}
