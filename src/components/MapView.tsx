import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Lang, t } from "../i18n";
import { SectionHead } from "../App";
import { REST_STOPS, TOWN_COORDS, WEIGHBRIDGES, ALERT_TYPES } from "../data";

interface AlertPin {
  id: string;
  type: string;
  message: string;
  location: string;
  name: string;
  t: number;
  confirms: number;
  lat?: number;
  lon?: number;
}

type LayerKey = "rest" | "hvss" | "public" | "alerts";

// CARTO Dark Matter tiles. CARTO now asks for a free API key on every request
// (carto.com/basemaps/apikey). Set VITE_CARTO_BASEMAPS_KEY in Vercel to use the
// keyed endpoint. Without it we keep the old URL, so nothing changes until the key is added.
function cartoTileUrl(): string {
  const key = import.meta.env.VITE_CARTO_BASEMAPS_KEY?.trim();
  if (!key) return "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png";
  return `https://basemaps.cartocdn.com/rastertiles/dark_all/{z}/{x}/{y}.png?key=${encodeURIComponent(key)}`;
}

const FAC_ICONS: Record<string, string> = {
  fuel24: "⛽", showers: "🚿", food: "🍔", parking: "🅿️", mechanics: "🔧",
};

function pin(emoji: string, ring: string): L.DivIcon {
  return L.divIcon({
    html: `<div class="tm-pin" style="border-color:${ring}">${emoji}</div>`,
    className: "",
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    popupAnchor: [0, -16],
  });
}

function ago(ts: number): string {
  const m = Math.floor((Date.now() - ts) / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  return `${Math.floor(m / 60)}h ${m % 60}m ago`;
}

export default function MapView({ lang }: { lang: Lang }) {
  const tr = (k: string) => t(lang, k);
  const divRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layersRef = useRef<Record<LayerKey, L.LayerGroup>>({} as any);
  const meRef = useRef<L.Marker | null>(null);
  const [show, setShow] = useState<Record<LayerKey, boolean>>({ rest: true, hvss: true, public: true, alerts: true });
  const [alertCount, setAlertCount] = useState(0);
  const [locating, setLocating] = useState(false);

  // init map once
  useEffect(() => {
    if (!divRef.current || mapRef.current) return;
    const map = L.map(divRef.current, { zoomControl: true, attributionControl: true })
      .setView([-28.5, 134.5], 4);
    L.tileLayer(cartoTileUrl(), {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/">CARTO</a>',
      maxZoom: 18,
    }).addTo(map);

    // Rest stops
    const rest = L.layerGroup();
    for (const s of REST_STOPS) {
      const c = TOWN_COORDS[s.town];
      if (!c) continue;
      const facs = s.facilities.map((f) => FAC_ICONS[f]).join(" ");
      L.marker([c.lat, c.lon], { icon: pin("🛏️", "#f59e0b") })
        .bindPopup(
          `<div class="tm-pop"><b>${s.name}</b><br/><span class="tm-dim">📍 ${s.town}, ${s.state} · ${s.highway}</span><br/><span class="tm-dim">${s.km}</span><br/><span style="font-size:15px">${facs}</span><br/><a href="https://www.google.com/maps/dir/?api=1&destination=${c.lat},${c.lon}" target="_blank" rel="noreferrer">🗺️ Navigate (when parked)</a></div>`
        )
        .addTo(rest);
    }

    // Checking stations (HVSS)
    const hvss = L.layerGroup();
    for (const w of WEIGHBRIDGES.filter((x) => x.type === "hvss")) {
      L.marker([w.lat, w.lon], { icon: pin("🚨", "#ef4444") })
        .bindPopup(
          `<div class="tm-pop"><b>${w.name}</b><br/><span class="tm-dim">🛣️ ${w.road} · ${w.state}</span><br/><span class="tm-dim">${w.note}</span><br/><span style="color:#fca5a5;font-weight:700">Must enter when signs are on — Safe-T-Cam monitored</span></div>`
        )
        .addTo(hvss);
    }

    // Public weighbridges
    const pub = L.layerGroup();
    for (const w of WEIGHBRIDGES.filter((x) => x.type === "public")) {
      L.marker([w.lat, w.lon], { icon: pin("⚖️", "#10b981") })
        .bindPopup(
          `<div class="tm-pop"><b>${w.name}</b><br/><span class="tm-dim">🛣️ ${w.road} · ${w.state}</span><br/><span class="tm-dim">${w.note}</span><br/><a href="https://www.google.com/maps/dir/?api=1&destination=${w.lat},${w.lon}" target="_blank" rel="noreferrer">🗺️ Navigate (when parked)</a></div>`
        )
        .addTo(pub);
    }

    const alerts = L.layerGroup();
    layersRef.current = { rest, hvss, public: pub, alerts };
    (Object.keys(layersRef.current) as LayerKey[]).forEach((k) => layersRef.current[k].addTo(map));

    mapRef.current = map;
    setTimeout(() => map.invalidateSize(), 100);
    return () => { map.remove(); mapRef.current = null; };
  }, []);

  // live alerts → markers
  useEffect(() => {
    let stop = false;
    const load = () => {
      fetch("/api/alerts")
        .then((r) => r.json())
        .then((list: AlertPin[]) => {
          if (stop || !layersRef.current.alerts) return;
          const lg = layersRef.current.alerts;
          lg.clearLayers();
          let n = 0;
          for (const a of list) {
            if (a.lat == null || a.lon == null) continue;
            n++;
            const meta = ALERT_TYPES.find((x) => x.id === a.type) ?? ALERT_TYPES[5];
            L.marker([a.lat, a.lon], { icon: pin(meta.icon, "#a855f7") })
              .bindPopup(
                `<div class="tm-pop"><b>${meta.icon} ${meta.label}</b><br/><span style="color:#e9d5ff;font-weight:700">📍 ${a.location}</span><br/>${a.message}<br/><span class="tm-dim">— ${a.name} · ${ago(a.t)}${a.confirms ? ` · 👍 ${a.confirms}` : ""}</span></div>`
              )
              .addTo(lg);
          }
          setAlertCount(n);
        })
        .catch(() => {});
    };
    load();
    const id = setInterval(load, 60000);
    return () => { stop = true; clearInterval(id); };
  }, []);

  // layer toggles
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    (Object.keys(show) as LayerKey[]).forEach((k) => {
      const lg = layersRef.current[k];
      if (!lg) return;
      if (show[k] && !map.hasLayer(lg)) map.addLayer(lg);
      if (!show[k] && map.hasLayer(lg)) map.removeLayer(lg);
    });
  }, [show]);

  const locate = () => {
    const map = mapRef.current;
    if (!map || !navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        const ll: [number, number] = [p.coords.latitude, p.coords.longitude];
        if (meRef.current) meRef.current.remove();
        meRef.current = L.marker(ll, { icon: pin("🚛", "#38bdf8") })
          .bindPopup(`<div class="tm-pop"><b>${tr("youAreHere")}</b></div>`)
          .addTo(map);
        map.setView(ll, 9);
        setLocating(false);
      },
      () => setLocating(false),
      { enableHighAccuracy: false, timeout: 12000, maximumAge: 120000 }
    );
  };

  const chips: { key: LayerKey; icon: string; label: string; color: string; count: number }[] = [
    { key: "rest", icon: "🛏️", label: tr("navRest"), color: "amber", count: REST_STOPS.length },
    { key: "hvss", icon: "🚨", label: "HVSS", color: "red", count: WEIGHBRIDGES.filter((w) => w.type === "hvss").length },
    { key: "public", icon: "⚖️", label: tr("weighChip"), color: "emerald", count: WEIGHBRIDGES.filter((w) => w.type === "public").length },
    { key: "alerts", icon: "📢", label: tr("navAlerts"), color: "purple", count: alertCount },
  ];

  const chipCls = (on: boolean, color: string) => {
    if (!on) return "bg-slate-800/60 text-slate-500 border-slate-700";
    const map: Record<string, string> = {
      amber: "bg-amber-500/15 text-amber-300 border-amber-500/50",
      red: "bg-red-500/15 text-red-300 border-red-500/50",
      emerald: "bg-emerald-500/15 text-emerald-300 border-emerald-500/50",
      purple: "bg-purple-500/15 text-purple-300 border-purple-500/50",
    };
    return map[color];
  };

  return (
    <div>
      <SectionHead icon="🗺️" title={tr("mapTitle")} sub={tr("mapSub")} />

      <div className="flex items-center gap-2 flex-wrap mb-3">
        {chips.map((c) => (
          <button
            key={c.key}
            onClick={() => setShow((s) => ({ ...s, [c.key]: !s[c.key] }))}
            className={`tap-big px-3.5 py-2 rounded-xl text-xs font-black border-2 transition ${chipCls(show[c.key], c.color)}`}
          >
            {c.icon} {c.label} · {c.count}
          </button>
        ))}
        <button
          onClick={locate}
          disabled={locating}
          className="tap-big ms-auto px-4 py-2 rounded-xl text-xs font-black border-2 bg-sky-500/15 text-sky-300 border-sky-500/50 hover:bg-sky-500/25 transition"
        >
          {locating ? <span className="pulse-soft">📡 {tr("locating")}</span> : `🚛 ${tr("findMe")}`}
        </button>
      </div>

      <div
        ref={divRef}
        className="w-full h-[62vh] md:h-[68vh] rounded-3xl border-2 border-slate-700 overflow-hidden z-0"
      />

      <p className="text-xs text-slate-500 mt-3 leading-relaxed">
        🛑 {tr("safetyBanner")} · {tr("mapNote")}
      </p>
    </div>
  );
}
