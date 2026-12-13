# TruckaMate v2 — Map-first restyle plan

Status (2026-10-05): **PLAN ONLY — waiting on decisions + "go". No restyle code changed yet.**

## Brief
Restyle to be map-first and simpler, keeping the real look and feel. Don't change APIs or data logic.

**Keep:** night truck hero photo, "G'day, legend" voice, dark theme, live data badges (FuelWatch LIVE,
weather updated time), truck silhouette drawings, coloured category chips, hours gauges, safety line.

## Open decisions
1. **Shop** — doesn't exist anywhere in the codebase. (a) leave out of More *(recommended)* · (b) "coming soon" placeholder
2. **'+' add stop** — no backend/API for stops. (a) "My stops": drop a named pin, saved on-device only *(recommended)* · (b) leave '+' out
3. **Marker clustering** — (a) `leaflet.markercluster` package (needs package-add approval) · (b) small custom clustering, no package

Known limit: live fuel is WA FuelWatch only, top 8 cheapest statewide. "Cheapest diesel near me" = those 8 sorted by
distance for WA drivers; elsewhere, nearest capital-city average. Truly nearby prices would need an API change.

## Steps (one per turn, diff shown, wait for "next")
| # | Step | Files | Changes |
|---|------|-------|---------|
| 1 | Navigation | App.tsx | Bottom tab bar (Map, Stops, Alerts, Hours, More), all screen sizes; Map = start screen; More holds Fuel, Weather, Loads, Checks (+Shop?), Account, Language, disclaimer, emergency line. Parked gate unchanged. |
| 2 | Home = Map | MapView.tsx, Dashboard.tsx | Slim hero strip + "G'day, legend" + safety line; chips kept; clock & quick-glance removed; floating "Hours: X left" card + still-on-duty banner; map fills screen. |
| 3 | Map tools | MapView.tsx (+pkg if 3a) | Clustering; floating '+', '⚠' (→ Alerts post form), locate-me. |
| 4 | Loads | Loads.tsx | Truck drawings become a picker → only that truck's limits; axle/dimension tables behind "See all limits"; weighbridges as one-line cards. |
| 5 | Hours | Fatigue.tsx | Keep gauges/buttons/banners; NHVR tables + notes behind "See the rules". |
| 6 | Fuel | Fuel.tsx | "Cheapest diesel near me" first (green highlight + LIVE badge); averages; capital-city chart lower; fuel tax info on tap. |
| 7 | Weather | Weather.tsx | "Your area" first (nearest checkpoint via GPS); updated-time badge kept; "Other corridors" collapsed. |
| 8 | One-line cards | RestStops.tsx, HeadsUp.tsx, Checklist.tsx | One line per card, details on tap. |
| 9 | Strings & tidy | i18n.ts, index.css | New EN strings (other languages fall back to EN); remove unused CSS. |

**Untouched:** api/, data.ts, fatigueStore.ts, sync.ts, hours logic.

**Testing:** node_modules not installed (CLAUDE.md forbids Claude running npm install). Run `npm install` once to
enable type-check + in-browser checks per step.
