// ─── NHVR Work & Rest tables (solo drivers) ─────────────────────────────────
// Source: nhvr.gov.au — Work and rest hours (Standard Hours & BFM, solo drivers)

export interface FatigueRow {
  period: string;
  maxWork: string;
  minRest: string;
}

export const STANDARD_SOLO: FatigueRow[] = [
  { period: "5½ hours", maxWork: "5¼ hours work", minRest: "15 continuous minutes rest" },
  { period: "8 hours", maxWork: "7½ hours work", minRest: "30 min rest in blocks of 15 continuous min" },
  { period: "11 hours", maxWork: "10 hours work", minRest: "60 min rest in blocks of 15 continuous min" },
  { period: "24 hours", maxWork: "12 hours work", minRest: "7 continuous hours stationary rest*" },
  { period: "7 days", maxWork: "72 hours work", minRest: "24 continuous hours stationary rest" },
  { period: "14 days", maxWork: "144 hours work", minRest: "2 × night rest breaks** + 2 × night rest breaks on consecutive days" },
];

export const BFM_SOLO: FatigueRow[] = [
  { period: "6¼ hours", maxWork: "6 hours work", minRest: "15 continuous minutes rest" },
  { period: "9 hours", maxWork: "8½ hours work", minRest: "30 min rest in blocks of 15 continuous min" },
  { period: "12 hours", maxWork: "11 hours work", minRest: "60 min rest in blocks of 15 continuous min" },
  { period: "24 hours", maxWork: "14 hours work", minRest: "7 continuous hours stationary rest*" },
  { period: "7 days", maxWork: "36 hours long/night work", minRest: "No limit set" },
  { period: "14 days", maxWork: "144 hours work", minRest: "24 hrs stationary rest after ≤84 hrs work + another 24 hrs + 2 × night rests + 2 consecutive night rests" },
];

export const FATIGUE_NOTES = [
  "*Stationary rest = time out of the truck, or in an approved sleeper berth while stationary.",
  "**Night rest break = 7 continuous hours stationary rest between 10pm–8am (your base time zone), or a 24-hour continuous stationary rest break.",
  "BFM requires NHVAS Fatigue Management accreditation. Long/night work = work beyond 12 hrs in 24, or any work between midnight and 6am.",
];

// Simplified live-tracker parameters
export const RULESETS = {
  // stillOnDutyAfterMin: unbroken ON DUTY time before the "forgot to change status?" reminder shows
  standard: { label: "Standard Hours (solo)", firstBreakAfterMin: 315, firstBreakWindowMin: 330, maxWorkIn24Min: 720, stillOnDutyAfterMin: 720 },
  bfm: { label: "BFM (solo)", firstBreakAfterMin: 360, firstBreakWindowMin: 375, maxWorkIn24Min: 840, stillOnDutyAfterMin: 840 },
} as const;

// ─── Mass & dimension limits ────────────────────────────────────────────────
// Source: NHVR general mass & dimension limits

export const AXLE_LIMITS = [
  { config: "Single steer axle", gml: "6.0 t", hml: "6.0 t" },
  { config: "Single drive axle (dual tyres)", gml: "9.0 t", hml: "9.0 t" },
  { config: "Tandem drive / trailer axle group", gml: "16.5 t", hml: "17.0 t" },
  { config: "Tri-axle trailer group", gml: "20.0 t", hml: "22.5 t" },
  { config: "Quad axle group", gml: "22.5 t", hml: "27.0 t (road-friendly susp.)" },
];

export const COMBO_LIMITS = [
  { combo: "6-axle semi-trailer", length: "19.0 m", gml: "42.5 t", hml: "45.5 t" },
  { combo: "9-axle B-double", length: "26.0 m", gml: "62.5 t", hml: "68.0 t" },
  { combo: "Type 1 road train (double)", length: "36.5 m", gml: "79.0 t", hml: "85.0 t" },
  { combo: "Type 2 road train (triple)", length: "53.5 m", gml: "115.5 t", hml: "124.0 t" },
];

export const DIMENSIONS = [
  { item: "Maximum height", value: "4.3 m", note: "4.6 m for livestock carriers & vehicle carriers on approved routes" },
  { item: "Maximum width", value: "2.5 m", note: "Excluding mirrors, lights and reflectors" },
  { item: "Semi-trailer combination length", value: "19.0 m", note: "General access" },
  { item: "B-double length", value: "26.0 m", note: "Approved B-double routes only" },
  { item: "Road train length", value: "36.5 / 53.5 m", note: "Type 1 / Type 2 — approved routes only" },
  { item: "Heavy vehicle speed limit", value: "100 km/h", note: "Vehicles > 12 t GVM (state signage prevails)" },
];

export const HML_NOTE =
  "HML needs road-friendly suspension, NHVAS Mass Management accreditation (or state permit) and HML-approved routes. CML sits between GML and HML and also needs accreditation. Always check the NHVR route planner for network access.";

// ─── Rest stops & roadhouses on the big runs ────────────────────────────────

export interface RestStop {
  name: string;
  town: string;
  state: string;
  highway: string;
  km: string;
  facilities: string[]; // fuel24, showers, food, parking, mechanics
}

export const REST_STOPS: RestStop[] = [
  // Hume Hwy — Sydney ↔ Melbourne
  { name: "Pheasants Nest Service Centre", town: "Pheasants Nest", state: "NSW", highway: "Hume Hwy (M31)", km: "~80 km SW of Sydney", facilities: ["fuel24", "food", "parking"] },
  { name: "Marulan Heavy Vehicle Checking Stn precinct", town: "Marulan", state: "NSW", highway: "Hume Hwy (M31)", km: "~175 km SW of Sydney", facilities: ["parking"] },
  { name: "Yass Service Centre", town: "Yass", state: "NSW", highway: "Hume Hwy (M31)", km: "~280 km SW of Sydney", facilities: ["fuel24", "showers", "food", "parking"] },
  { name: "Tarcutta Changeover / Rest Area", town: "Tarcutta", state: "NSW", highway: "Hume Hwy (M31)", km: "Halfway Sydney–Melbourne", facilities: ["fuel24", "food", "parking", "showers"] },
  { name: "Holbrook Truck Stop", town: "Holbrook", state: "NSW", highway: "Hume Hwy (M31)", km: "~60 km N of Albury", facilities: ["fuel24", "food", "parking"] },
  { name: "Glenrowan Service Centre", town: "Glenrowan", state: "VIC", highway: "Hume Fwy (M31)", km: "~230 km NE of Melbourne", facilities: ["fuel24", "food", "parking"] },
  { name: "Euroa Service Centre", town: "Euroa", state: "VIC", highway: "Hume Fwy (M31)", km: "~150 km NE of Melbourne", facilities: ["fuel24", "food", "parking", "showers"] },

  // Pacific Hwy / M1 — Sydney ↔ Brisbane
  { name: "Twelve Mile Creek Services", town: "Twelve Mile Creek", state: "NSW", highway: "Pacific Hwy (M1)", km: "N of Newcastle", facilities: ["fuel24", "food", "parking"] },
  { name: "Coolongolook Service Centre", town: "Coolongolook", state: "NSW", highway: "Pacific Hwy (M1)", km: "~40 km N of Bulahdelah", facilities: ["fuel24", "food", "parking"] },
  { name: "Sancrox / Port Macquarie Service Centre", town: "Sancrox", state: "NSW", highway: "Pacific Hwy (M1)", km: "Port Macquarie turnoff", facilities: ["fuel24", "showers", "food", "parking"] },
  { name: "Clybucca Rest Area (major HV bay)", town: "Clybucca", state: "NSW", highway: "Pacific Hwy (M1)", km: "N of Kempsey", facilities: ["parking"] },
  { name: "Halfway Creek (BP northbound)", town: "Halfway Creek", state: "NSW", highway: "Pacific Hwy (M1)", km: "Between Coffs & Grafton", facilities: ["fuel24", "food", "parking"] },
  { name: "Chinderah Truck Stop", town: "Chinderah", state: "NSW", highway: "Pacific Hwy (M1)", km: "Just S of Tweed Heads", facilities: ["fuel24", "showers", "food", "parking"] },

  // Newell Hwy — Melbourne ↔ Brisbane inland
  { name: "Tocumwal Truck Stop", town: "Tocumwal", state: "NSW", highway: "Newell Hwy (A39)", km: "Murray River crossing", facilities: ["fuel24", "food", "parking"] },
  { name: "West Wyalong Roadhouse", town: "West Wyalong", state: "NSW", highway: "Newell Hwy (A39)", km: "Mid-west NSW junction", facilities: ["fuel24", "showers", "food", "parking"] },
  { name: "Parkes HV Rest Area & roadhouses", town: "Parkes", state: "NSW", highway: "Newell Hwy (A39)", km: "Central NSW", facilities: ["fuel24", "food", "parking"] },
  { name: "Dubbo Truck Stops (multiple)", town: "Dubbo", state: "NSW", highway: "Newell Hwy (A39)", km: "Major regional hub", facilities: ["fuel24", "showers", "food", "parking", "mechanics"] },
  { name: "Coonabarabran Roadhouse", town: "Coonabarabran", state: "NSW", highway: "Newell Hwy (A39)", km: "Warrumbungles", facilities: ["fuel24", "food", "parking"] },
  { name: "Narrabri Truck Stop", town: "Narrabri", state: "NSW", highway: "Newell Hwy (A39)", km: "NW NSW", facilities: ["fuel24", "showers", "food", "parking"] },
  { name: "Moree Truck Stops", town: "Moree", state: "NSW", highway: "Newell Hwy (A39)", km: "~120 km S of Goondiwindi", facilities: ["fuel24", "showers", "food", "parking"] },
  { name: "Goondiwindi Truck Stops", town: "Goondiwindi", state: "QLD", highway: "Newell/Cunningham junction", km: "NSW–QLD border", facilities: ["fuel24", "showers", "food", "parking", "mechanics"] },

  // Bruce Hwy — Brisbane ↔ Cairns
  { name: "Kybong (Matilda) Service Centre", town: "Kybong", state: "QLD", highway: "Bruce Hwy (A1)", km: "S of Gympie", facilities: ["fuel24", "showers", "food", "parking"] },
  { name: "Childers Roadhouses", town: "Childers", state: "QLD", highway: "Bruce Hwy (A1)", km: "Isis district", facilities: ["fuel24", "food", "parking"] },
  { name: "Benaraby Roadhouse", town: "Benaraby", state: "QLD", highway: "Bruce Hwy (A1)", km: "S of Gladstone", facilities: ["fuel24", "food", "parking"] },
  { name: "Clairview / BP Waverley Creek", town: "Clairview", state: "QLD", highway: "Bruce Hwy (A1)", km: "Between Rocky & Mackay", facilities: ["fuel24", "food", "parking"] },
  { name: "Frances Creek Roadhouse", town: "Ingham region", state: "QLD", highway: "Bruce Hwy (A1)", km: "N of Townsville", facilities: ["fuel24", "food", "parking"] },

  // Eyre Hwy — the Nullarbor
  { name: "Ceduna Roadhouses", town: "Ceduna", state: "SA", highway: "Eyre Hwy (A1)", km: "Gateway to the Nullarbor", facilities: ["fuel24", "showers", "food", "parking", "mechanics"] },
  { name: "Nundroo Roadhouse", town: "Nundroo", state: "SA", highway: "Eyre Hwy (A1)", km: "151 km W of Ceduna", facilities: ["fuel24", "food", "parking", "showers"] },
  { name: "Nullarbor Roadhouse", town: "Nullarbor", state: "SA", highway: "Eyre Hwy (A1)", km: "Head of the Bight", facilities: ["fuel24", "showers", "food", "parking"] },
  { name: "Border Village Roadhouse", town: "Border Village", state: "SA/WA", highway: "Eyre Hwy (A1)", km: "SA–WA border", facilities: ["fuel24", "showers", "food", "parking"] },
  { name: "Eucla Roadhouse", town: "Eucla", state: "WA", highway: "Eyre Hwy (A1)", km: "12 km W of border", facilities: ["fuel24", "showers", "food", "parking"] },
  { name: "Madura Pass Oasis Roadhouse", town: "Madura", state: "WA", highway: "Eyre Hwy (A1)", km: "Madura Pass", facilities: ["fuel24", "food", "parking", "showers"] },
  { name: "Cocklebiddy Roadhouse", town: "Cocklebiddy", state: "WA", highway: "Eyre Hwy (A1)", km: "Between Madura & Caiguna", facilities: ["fuel24", "food", "parking", "showers"] },
  { name: "Caiguna Roadhouse (90 Mile Straight)", town: "Caiguna", state: "WA", highway: "Eyre Hwy (A1)", km: "East end, 90 Mile Straight", facilities: ["fuel24", "food", "parking", "showers"] },
  { name: "Balladonia Roadhouse", town: "Balladonia", state: "WA", highway: "Eyre Hwy (A1)", km: "West end, 90 Mile Straight", facilities: ["fuel24", "food", "parking", "showers"] },
  { name: "Norseman Roadhouses", town: "Norseman", state: "WA", highway: "Eyre/Coolgardie junction", km: "Western gateway", facilities: ["fuel24", "showers", "food", "parking", "mechanics"] },

  // Stuart Hwy — Adelaide ↔ Darwin
  { name: "Port Augusta Truck Stops", town: "Port Augusta", state: "SA", highway: "Stuart Hwy (A87)", km: "Crossroads of Australia", facilities: ["fuel24", "showers", "food", "parking", "mechanics"] },
  { name: "Spud's Roadhouse", town: "Pimba", state: "SA", highway: "Stuart Hwy (A87)", km: "Woomera turnoff", facilities: ["fuel24", "food", "parking", "showers"] },
  { name: "Glendambo Roadhouse", town: "Glendambo", state: "SA", highway: "Stuart Hwy (A87)", km: "253 km S of Coober Pedy", facilities: ["fuel24", "food", "parking", "showers"] },
  { name: "Coober Pedy Roadhouses", town: "Coober Pedy", state: "SA", highway: "Stuart Hwy (A87)", km: "Opal capital", facilities: ["fuel24", "showers", "food", "parking", "mechanics"] },
  { name: "Marla Travellers Rest", town: "Marla", state: "SA", highway: "Stuart Hwy (A87)", km: "~180 km S of NT border", facilities: ["fuel24", "showers", "food", "parking"] },
  { name: "Kulgera Roadhouse", town: "Kulgera", state: "NT", highway: "Stuart Hwy (A87)", km: "First pub in the NT", facilities: ["fuel24", "food", "parking", "showers"] },
  { name: "Ti Tree Roadhouse", town: "Ti Tree", state: "NT", highway: "Stuart Hwy (A87)", km: "~190 km N of Alice", facilities: ["fuel24", "food", "parking"] },
  { name: "Threeways Roadhouse", town: "Tennant Creek", state: "NT", highway: "Stuart/Barkly junction", km: "Barkly turnoff", facilities: ["fuel24", "showers", "food", "parking"] },
  { name: "Dunmarra Wayside Inn", town: "Dunmarra", state: "NT", highway: "Stuart Hwy (A87)", km: "S of Daly Waters", facilities: ["fuel24", "food", "parking", "showers"] },
  { name: "Hi-Way Inn Roadhouse", town: "Daly Waters", state: "NT", highway: "Stuart/Carpentaria junction", km: "Daly Waters junction", facilities: ["fuel24", "food", "parking", "showers"] },
];

// Approximate town coordinates for "near me" sorting (good to within a few km)
export const TOWN_COORDS: Record<string, { lat: number; lon: number }> = {
  "Pheasants Nest": { lat: -34.26, lon: 150.63 },
  "Marulan": { lat: -34.71, lon: 150.01 },
  "Yass": { lat: -34.84, lon: 148.91 },
  "Tarcutta": { lat: -35.28, lon: 147.74 },
  "Holbrook": { lat: -35.72, lon: 147.32 },
  "Glenrowan": { lat: -36.46, lon: 146.22 },
  "Euroa": { lat: -36.75, lon: 145.57 },
  "Twelve Mile Creek": { lat: -32.65, lon: 151.95 },
  "Coolongolook": { lat: -32.22, lon: 152.32 },
  "Sancrox": { lat: -31.44, lon: 152.79 },
  "Clybucca": { lat: -30.94, lon: 152.95 },
  "Halfway Creek": { lat: -29.94, lon: 153.15 },
  "Chinderah": { lat: -28.24, lon: 153.55 },
  "Tocumwal": { lat: -35.81, lon: 145.57 },
  "West Wyalong": { lat: -33.92, lon: 147.2 },
  "Parkes": { lat: -33.14, lon: 148.18 },
  "Dubbo": { lat: -32.25, lon: 148.6 },
  "Coonabarabran": { lat: -31.27, lon: 149.28 },
  "Narrabri": { lat: -30.33, lon: 149.78 },
  "Moree": { lat: -29.46, lon: 149.84 },
  "Goondiwindi": { lat: -28.55, lon: 150.31 },
  "Kybong": { lat: -26.32, lon: 152.71 },
  "Childers": { lat: -25.24, lon: 152.28 },
  "Benaraby": { lat: -24.0, lon: 151.34 },
  "Clairview": { lat: -22.11, lon: 149.53 },
  "Ingham region": { lat: -18.65, lon: 146.16 },
  "Ceduna": { lat: -32.13, lon: 133.67 },
  "Nundroo": { lat: -31.78, lon: 132.22 },
  "Nullarbor": { lat: -31.44, lon: 130.9 },
  "Border Village": { lat: -31.64, lon: 129.01 },
  "Eucla": { lat: -31.68, lon: 128.88 },
  "Madura": { lat: -31.9, lon: 127.02 },
  "Cocklebiddy": { lat: -32.04, lon: 126.1 },
  "Caiguna": { lat: -32.27, lon: 125.48 },
  "Balladonia": { lat: -32.35, lon: 123.62 },
  "Norseman": { lat: -32.2, lon: 121.78 },
  "Port Augusta": { lat: -32.49, lon: 137.76 },
  "Pimba": { lat: -31.25, lon: 136.81 },
  "Glendambo": { lat: -30.97, lon: 135.75 },
  "Coober Pedy": { lat: -29.01, lon: 134.75 },
  "Marla": { lat: -27.3, lon: 133.62 },
  "Kulgera": { lat: -25.84, lon: 133.3 },
  "Ti Tree": { lat: -22.13, lon: 133.42 },
  "Tennant Creek": { lat: -19.44, lon: 134.21 },
  "Dunmarra": { lat: -16.68, lon: 133.42 },
  "Daly Waters": { lat: -16.31, lon: 133.38 },
};

// ─── Weighbridges & checking stations ───────────────────────────────────────
// NSW HVSS list verified against published Transport for NSW sites (9 stations)

export interface Weighbridge {
  name: string;
  road: string;
  state: string;
  type: "hvss" | "public";
  note: string;
  lat: number;
  lon: number;
}

export const WEIGHBRIDGES: Weighbridge[] = [
  // NSW Heavy Vehicle Safety Stations — must enter when signs are on (GVM > 8t)
  { name: "Marulan HVSS (N & S)", road: "Hume Hwy (M31)", state: "NSW", type: "hvss", note: "Both directions — Safe-T-Cam monitored", lat: -34.72, lon: 150.05 },
  { name: "Mount White HVSS (N & S)", road: "M1 Pacific Motorway", state: "NSW", type: "hvss", note: "Both directions — Safe-T-Cam monitored", lat: -33.47, lon: 151.2 },
  { name: "Mount Boyce HVSS", road: "Great Western Hwy", state: "NSW", type: "hvss", note: "Blue Mountains — westbound descent checks", lat: -33.62, lon: 150.27 },
  { name: "Bell HVSS", road: "Bells Line of Road", state: "NSW", type: "hvss", note: "Mountain crossing", lat: -33.51, lon: 150.27 },
  { name: "Kankool HVSS", road: "New England Hwy", state: "NSW", type: "hvss", note: "Near Willow Tree — before the Liverpool Range", lat: -31.66, lon: 150.72 },
  { name: "Twelve Mile Creek HVSS", road: "Pacific Hwy (M1)", state: "NSW", type: "hvss", note: "North of Newcastle", lat: -32.66, lon: 151.94 },
  { name: "Pine Creek HVSS", road: "Pacific Hwy (M1)", state: "NSW", type: "hvss", note: "South of Coffs Harbour", lat: -30.38, lon: 153.06 },
  { name: "Halfway Creek HVSS", road: "Pacific Hwy (M1)", state: "NSW", type: "hvss", note: "Between Coffs Harbour & Grafton", lat: -29.94, lon: 153.15 },
  { name: "Chinderah HVSS", road: "Pacific Hwy (M1)", state: "NSW", type: "hvss", note: "Just south of the QLD border", lat: -28.24, lon: 153.55 },
  // 24/7 self-serve public weighbridges — check your own axle weights
  { name: "BP Caboolture (GoWeigh)", road: "Bruce Hwy", state: "QLD", type: "public", note: "24/7 self-serve, up to B-double, 30 m deck", lat: -27.07, lon: 152.95 },
  { name: "Port of Brisbane (GoWeigh)", road: "32 Export St, Lytton", state: "QLD", type: "public", note: "24/7 self-serve, up to B-double, 28 m deck", lat: -27.42, lon: 153.15 },
  { name: "Caboolture Public Weighbridge", road: "35 Piper St, Caboolture", state: "QLD", type: "public", note: "Automated touch-screen, 70 t capacity", lat: -27.08, lon: 152.94 },
  { name: "BP Officer (Netweigh)", road: "Princes Fwy (M1)", state: "VIC", type: "public", note: "24/7 self-serve public weighbridge", lat: -38.06, lon: 145.42 },
  { name: "Broadford (VicRoads site)", road: "Hume Fwy corridor", state: "VIC", type: "public", note: "24-hr public self-weigh", lat: -37.24, lon: 145.04 },
];

export const WEIGH_NOTE =
  "NSW HVSS: all heavy vehicles over 8 t GVM must enter when the signs say so — Safe-T-Cam photographs every plate that skips one. Other states run mobile interception sites and Safe-T-Cam; obey all variable signage. Public weighbridges let you verify your own axle groups before you hit a checking station.";

// ─── Heads-Up alert types ───────────────────────────────────────────────────

export const ALERT_TYPES = [
  { id: "checking", icon: "🚨", label: "Checking station active" },
  { id: "crash", icon: "💥", label: "Crash / breakdown" },
  { id: "roadworks", icon: "🚧", label: "Roadworks / delays" },
  { id: "weather", icon: "🌊", label: "Flooding / weather" },
  { id: "hazard", icon: "🦘", label: "Hazard on road" },
  { id: "info", icon: "📢", label: "General heads-up" },
];

export function haversineKm(aLat: number, aLon: number, bLat: number, bLon: number): number {
  const R = 6371;
  const dLat = ((bLat - aLat) * Math.PI) / 180;
  const dLon = ((bLon - aLon) * Math.PI) / 180;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((aLat * Math.PI) / 180) * Math.cos((bLat * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s));
}

export const HIGHWAYS = [
  "All highways",
  "Hume Hwy (M31)",
  "Pacific Hwy (M1)",
  "Newell Hwy (A39)",
  "Bruce Hwy (A1)",
  "Eyre Hwy (A1)",
  "Stuart Hwy (A87)",
];

// ─── Diesel prices (ACCC weekly report, 23 September 2026) ──────────────────

export const FUEL_ASOF = "23 September 2026";
export const FUEL_CITIES = [
  { city: "Sydney", state: "NSW", diesel: 285.2, lat: -33.87, lon: 151.21 },
  { city: "Melbourne", state: "VIC", diesel: 286.6, lat: -37.81, lon: 144.96 },
  { city: "Brisbane", state: "QLD", diesel: 289.4, lat: -27.47, lon: 153.03 },
  { city: "Adelaide", state: "SA", diesel: 290.0, lat: -34.93, lon: 138.6 },
  { city: "Perth", state: "WA", diesel: 281.2, lat: -31.95, lon: 115.86 },
  { city: "Canberra", state: "ACT", diesel: 294.5, lat: -35.28, lon: 149.13 },
  { city: "Hobart", state: "TAS", diesel: 290.5, lat: -42.88, lon: 147.33 },
  { city: "Darwin", state: "NT", diesel: 292.9, lat: -12.46, lon: 130.84 },
];
export const FUEL_5CITY_AVG = 286.8;
export const FUEL_REGIONAL_AVG = 288.9;

// ─── Weather checkpoints along the corridors ────────────────────────────────

export const WEATHER_POINTS = [
  { name: "Sydney", lat: -33.87, lon: 151.21, corridor: "Hume / Pacific" },
  { name: "Goulburn", lat: -34.75, lon: 149.72, corridor: "Hume Hwy" },
  { name: "Albury–Wodonga", lat: -36.08, lon: 146.92, corridor: "Hume Hwy" },
  { name: "Melbourne", lat: -37.81, lon: 144.96, corridor: "Hume / Western" },
  { name: "Coffs Harbour", lat: -30.3, lon: 153.12, corridor: "Pacific Hwy" },
  { name: "Brisbane", lat: -27.47, lon: 153.03, corridor: "Pacific / Bruce" },
  { name: "Dubbo", lat: -32.25, lon: 148.6, corridor: "Newell Hwy" },
  { name: "Goondiwindi", lat: -28.55, lon: 150.31, corridor: "Newell Hwy" },
  { name: "Rockhampton", lat: -23.38, lon: 150.51, corridor: "Bruce Hwy" },
  { name: "Townsville", lat: -19.26, lon: 146.82, corridor: "Bruce Hwy" },
  { name: "Adelaide", lat: -34.93, lon: 138.6, corridor: "Stuart / Eyre" },
  { name: "Port Augusta", lat: -32.49, lon: 137.76, corridor: "Stuart / Eyre" },
  { name: "Ceduna", lat: -32.13, lon: 133.67, corridor: "Eyre Hwy" },
  { name: "Kalgoorlie", lat: -30.75, lon: 121.47, corridor: "Great Eastern" },
  { name: "Perth", lat: -31.95, lon: 115.86, corridor: "Great Eastern" },
  { name: "Alice Springs", lat: -23.7, lon: 133.88, corridor: "Stuart Hwy" },
  { name: "Katherine", lat: -14.47, lon: 132.26, corridor: "Stuart Hwy" },
  { name: "Darwin", lat: -12.46, lon: 130.84, corridor: "Stuart Hwy" },
];

export const WMO_CODES: Record<number, { desc: string; icon: string }> = {
  0: { desc: "Clear", icon: "☀️" },
  1: { desc: "Mostly clear", icon: "🌤️" },
  2: { desc: "Partly cloudy", icon: "⛅" },
  3: { desc: "Overcast", icon: "☁️" },
  45: { desc: "Fog", icon: "🌫️" },
  48: { desc: "Rime fog", icon: "🌫️" },
  51: { desc: "Light drizzle", icon: "🌦️" },
  53: { desc: "Drizzle", icon: "🌦️" },
  55: { desc: "Heavy drizzle", icon: "🌧️" },
  61: { desc: "Light rain", icon: "🌦️" },
  63: { desc: "Rain", icon: "🌧️" },
  65: { desc: "Heavy rain", icon: "🌧️" },
  66: { desc: "Freezing rain", icon: "🌧️" },
  67: { desc: "Heavy freezing rain", icon: "🌧️" },
  71: { desc: "Light snow", icon: "🌨️" },
  73: { desc: "Snow", icon: "🌨️" },
  75: { desc: "Heavy snow", icon: "❄️" },
  77: { desc: "Snow grains", icon: "❄️" },
  80: { desc: "Showers", icon: "🌦️" },
  81: { desc: "Heavy showers", icon: "🌧️" },
  82: { desc: "Violent showers", icon: "⛈️" },
  85: { desc: "Snow showers", icon: "🌨️" },
  86: { desc: "Heavy snow showers", icon: "❄️" },
  95: { desc: "Thunderstorm", icon: "⛈️" },
  96: { desc: "Storm + hail", icon: "⛈️" },
  99: { desc: "Severe storm + hail", icon: "⛈️" },
};

// ─── Daily pre-trip checklist ───────────────────────────────────────────────

export const CHECKLIST = [
  { id: "tyres", label: "Tyres, wheels & rims — pressure, tread, wheel nuts, no cuts or bulges" },
  { id: "lights", label: "Lights & reflectors — headlights, indicators, brake lights, clearance lights clean & working" },
  { id: "brakes", label: "Brakes — air build-up time, no leaks, park brake holds, slack adjusters" },
  { id: "coupling", label: "Couplings & turntable — kingpin locked, safety catch on, pins in place" },
  { id: "load", label: "Load restraint — lashings rated & tensioned, curtains buckled, gates secured" },
  { id: "fluids", label: "Fluids & leaks — oil, coolant, fuel, AdBlue, no drips under the truck" },
  { id: "mirrors", label: "Mirrors, windscreen & wipers — clean, adjusted, no cracks in your vision line" },
  { id: "horn", label: "Horn, seatbelt & gauges — all working, warning lights out after start-up" },
  { id: "safety", label: "Safety gear — fire extinguisher, first aid kit, hi-vis, wheel chocks on board" },
  { id: "diary", label: "Work diary / EWD — up to date, ruled off, plenty of blank pages" },
  { id: "permits", label: "Paperwork — licence, permits, load docs, dangerous goods docs if required" },
  { id: "trailer", label: "Trailer plug & air lines — connected, no chafing, suzies secured" },
];
