import { test } from "node:test";
import assert from "node:assert/strict";
import {
  attributions,
  bboxAround,
  buildStopsUrl,
  distanceKm,
  fetchStopsNear,
  keyAmenities,
  nearest,
  parseStops,
} from "../src/lib/stops/officialStops.ts";

const row = (over: Record<string, unknown> = {}) => ({
  id: "a1",
  name: "Tarcutta Truck Stop",
  type: "rest_area",
  state: "NSW",
  amenities: ["toilets", "heavy-vehicle-rest-area"],
  source: "TfNSW Open Data Hub",
  licence: "CC-BY 4.0",
  lat: -35.277,
  lng: 147.737,
  ...over,
});

test("bboxAround: 111 km is about 1 degree of latitude", () => {
  const b = bboxAround(-27.47, 153.02, 111.32);
  assert.ok(Math.abs(b.maxLat - b.minLat - 2) < 1e-9);
  // Longitude degrees are shorter away from the equator, so the box is wider in degrees.
  assert.ok(b.maxLng - b.minLng > 2);
});

test("buildStopsUrl: only numbers in the filter, trailing slash trimmed", () => {
  const url = buildStopsUrl("https://x.supabase.co/", { minLat: -28, maxLat: -27, minLng: 152, maxLng: 154 }, 50);
  assert.equal(
    url,
    "https://x.supabase.co/rest/v1/stops_geo?select=id,name,type,state,amenities,source,licence,lat,lng" +
      "&lat=gte.-28.00000&lat=lte.-27.00000&lng=gte.152.00000&lng=lte.154.00000&limit=50",
  );
});

test("buildStopsUrl: limit is clamped to 1..1000", () => {
  const box = { minLat: -1, maxLat: 0, minLng: 0, maxLng: 1 };
  assert.match(buildStopsUrl("https://x", box, 0), /limit=1$/);
  assert.match(buildStopsUrl("https://x", box, 99999), /limit=1000$/);
});

test("parseStops: keeps good rows, drops bad ones", () => {
  const out = parseStops([
    row(),
    row({ id: 5 }), // id not a string
    row({ id: "b", name: "   " }), // blank name
    row({ id: "c", lat: null }), // no position
    row({ id: "d", lat: 51.5, lng: -0.1 }), // London, not Australia
    row({ id: "e", type: "mystery", amenities: ["toilets", 7], source: "", licence: null }),
    null,
    "junk",
  ]);
  assert.deepEqual(out.map((s) => s.id), ["a1", "e"]);
  assert.equal(out[1].type, "rest_area");
  assert.deepEqual(out[1].amenities, ["toilets"]);
  assert.equal(out[1].source, null);
  assert.equal(out[1].licence, null);
});

test("parseStops: accepts numbers sent as strings", () => {
  const [s] = parseStops([row({ lat: "-35.277", lng: "147.737" })]);
  assert.equal(s.lat, -35.277);
});

test("parseStops: not an array gives an empty list", () => {
  assert.deepEqual(parseStops({ message: "error" }), []);
  assert.deepEqual(parseStops(undefined), []);
});

test("distanceKm: Brisbane to Sydney is about 730 km straight-line", () => {
  const d = distanceKm(-27.4698, 153.0251, -33.8688, 151.2093);
  assert.ok(d > 720 && d < 740, `got ${d}`);
});

test("nearest: sorts by distance, drops far ones, caps the count", () => {
  const stops = parseStops([
    row({ id: "far", lat: -30, lng: 147.737 }),
    row({ id: "mid", lat: -35.5, lng: 147.737 }),
    row({ id: "near", lat: -35.28, lng: 147.737 }),
  ]);
  const out = nearest(stops, -35.277, 147.737, 150, 5);
  assert.deepEqual(out.map((s) => s.id), ["near", "mid"]);
  assert.equal(nearest(stops, -35.277, 147.737, 150, 1).length, 1);
});

test("keyAmenities: maps state tags to the six key amenities, in a fixed order", () => {
  assert.deepEqual(keyAmenities(["Toilets", "shower", "hv-bays-6+", "bbq"]), ["amenTruckParking", "amenToilets", "amenShower"]);
  assert.deepEqual(keyAmenities([]), []);
});

test("attributions: one line per source + licence, sorted, no blanks", () => {
  const stops = parseStops([
    row(),
    row({ id: "2" }),
    row({ id: "3", source: "Main Roads WA", licence: "CC-BY 4.0", lat: -31.9, lng: 115.9 }),
    row({ id: "4", source: null, licence: null }),
    row({ id: "5", source: "DIT SA", licence: null, lat: -34.9, lng: 138.6 }),
  ]);
  assert.deepEqual(attributions(stops), [
    "DIT SA — licence not recorded",
    "Main Roads WA — CC-BY 4.0",
    "TfNSW Open Data Hub — CC-BY 4.0",
  ]);
});

test("fetchStopsNear: sends the public key and parses the reply", async () => {
  let seenUrl = "";
  let seenHeaders: Record<string, string> = {};
  const fake = (async (url: string, init: RequestInit) => {
    seenUrl = url;
    seenHeaders = init.headers as Record<string, string>;
    return new Response(JSON.stringify([row()]), { status: 200 });
  }) as unknown as typeof fetch;
  const out = await fetchStopsNear({ url: "https://x.supabase.co", key: "pk_test" }, -35.277, 147.737, 50, fake);
  assert.equal(out.length, 1);
  assert.match(seenUrl, /^https:\/\/x\.supabase\.co\/rest\/v1\/stops_geo\?/);
  assert.equal(seenHeaders.apikey, "pk_test");
});

test("fetchStopsNear: throws on an HTTP error so the app can fall back", async () => {
  const fake = (async () => new Response("paused", { status: 503 })) as unknown as typeof fetch;
  await assert.rejects(fetchStopsNear({ url: "https://x", key: "k" }, -35, 147, 50, fake), /503/);
});
