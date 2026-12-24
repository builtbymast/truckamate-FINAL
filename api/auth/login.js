import { getDb, putDb, verifyPassword, newToken } from "../_lib/store.js";
import { loginLockedFor, recordLoginFail, clearLoginFails } from "../_lib/alerts.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  const { handle, password } = req.body || {};
  const h = String(handle || "").trim().toLowerCase();

  const db = await getDb();
  const user = db.users[h];
  const mins = user ? loginLockedFor(db, h) : 0;
  if (mins) {
    return res.status(429).json({ error: `Too many wrong PINs. Try again in ${mins} min.` });
  }
  if (!user || !verifyPassword(String(password || ""), user.pw)) {
    if (user) {
      recordLoginFail(db, h);
      await putDb(db);
    }
    return res.status(401).json({ error: "Wrong handle or PIN" });
  }
  clearLoginFails(db, h);
  const token = newToken();
  db.tokens[token] = h;
  await putDb(db);
  res.json({ token, handle: h, name: user.name });
}
