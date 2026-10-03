// Live WA FuelWatch diesel prices (public RSS, no key needed)
let cache = (globalThis.__tmFuel ||= { at: 0, payload: null });

function parseRss(xml) {
  const items = [];
  for (const b of xml.split("<item>").slice(1)) {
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

export default async function handler(req, res) {
  const now = Date.now();
  if (cache.payload && now - cache.at < 30 * 60 * 1000) return res.json(cache.payload);
  try {
    const urls = [
      "https://www.fuelwatch.wa.gov.au/fuelwatch/fuelWatchRSS?Product=4",
      "https://www.fuelwatch.wa.gov.au/fuelwatch/fuelWatchRSS?Product=4&Region=25",
      "https://www.fuelwatch.wa.gov.au/fuelwatch/fuelWatchRSS?Product=4&Region=17",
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
        if (!seen.has(k)) { seen.add(k); all.push(it); }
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
    cache.at = now;
    cache.payload = payload;
    res.setHeader("Cache-Control", "s-maxage=1800, stale-while-revalidate=3600");
    res.json(payload);
  } catch {
    res.status(502).json({ error: "FuelWatch unavailable right now" });
  }
}
