import { randomBytes } from "node:crypto";
import { getDb, putDb, authed } from "../_lib/store.js";
import { publicAlert } from "../_lib/alerts.js";

const ALERT_TTL = 12 * 3600 * 1000;
const TYPES = new Set(["checking", "crash", "roadworks", "weather", "hazard", "info"]);

export default async function handler(req, res) {
  const db = await getDb();
  db.alerts = (db.alerts || []).filter((a) => Date.now() - a.t < ALERT_TTL);

  if (req.method === "GET") {
    // Never send handles: a handle is the driver's login name.
    return res.json(db.alerts.slice().reverse().map(publicAlert));
  }

  if (req.method === "POST") {
    const handle = authed(req, db);
    if (!handle) return res.status(401).json({ error: "Not logged in" });
    const { type, message, location, lat, lon } = req.body || {};
    if (!TYPES.has(type)) return res.status(400).json({ error: "Pick an alert type" });
    const msg = String(message || "").trim().slice(0, 200);
    const loc = String(location || "").trim().slice(0, 80);
    if (!msg || !loc) return res.status(400).json({ error: "Need a location and a message" });
    const nlat = Number(lat), nlon = Number(lon);
    const hasGps = isFinite(nlat) && isFinite(nlon) && nlat >= -45 && nlat <= -9 && nlon >= 110 && nlon <= 155;
    const alert = {
      id: randomBytes(8).toString("hex"),
      type, message: msg, location: loc,
      ...(hasGps ? { lat: nlat, lon: nlon } : {}),
      handle, name: db.users[handle].name,
      t: Date.now(), confirms: 0, by: [],
    };
    db.alerts.push(alert);
    await putDb(db);
    return res.json(publicAlert(alert));
  }

  res.status(405).json({ error: "GET or POST only" });
}
