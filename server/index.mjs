// TruckaMate API — accounts, cloud sync, live fuel proxy
import express from "express";
import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  publicAlert, confirmAlert, loginLockedFor, recordLoginFail, clearLoginFails,
} from "../api/_lib/alerts.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const DB_PATH = join(__dirname, "db.json");

// ─── Tiny JSON store ────────────────────────────────────────────────────────
function loadDb() {
  if (!existsSync(DB_PATH)) return { users: {}, tokens: {}, sync: {} };
  try { return JSON.parse(readFileSync(DB_PATH, "utf8")); }
  catch { return { users: {}, tokens: {}, sync: {} }; }
}
function saveDb(db) {
  mkdirSync(dirname(DB_PATH), { recursive: true });
  writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
}
let db = loadDb();

// ─── Auth helpers ───────────────────────────────────────────────────────────
function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}
function verifyPassword(password, stored) {
  const [salt, hash] = stored.split(":");
  const test = scryptSync(password, salt, 64);
  return timingSafeEqual(Buffer.from(hash, "hex"), test);
}
function auth(req, res, next) {
  const token = (req.headers.authorization || "").replace("Bearer ", "");
  const handle = db.tokens[token];
  if (!handle || !db.users[handle]) return res.status(401).json({ error: "Not logged in" });
  req.handle = handle;
  next();
}

const app = express();
app.use(express.json({ limit: "1mb" }));

// ─── Auth routes ────────────────────────────────────────────────────────────
app.post("/api/auth/register", (req, res) => {
  const { handle, password, name } = req.body || {};
  const h = String(handle || "").trim().toLowerCase();
  if (!/^[a-z0-9_.-]{3,24}$/.test(h)) return res.status(400).json({ error: "Handle: 3-24 letters/numbers/._-" });
  if (!password || String(password).length < 4) return res.status(400).json({ error: "PIN/password needs 4+ characters" });
  if (db.users[h]) return res.status(409).json({ error: "That handle's taken, mate" });
  db.users[h] = { handle: h, name: String(name || h).slice(0, 40), pw: hashPassword(String(password)), created: Date.now() };
  const token = randomBytes(24).toString("hex");
  db.tokens[token] = h;
  saveDb(db);
  res.json({ token, handle: h, name: db.users[h].name });
});

app.post("/api/auth/login", (req, res) => {
  const { handle, password } = req.body || {};
  const h = String(handle || "").trim().toLowerCase();
  const user = db.users[h];
  const mins = user ? loginLockedFor(db, h) : 0;
  if (mins) return res.status(429).json({ error: `Too many wrong PINs. Try again in ${mins} min.` });
  if (!user || !verifyPassword(String(password || ""), user.pw)) {
    if (user) { recordLoginFail(db, h); saveDb(db); }
    return res.status(401).json({ error: "Wrong handle or PIN" });
  }
  clearLoginFails(db, h);
  const token = randomBytes(24).toString("hex");
  db.tokens[token] = h;
  saveDb(db);
  res.json({ token, handle: h, name: user.name });
});

app.get("/api/auth/me", auth, (req, res) => {
  const u = db.users[req.handle];
  res.json({ handle: u.handle, name: u.name });
});

// ─── Cloud sync ─────────────────────────────────────────────────────────────
app.get("/api/sync", auth, (req, res) => {
  res.json(db.sync[req.handle] || { updated: 0, data: null });
});
app.put("/api/sync", auth, (req, res) => {
  const { data } = req.body || {};
  db.sync[req.handle] = { updated: Date.now(), data };
  saveDb(db);
  res.json({ ok: true, updated: db.sync[req.handle].updated });
});

// ─── Heads-Up alerts (community, auto-expire after 12h) ─────────────────────
const ALERT_TTL = 12 * 3600 * 1000;
const ALERT_TYPES = new Set(["checking", "crash", "roadworks", "weather", "hazard", "info"]);

function liveAlerts() {
  db.alerts = (db.alerts || []).filter((a) => Date.now() - a.t < ALERT_TTL);
  return db.alerts;
}

app.get("/api/alerts", (req, res) => {
  res.json(liveAlerts().slice().reverse().map(publicAlert));
});

app.post("/api/alerts", auth, (req, res) => {
  const { type, message, location, lat, lon } = req.body || {};
  if (!ALERT_TYPES.has(type)) return res.status(400).json({ error: "Pick an alert type" });
  const msg = String(message || "").trim().slice(0, 200);
  const loc = String(location || "").trim().slice(0, 80);
  if (!msg || !loc) return res.status(400).json({ error: "Need a location and a message" });
  const nlat = Number(lat), nlon = Number(lon);
  const hasGps = isFinite(nlat) && isFinite(nlon) && nlat >= -45 && nlat <= -9 && nlon >= 110 && nlon <= 155;
  const alert = {
    id: randomBytes(8).toString("hex"),
    type, message: msg, location: loc,
    ...(hasGps ? { lat: nlat, lon: nlon } : {}),
    handle: req.handle,
    name: db.users[req.handle].name,
    t: Date.now(),
    confirms: 0,
    by: [],
  };
  liveAlerts().push(alert);
  saveDb(db);
  res.json(publicAlert(alert));
});

app.post("/api/alerts/:id/confirm", auth, (req, res) => {
  const a = liveAlerts().find((x) => x.id === req.params.id);
  if (!a) return res.status(404).json({ error: "Alert gone" });
  const r = confirmAlert(a, req.handle);
  if (r.status !== 200) return res.status(r.status).json({ error: r.error });
  saveDb(db);
  res.json(publicAlert(a));
});

// ─── Live WA FuelWatch (public RSS, no key needed) ──────────────────────────
let fuelCache = { at: 0, payload: null };

function parseRss(xml) {
  const items = [];
  const blocks = xml.split("<item>").slice(1);
  for (const b of blocks) {
    const tag = (name) => {
      const m = b.match(new RegExp(`<${name}>([^<]*)</${name}>`));
      return m ? m[1].trim() : "";
    };
    const price = parseFloat(tag("price"));
    if (!isFinite(price)) continue;
    items.push({
      price,
      brand: tag("trading-name") || tag("brand"),
      location: tag("location"),
      address: tag("address"),
      lat: parseFloat(tag("latitude")),
      lon: parseFloat(tag("longitude")),
      date: tag("date"),
    });
  }
  return items;
}

app.get("/api/fuel/wa", async (req, res) => {
  const now = Date.now();
  if (fuelCache.payload && now - fuelCache.at < 30 * 60 * 1000) {
    return res.json(fuelCache.payload);
  }
  try {
    // Product=4 is diesel. Metro + goldfields/gascoyne etc. come through the regional feeds.
    const urls = [
      "https://www.fuelwatch.wa.gov.au/fuelwatch/fuelWatchRSS?Product=4",
      "https://www.fuelwatch.wa.gov.au/fuelwatch/fuelWatchRSS?Product=4&Region=25", // Kalgoorlie-Boulder
      "https://www.fuelwatch.wa.gov.au/fuelwatch/fuelWatchRSS?Product=4&Region=17", // Esperance
    ];
    const results = await Promise.allSettled(
      urls.map((u) => fetch(u, { headers: { "User-Agent": "TruckaMate/1.0" } }).then((r) => r.text()))
    );
    const all = [];
    const seen = new Set();
    for (const r of results) {
      if (r.status !== "fulfilled") continue;
      for (const it of parseRss(r.value)) {
        const k = `${it.brand}|${it.address}|${it.location}`;
        if (seen.has(k)) continue;
        seen.add(k);
        all.push(it);
      }
    }
    if (!all.length) throw new Error("no items");
    all.sort((a, b) => a.price - b.price);
    const avg = all.reduce((s, i) => s + i.price, 0) / all.length;
    const payload = {
      source: "WA FuelWatch (live)",
      date: all[0].date,
      count: all.length,
      avg: Math.round(avg * 10) / 10,
      min: all[0].price,
      max: all[all.length - 1].price,
      cheapest: all.slice(0, 8),
    };
    fuelCache = { at: now, payload };
    res.json(payload);
  } catch (e) {
    res.status(502).json({ error: "FuelWatch unavailable right now" });
  }
});

// NSW FuelCheck / QLD feeds need registered API keys — wire them in via env when you have them.
app.get("/api/fuel/status", (req, res) => {
  res.json({
    wa: "live (FuelWatch RSS)",
    nsw: process.env.FUELCHECK_API_KEY ? "live" : "needs free API key — api.nsw.gov.au (FuelCheck)",
    qld: process.env.QLD_FUEL_TOKEN ? "live" : "needs free token — fuelpricesqld.com.au",
    baseline: "ACCC weekly averages (all capitals)",
  });
});

app.get("/api/health", (req, res) => res.json({ ok: true, name: "TruckaMate API" }));

const PORT = process.env.PORT || 3001;
app.listen(PORT, "0.0.0.0", () => console.log(`TruckaMate API listening on :${PORT}`));
