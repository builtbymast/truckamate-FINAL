import { getDb, putDb, verifyPassword, needsRehash, hashPassword, newToken } from "../_lib/store.js";
import { clientIp, rateLimited, lockedFor, recordFail, clearFails, tooMany } from "../_lib/ratelimit.js";

const lockMsg = (sec) => `Too many wrong PINs. Locked for ${Math.ceil(sec / 60)} min, mate — try again after that.`;

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  const { handle, password } = req.body || {};
  const h = String(handle || "").trim().toLowerCase();
  const ip = clientIp(req);

  const wait = await rateLimited("login", ip);
  if (wait) return tooMany(res, wait, "Too many tries — wait a minute and go again.");

  // Checked before the PIN so a locked handle/IP never gets a guess verified.
  const locked = await lockedFor(h, ip);
  if (locked) return tooMany(res, locked, lockMsg(locked));

  const db = await getDb();
  const user = db.users[h];
  if (!user || !(await verifyPassword(String(password || ""), user.pw))) {
    const lock = await recordFail(h, ip); // counted even for unknown handles, so lockout doesn't reveal which exist
    if (lock) return tooMany(res, lock, lockMsg(lock));
    return res.status(401).json({ error: "Wrong handle or PIN" });
  }
  await clearFails(h);
  // Upgrade legacy/weaker hashes now that we have the plain PIN; saved by the putDb below.
  if (needsRehash(user.pw)) user.pw = await hashPassword(String(password));
  const token = newToken();
  db.tokens[token] = h;
  await putDb(db);
  res.json({ token, handle: h, name: user.name });
}
