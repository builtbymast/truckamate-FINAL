import { getDb, putDb, verifyPassword, newToken } from "../_lib/store.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  const { handle, password } = req.body || {};
  const h = String(handle || "").trim().toLowerCase();

  const db = await getDb();
  const user = db.users[h];
  if (!user || !verifyPassword(String(password || ""), user.pw)) {
    return res.status(401).json({ error: "Wrong handle or PIN" });
  }
  const token = newToken();
  db.tokens[token] = h;
  await putDb(db);
  res.json({ token, handle: h, name: user.name });
}
