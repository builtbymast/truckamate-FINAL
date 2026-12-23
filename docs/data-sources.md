# Data sources

Every dataset, feed and map service TruckaMate uses, with its licence. See guardrail A in `CLAUDE.md`: we only ingest **CC BY, CC0 or explicit commercial-use** data. If the licence is unclear, we skip the source and flag it.

**Status key:** ✅ licence checked and OK · ⚠️ needs action before a paid launch · ❌ don't ingest

Last reviewed: 23 December 2026.

---

## 1. Live services the app calls today

| Service | What we use | Licence / terms | Status | Attribution shown |
|---|---|---|---|---|
| [CARTO basemaps](https://carto.com/basemaps/) (Dark Matter raster tiles) | Map background on the Map tab | [CARTO Basemaps Terms](https://www.carto.com/legal/basemap-terms/). Since late 2026 every request needs a free API key. Free tier: 1M tile requests/month for commercial use, 5M for non-commercial. Above that, a paid plan. | ⚠️ Our tile URL has no key yet, so tiles may show an "API key required" watermark. | © OpenStreetMap © CARTO (in the map corner) |
| [OpenStreetMap](https://www.openstreetmap.org/copyright) data (inside the CARTO tiles) | Roads, places, labels | ODbL 1.0 | ✅ | © OpenStreetMap contributors (in the map corner) |
| [Open-Meteo](https://open-meteo.com/en/terms) forecast API | Weather tab: current conditions at the corridor checkpoints | Data is CC BY 4.0. **The free API is for non-commercial use only** (under 10,000 calls a day). Commercial use needs a paid API subscription. | ⚠️ Fine while the app is free. A paid plan is needed before Stripe (Step 9) goes live, or once there are ads. | None yet. Add "Weather data by Open-Meteo.com" (CC BY 4.0). |
| [FuelWatch WA](https://www.fuelwatch.wa.gov.au/) RSS (`/api/fuel/wa`) | Live WA diesel prices | The RSS feed's own header says "Copyright FuelWatch. All Rights Reserved." The [historic price dataset](https://data.gov.au/data/dataset/fuelwatch-historic-fuel-prices) is CC BY 3.0 AU, but that licence isn't stated for the live feed. | ⚠️ Unclear. Get written permission from FuelWatch (fuelwatch@demirs.wa.gov.au) or confirm the live feed is CC BY. | None yet |
| Google Maps directions links | "Navigate" buttons (opens Google Maps, no API call) | Linking out only. No Google data is stored or shown. | ✅ | n/a |

## 2. Reference data bundled in `src/data.ts`

| Data | Source (per code comments) | Licence | Status |
|---|---|---|---|
| Work and rest hours tables (Standard Hours, BFM solo) | National heavy vehicle regulator website, fatigue tables | Regulatory facts, restated in our own words and checked against the source. No text or images copied. | ✅ Keep the "not a legal work diary" disclaimer. |
| Mass and dimension limits | Same regulator, general mass and dimension limits | Regulatory facts | ✅ |
| Rest stops and roadhouses (45+ hand-picked sites) | Not recorded | Unknown | ⚠️ Replace with the licensed state datasets in Supabase (`stops_geo`, roadmap Step 4), or record a source for each row. |
| Weighbridges and checking stations | Code says "verified against published Transport for NSW sites". Public weighbridges come from operator websites (GoWeigh, Netweigh, VicRoads). | Factual locations, but no licence recorded | ⚠️ Record a source for each row. Roadmap Step 5 will find licensed sources. |
| Capital-city diesel averages (as of 23 Sep 2026) | [ACCC weekly fuel price monitoring report](https://www.accc.gov.au/consumers/petrol-and-fuel) | ACCC reports are usually CC BY (3.0/4.0 AU), except logos and third-party material. Some underlying price data is licensed to the ACCC from commercial providers. | ⚠️ Likely OK to quote headline averages with attribution. Check the licence page of the exact report quoted. |
| Weather checkpoint coordinates, town coordinates | Our own | n/a | ✅ |

## 3. Rest areas in Supabase (`stops`, shown through the `stops_geo` view)

Loaded into the database in September 2026. The app doesn't read these yet (roadmap Step 4). Each row carries `source`, `licence` and `source_pulled_at`.

| State | Source | Licence | Records | Pulled |
|---|---|---|---|---|
| NSW | [TfNSW Open Data Hub: NSW Rest Areas](https://opendata.transport.nsw.gov.au/dataset/nsw-rest-areas) | CC BY | 865 | 2026-09-08 |
| QLD | TMR roadside amenities (ArcGIS layer 17) | CC BY 3.0 AU | 385 | 2026-09-08 |
| WA | [Main Roads WA: Heavy Vehicle Rest Areas](https://portal-mainroads.opendata.arcgis.com/datasets/mainroads::heavy-vehicle-rest-area) | CC BY 4.0 (the data.gov.au mirror says CC BY 3.0 AU; both allow commercial use with attribution) | 1,673 | 2026-09-08 |
| SA | DIT SA state-maintained rest areas | CC BY 4.0 | 391 | 2026-09-08 |
| ACT | Roads ACT truck laybys | CC BY 4.0 | 4 | 2026-09-08 |
| VIC | not loaded yet (see §4) | — | 0 | — |
| TAS | not loaded yet (see §4) | — | 0 | — |
| NT | not loaded yet (see §4) | — | 0 | — |

The in-app footer must credit every state source shown, e.g. "Rest area data © State of NSW (Transport for NSW), CC BY 4.0", one line per state.

## 4. Candidates for VIC, TAS and NT (researched, not ingested)

| State | Dataset | Publisher | Licence | Verdict |
|---|---|---|---|---|
| VIC | [Rest Area](https://discover.data.vic.gov.au/dataset/rest-area) (CSV, GeoJSON, Esri REST) | Department of Transport and Planning | CC BY 4.0 | ✅ OK to ingest. Last updated Aug 2021, so check that sites are still open. |
| VIC | [Truck Rest Areas](https://discover.data.vic.gov.au/dataset/truck-rest-areas) (sites that fit 36.5 m A-doubles) | Department of Transport and Planning | The [ArcGIS Hub resource](https://discover.data.vic.gov.au/dataset/truck-rest-areas/resource/a7abdf3e-729d-46cd-b2aa-5a7f1d062474) says CC BY 4.0; the dataset metadata page still says "coming soon" (checked 22 Dec 2026) | ⚠️ Check the licence on the dataset page before using |
| TAS | [Roadside Stops (State Owned)](https://catalogue.data.infrastructure.gov.au/dataset/rest-areas-state-maintained-tas) on theLIST: rest areas, heavy vehicle parking, lookouts | Department of State Growth | The National Freight Data Hub lists CC BY 3.0 AU, but data.gov.au says "Not Specified", and the State Growth ArcGIS service (`data.stategrowth.tas.gov.au/ags/rest/services/PUBLIC/ROADSIDESTOPS/MapServer`) has blank copyright text (checked 23 Dec 2026) | ⚠️ Confirm on theLIST metadata before ingesting. Data is from 2017. |
| NT | [Road rest stops in NT](https://nt.gov.au/driving/safety/road-rest-stops-in-nt) (an HTML table on a web page: 43 stops on the Stuart, Barkly and Victoria highways, given as distances between towns, no coordinates) | NT Government | Licence not specified. The NFDH copy also says "Licence not specified". Nothing on [data.nt.gov.au](https://data.nt.gov.au/dataset?q=rest+area) (checked 23 Dec 2026) | ❌ Don't scrape. Ask the department for a CC BY extract, or use the National Freight Data Hub API if it covers NT under an open licence. |
| All | [National Freight Data Hub rest areas](https://datahub.freightaustralia.gov.au/explore/interactives/Rest%20area%20location%20and%20facilities) (all states, harmonised) | Department of Infrastructure | Each state keeps its own licence | ⚠️ Possibly the easiest single source. Check the API terms and licence for each state. |

## 5. Weighbridge candidates (roadmap Step 5, researched, not ingested)

The `weighbridges` table has 0 rows. These are public, trade-licensed weighbridges drivers can pay to use to check their own mass, not enforcement sites.

| Dataset | Publisher | Licence | Verdict |
|---|---|---|---|
| [Public Weighbridge Locations](https://data.gov.au/data/dataset/public-weighbridge-locations) (.xlsx, national, updated Oct 2025) | National Measurement Institute | CC BY 2.5 AU | ✅ OK to ingest. May hold addresses rather than coordinates, so it may need geocoding with a licensed geocoder. Attribution: "Weighbridge data © Commonwealth of Australia (National Measurement Institute), CC BY 2.5 AU". |
| [Public Weighbridge List](https://data.gov.au/data/dataset/public-weighbridge-list) (2019, csv-geo-au) | National Measurement Institute | CC BY 2.5 AU | ⚠️ Stale, but has coordinates. Could fill in coordinates where licence numbers match the 2025 list. |
| [Sunshine Coast council weighbridges](https://data.sunshinecoast.qld.gov.au/datasets/weighbridge/about) (7 sites) | Sunshine Coast Council | CC BY 3.0 | ✅ OK, local only. |
| [NFDH weighbridge / weigh-in-motion sites](https://catalogue.data.infrastructure.gov.au/dataset/find-a-public-weighbridge-weigh-in-motion-site-locations) | Department of Infrastructure | Licence not specified | ❌ Don't use. Use the data.gov.au copy instead. |

## 6. Never ingest

- Speed or red-light camera locations (guardrail D, needs legal review).
- Any dataset with no stated licence, or with "personal use only" or "non-commercial" terms.
- Scraped web pages or apps (for example, other fuel or rest-stop apps).
