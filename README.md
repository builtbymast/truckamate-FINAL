# 🚛 TruckaMate — Every Aussie Truckie's Co-Pilot

**Your mate on every run. We've got your back.**

A mobile-first SaaS web app built for Australian heavy vehicle drivers — fatigue hours,
rest stops, diesel prices, live road weather, mass & dimension limits and daily pre-trip checks.
Dark night-safe UI, big glove-friendly buttons, and a hard safety gate: pull over before you use it.

## Features

| Module | What it does |
|---|---|
| ⏱️ **Hours** | Live work/rest tracker with countdowns, built on the official NHVR Standard Hours & BFM solo tables (nhvr.gov.au) |
| 🛏️ **Rest Stops** | 45+ trusted roadhouses & rest stops on the Hume, Pacific, Newell, Bruce, Eyre (Nullarbor) and Stuart highways, with facility filters |
| ⛽ **Fuel** | Capital city diesel averages (ACCC weekly monitoring) + fuel tax credit reminders |
| 🌦️ **Weather** | Live conditions at 18 checkpoints along the major freight corridors (Open-Meteo API) with wind-gust warnings |
| ⚖️ **Loads** | GML/HML axle & combination mass limits, legal dimensions, HV speed limit |
| ✅ **Checks** | 12-point daily pre-trip checklist, resets each day, saved on-device |
| 📍 **Near me** | GPS-sorted rest stops with straight-line distances + one-tap navigation (when parked) |
| 👤 **Driver accounts** | Handle + PIN accounts (no email needed), cloud backup of your hours, checklist & settings — swap phones without losing a thing |
| 🟢 **Live WA fuel** | Real-time diesel prices from WA FuelWatch (600+ sites, no API key) — NSW FuelCheck & QLD hooks ready for free API keys |
| 📲 **PWA** | Installable on any phone home screen, offline caching for app shell + last fuel/weather data |
| 📢 **Heads-Up alerts** | Truckie-to-truckie warnings — checking stations active, crashes, floods, hazards. Auto-expire after 12h, "still there" confirmations |
| 🚦 **Weighbridges** | All 9 NSW Heavy Vehicle Safety Stations (must-enter, Safe-T-Cam monitored) + 24/7 self-serve public weighbridges (GoWeigh/Netweigh/VicRoads) |

## Languages
English (AU) 🇦🇺 · ਪੰਜਾਬੀ (Punjabi) · हिन्दी (Hindi) · 中文 (Chinese) · العربية (Arabic, full RTL)

## Safety first
- Parked-vehicle gate on launch — never use while driving
- Permanent dark theme, high contrast, min 52px touch targets
- Clear disclaimer: this is a driver aid, **not** a legal work diary — keep your NHVR diary/EWD

## Stack
- **Frontend:** Vite 6 · React 18 · TypeScript · Tailwind CSS 4 · vite-plugin-pwa (Workbox)
- **Backend:** Node + Express — driver accounts (scrypt-hashed PINs, bearer tokens), cloud sync, live fuel proxy with 30-min cache. JSON file store for v1; swap for Postgres/SQLite when scaling.

## Run it
```bash
npm install
node server/index.mjs   # API on :3001
npm run dev             # app on :3000 (proxies /api → :3001)
npm run build           # production build to dist/
```

## Live fuel feeds
| State | Status |
|---|---|
| WA | ✅ Live now — FuelWatch RSS, no key needed |
| NSW | Free API key from api.nsw.gov.au (FuelCheck) → set `FUELCHECK_API_KEY` |
| QLD | Free token from fuelpricesqld.com.au → set `QLD_FUEL_TOKEN` |
| Other states | ACCC weekly averages baseline |

## Deploy to Vercel (your existing `truckamate` project)
The repo is Vercel-ready: `vercel.json` + serverless functions in `api/` mirror the local Express API.

**Option A — GitHub (recommended):**
1. Push this folder to a GitHub repo
2. In your Vercel project (start-2407s-projects/truckamate) → Settings → Git, connect that repo
3. Vercel auto-detects Vite, builds `dist/`, and serves `api/*` as serverless functions

**Option B — CLI:**
```bash
npx vercel --prod   # run inside this folder, log in when prompted
```

**Persistence on Vercel:** accounts/sync/alerts work out of the box using in-memory storage
(resets on cold starts — fine for testing). For production, create a free
[Upstash Redis](https://upstash.com) database and add two env vars in Vercel:
`UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` — everything then persists, zero code changes.

## Data sources
- NHVR work & rest hours (Standard / BFM solo tables)
- NHVR mass & dimension limits (GML/HML)
- ACCC weekly petrol & diesel monitoring report (23 Sep 2026)
- Open-Meteo live weather API

> ⚠️ TruckaMate is a driver aid. Regulations change — always confirm against nhvr.gov.au and your state road authority.
