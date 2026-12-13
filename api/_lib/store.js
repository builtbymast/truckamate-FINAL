// Shared store for Vercel serverless functions.
// Uses Upstash Redis (free tier) when UPSTASH_REDIS_REST_URL/TOKEN are set,
// otherwise falls back to in-memory (fine for previews; resets between cold starts).
import { randomBytes, scrypt, scryptSync, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scryptAsync = promisify(scrypt);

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

// OWASP scrypt minimum: N=2^17, r=8, p=1. Needs 128*N*r = 128 MiB, above Node's
// 32 MiB default maxmem, so maxmem is raised to 256 MiB for headroom.
// Stored as "scrypt$<log2N>$<r>$<p>$<salt>$<hash>" so params can be raised again later.
// Legacy hashes ("<salt>:<hash>", Node defaults N=2^14) still verify and are
// upgraded on the user's next successful login (see needsRehash).
const SCRYPT = { log2N: 17, r: 8, p: 1, keylen: 64 };
const MAXMEM = 256 * 1024 * 1024;

const derive = (password, salt, { log2N, r, p }) =>
  scryptAsync(password, salt, SCRYPT.keylen, { N: 2 ** log2N, r, p, maxmem: MAXMEM });

export async function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const hash = await derive(password, salt, SCRYPT);
  return `scrypt$${SCRYPT.log2N}$${SCRYPT.r}$${SCRYPT.p}$${salt}$${hash.toString("hex")}`;
}

export async function verifyPassword(password, stored) {
  try {
    const s = String(stored);
    if (s.startsWith("scrypt$")) {
      const [, log2N, r, p, salt, hash] = s.split("$");
      const params = { log2N: Number(log2N), r: Number(r), p: Number(p) };
      if (params.log2N > 20 || params.r > 16 || params.p > 4) return false; // refuse absurd params from a tampered record
      return timingSafeEqual(Buffer.from(hash, "hex"), await derive(password, salt, params));
    }
    const [salt, hash] = s.split(":"); // legacy format
    return timingSafeEqual(Buffer.from(hash, "hex"), scryptSync(password, salt, 64));
  } catch { return false; }
}

export function needsRehash(stored) {
  return String(stored) !== "" && !String(stored).startsWith(`scrypt$${SCRYPT.log2N}$${SCRYPT.r}$${SCRYPT.p}$`);
}

export function newToken() {
  return randomBytes(24).toString("hex");
}

export function authed(req, db) {
  const token = String(req.headers.authorization || "").replace("Bearer ", "");
  const handle = db.tokens[token];
  return handle && db.users[handle] ? handle : null;
}
