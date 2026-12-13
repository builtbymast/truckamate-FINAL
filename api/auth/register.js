import { getDb, putDb, hashPassword, newToken } from "../_lib/store.js";
import { clientIp, rateLimited, tooMany } from "../_lib/ratelimit.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  const wait = await rateLimited("register", clientIp(req));
  if (wait) return tooMany(res, wait, "Too many tries — wait a minute and go again.");
  const { handle, password, name } = req.body || {};
  const h = String(handle || "").trim().toLowerCase();
  if (!/^[a-z0-9_.-]{3,24}$/.test(h)) return res.status(400).json({ error: "Handle: 3-24 letters/numbers/._-" });
  if (!password || String(password).length < 4) return res.status(400).json({ error: "PIN/password needs 4+ characters" });

  const db = await getDb();
  if (db.users[h]) return res.status(409).json({ error: "That handle's taken, mate" });
  db.users[h] = { handle: h, name: String(name || h).slice(0, 40), pw: await hashPassword(String(password)), created: Date.now() };
  const token = newToken();
  db.tokens[token] = h;
  await putDb(db);
  res.json({ token, handle: h, name: db.users[h].name });
}
