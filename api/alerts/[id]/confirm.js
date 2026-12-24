import { getDb, putDb, authed } from "../../_lib/store.js";
import { confirmAlert, publicAlert } from "../../_lib/alerts.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  const db = await getDb();
  const handle = authed(req, db);
  if (!handle) return res.status(401).json({ error: "Not logged in" });

  const a = (db.alerts || []).find((x) => x.id === req.query.id);
  if (!a) return res.status(404).json({ error: "Alert gone" });
  const r = confirmAlert(a, handle);
  if (r.status !== 200) return res.status(r.status).json({ error: r.error });
  await putDb(db);
  res.json(publicAlert(a));
}
