// Shared store for Vercel serverless functions.
// Uses Upstash Redis (free tier) when UPSTASH_REDIS_REST_URL/TOKEN are set,
// otherwise falls back to in-memory (fine for previews; resets between cold starts).
import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

const EMPTY = { users: {}, tokens: {}, sync: {}, alerts: [] };
const R_URL = process.env.UPSTASH_REDIS_REST_URL;
const R_TOK = process.env.UPSTASH_REDIS_REST_TOKEN;

const mem = (globalThis.__tmDb ||= JSON.parse(JSON.stringify(EMPTY)));

export async function getDb() {
  if (!R_URL) return mem;
  const r = await fetch(`${R_URL}/get/tm:db`, {
    headers: { Authorization: `Bearer ${R_TOK}` },
  });
  const j = await r.json().catch(() => ({}));
  return j.result ? JSON.parse(j.result) : JSON.parse(JSON.stringify(EMPTY));
}

export async function putDb(db) {
  if (!R_URL) return; // in-memory already mutated
  await fetch(`${R_URL}/set/tm:db`, {
    method: "POST",
    headers: { Authorization: `Bearer ${R_TOK}` },
    body: JSON.stringify(db),
  });
}

export function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
}

export function verifyPassword(password, stored) {
  const [salt, hash] = String(stored).split(":");
  try {
    return timingSafeEqual(Buffer.from(hash, "hex"), scryptSync(password, salt, 64));
  } catch { return false; }
}

export function newToken() {
  return randomBytes(24).toString("hex");
}

export function authed(req, db) {
  const token = String(req.headers.authorization || "").replace("Bearer ", "");
  const handle = db.tokens[token];
  return handle && db.users[handle] ? handle : null;
}
