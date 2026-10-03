import { getDb, putDb, authed } from "./_lib/store.js";

export default async function handler(req, res) {
  const db = await getDb();
  const handle = authed(req, db);
  if (!handle) return res.status(401).json({ error: "Not logged in" });

  if (req.method === "GET") {
    return res.json(db.sync[handle] || { updated: 0, data: null });
  }
  if (req.method === "PUT") {
    const { data } = req.body || {};
    db.sync[handle] = { updated: Date.now(), data };
    await putDb(db);
    return res.json({ ok: true, updated: db.sync[handle].updated });
  }
  res.status(405).json({ error: "GET or PUT only" });
}
