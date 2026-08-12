import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import {
  Flame, Droplets, Wind, MapPin, AlertTriangle, Search, Navigation,
  Zap, Battery, Truck, Tent, Mountain, ExternalLink, Activity,
  Thermometer, CloudRain, RadioTower, Loader2,
  ShieldCheck, Gauge, BookOpen, Home, Compass
} from "lucide-react";

/* ---------------------------------------------------------------
   CarbonPhoenix — Climate Migration, Disaster Management &
   Disaster-Resilient Power Supply Console

   Design tokens:
   bg          #0B0F0E  near-black, faint ember warmth
   surface     #141B19  panel
   surface-2   #1B2321  raised panel
   line        #26312E  hairline
   ember       #FF5A36  phoenix flame (signature accent)
   ember-deep  #C7401F
   teal        #4FB8A8  resilience / water / power
   amber       #E8A94C  caution
   text        #F2EFE9  warm off-white
   muted       #8B9490
------------------------------------------------------------------*/

const TOKENS = {
  bg: "#0B0F0E",
  surface: "#141B19",
  surface2: "#1B2321",
  line: "#26312E",
  ember: "#FF5A36",
  emberDeep: "#C7401F",
  teal: "#4FB8A8",
  amber: "#E8A94C",
  red: "#E8543F",
  text: "#F2EFE9",
  muted: "#8B9490",
};

const FALLBACK_CO2 = { value: 431.0, label: "Jun 2026 (NASA, last known)" };
const DEFAULT_LOCATION = { name: "Mumbai, India", lat: 19.076, lon: 72.8777, country: "India" };

function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

async function safeFetchJson(url, timeoutMs = 9000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) throw new Error("HTTP " + res.status);
    return await res.json();
  } finally {
    clearTimeout(t);
  }
}

/* ---------------- Global style ---------------- */
function GlobalStyle() {
  return (
    <style>{`
      @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500;600&display=swap');

      .cp-root {
        background: ${TOKENS.bg};
        color: ${TOKENS.text};
        font-family: 'Inter', system-ui, sans-serif;
        min-height: 100vh;
        background-image:
          radial-gradient(circle at 15% 0%, rgba(255,90,54,0.10), transparent 45%),
          radial-gradient(circle at 90% 15%, rgba(79,184,168,0.06), transparent 40%);
      }
      .cp-display { font-family: 'Space Grotesk', sans-serif; letter-spacing: -0.01em; }
      .cp-mono { font-family: 'IBM Plex Mono', monospace; }

      .cp-scrollx::-webkit-scrollbar { display: none; }
      .cp-scrollx { -ms-overflow-style: none; scrollbar-width: none; }

      @keyframes emberPulse {
        0%   { transform: scale(0.85); opacity: 0.55; }
        50%  { transform: scale(1.15); opacity: 0.18; }
        100% { transform: scale(0.85); opacity: 0.55; }
      }
      @keyframes emberPulse2 {
        0%   { transform: scale(1); opacity: 0.35; }
        50%  { transform: scale(1.3); opacity: 0.08; }
        100% { transform: scale(1); opacity: 0.35; }
      }
      .cp-ember-ring1 { animation: emberPulse 4.5s ease-in-out infinite; }
      .cp-ember-ring2 { animation: emberPulse2 4.5s ease-in-out infinite 0.6s; }

      @media (prefers-reduced-motion: reduce) {
        .cp-ember-ring1, .cp-ember-ring2 { animation: none; }
      }

      .cp-focus:focus-visible {
        outline: 2px solid ${TOKENS.ember};
        outline-offset: 2px;
        border-radius: 8px;
      }

      .cp-tab-active { color: ${TOKENS.bg}; background: ${TOKENS.ember}; }
      .cp-tab { color: ${TOKENS.muted}; }
      .cp-tab:hover { color: ${TOKENS.text}; }

      .cp-card { background: ${TOKENS.surface}; border: 1px solid ${TOKENS.line}; border-radius: 14px; }
      .cp-card2 { background: ${TOKENS.surface2}; border: 1px solid ${TOKENS.line}; border-radius: 12px; }

      .cp-fadein { animation: cpFade 0.35s ease both; }
      @keyframes cpFade { from { opacity:0; transform: translateY(6px);} to {opacity:1; transform: translateY(0);} }

      button { font-family: inherit; }
      a { color: inherit; }
    `}</style>
  );
}

/* ---------------- Small UI atoms ---------------- */
function Badge({ children, color = TOKENS.muted, bg = "rgba(255,255,255,0.06)" }) {
  return (
    <span
      className="cp-mono"
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        fontSize: 11,
        fontWeight: 600,
        letterSpacing: "0.04em",
        textTransform: "uppercase",
        color,
        background: bg,
        border: `1px solid ${color}33`,
        borderRadius: 999,
        padding: "4px 10px",
      }}
    >
      {children}
    </span>
  );
}

function SectionLabel({ children }) {
  return (
    <div
      className="cp-mono"
      style={{
        fontSize: 11,
        letterSpacing: "0.12em",
        textTransform: "uppercase",
        color: TOKENS.muted,
        marginBottom: 10,
      }}
    >
      {children}
    </div>
  );
}

function ErrorNote({ children }) {
  return (
    <div
      style={{
        display: "flex",
        gap: 8,
        alignItems: "flex-start",
        fontSize: 12.5,
        color: TOKENS.amber,
        background: "rgba(232,169,76,0.08)",
        border: `1px solid ${TOKENS.amber}33`,
        borderRadius: 10,
        padding: "8px 10px",
      }}
    >
      <AlertTriangle size={14} style={{ marginTop: 1, flexShrink: 0 }} />
      <span>{children}</span>
    </div>
  );
}

/* ---------------- Risk scoring ---------------- */
function computeRisk({ weather, eonetEvents, quakes, location }) {
  if (!location) return null;
  let score = 0;
  const factors = [];

  if (weather && weather.daily) {
    const maxTemp = Math.max(...weather.daily.temperature_2m_max);
    const precip = weather.daily.precipitation_sum.reduce((a, b) => a + b, 0);

    if (maxTemp >= 42) { score += 3; factors.push({ label: `Extreme heat forecast (${maxTemp.toFixed(1)}°C)`, icon: Thermometer, weight: "high", color: TOKENS.red }); }
    else if (maxTemp >= 37) { score += 2; factors.push({ label: `High heat forecast (${maxTemp.toFixed(1)}°C)`, icon: Thermometer, weight: "moderate", color: TOKENS.amber }); }
    else { factors.push({ label: `Heat within normal range (${maxTemp.toFixed(1)}°C)`, icon: Thermometer, weight: "low", color: TOKENS.teal }); }

    if (precip >= 120) { score += 3; factors.push({ label: `Heavy rainfall forecast (${precip.toFixed(0)}mm / 3d) — flood watch`, icon: CloudRain, weight: "high", color: TOKENS.red }); }
    else if (precip >= 50) { score += 1.5; factors.push({ label: `Elevated rainfall forecast (${precip.toFixed(0)}mm / 3d)`, icon: CloudRain, weight: "moderate", color: TOKENS.amber }); }
    else { factors.push({ label: `Rainfall forecast typical (${precip.toFixed(0)}mm / 3d)`, icon: CloudRain, weight: "low", color: TOKENS.teal }); }
  }

  let nearbyEvents = [];
  if (eonetEvents && eonetEvents.length) {
    nearbyEvents = eonetEvents
      .map((ev) => {
        const geom = ev.geometry && ev.geometry[ev.geometry.length - 1];
        if (!geom || !geom.coordinates) return null;
        const [lon, lat] = geom.coordinates;
        const dist = haversineKm(location.lat, location.lon, lat, lon);
        return { ...ev, dist };
      })
      .filter((e) => e && e.dist <= 600)
      .sort((a, b) => a.dist - b.dist);

    if (nearbyEvents.some((e) => e.dist <= 150)) {
      score += 3;
      factors.push({ label: `Active disaster event within 150km`, icon: Flame, weight: "high", color: TOKENS.red });
    } else if (nearbyEvents.length) {
      score += 1.5;
      factors.push({ label: `${nearbyEvents.length} active event(s) within 600km`, icon: Flame, weight: "moderate", color: TOKENS.amber });
    } else {
      factors.push({ label: "No tracked disaster events nearby", icon: ShieldCheck, weight: "low", color: TOKENS.teal });
    }
  }

  let nearbyQuakes = [];
  if (quakes && quakes.length) {
    nearbyQuakes = quakes
      .map((q) => {
        const [lon, lat] = q.geometry.coordinates;
        const dist = haversineKm(location.lat, location.lon, lat, lon);
        return { ...q, dist };
      })
      .filter((q) => q.dist <= 400)
      .sort((a, b) => a.dist - b.dist);

    if (nearbyQuakes.some((q) => q.properties.mag >= 5.5 && q.dist <= 200)) {
      score += 2;
      factors.push({ label: "Significant seismic activity within 200km", icon: Mountain, weight: "high", color: TOKENS.red });
    } else if (nearbyQuakes.length) {
      score += 0.5;
      factors.push({ label: `${nearbyQuakes.length} minor tremor(s) within 400km`, icon: Mountain, weight: "low", color: TOKENS.muted });
    }
  }

  let level, color, action;
  if (score >= 6) { level = "Severe"; color = TOKENS.red; action = "Pre-emptive relocation and disaster-unit deployment advised."; }
  else if (score >= 3.5) { level = "High"; color = TOKENS.emberDeep; action = "Prepare evacuation plan; monitor conditions closely."; }
  else if (score >= 1.5) { level = "Moderate"; color = TOKENS.amber; action = "Stay alert; review local resilience resources."; }
  else { level = "Low"; color = TOKENS.teal; action = "No immediate migration risk indicated."; }

  return { score, level, color, action, factors, nearbyEvents, nearbyQuakes };
}

/* ---------------- App ---------------- */
export default function App() {
  const [tab, setTab] = useState("overview");

  const [co2, setCo2] = useState({ status: "loading", value: null, updated: null, error: null });
  const [eonet, setEonet] = useState({ status: "loading", events: [], error: null });
  const [quakes, setQuakes] = useState({ status: "loading", list: [], error: null });

  const [location, setLocation] = useState(DEFAULT_LOCATION);
  const [locSource, setLocSource] = useState("default");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [weather, setWeather] = useState({ status: "loading", data: null, error: null });

  const searchDebounce = useRef(null);

  /* --- CO2 --- */
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const json = await safeFetchJson("https://climatemonitor.info/api/public/v1/co2/daily");
        const readings = json?.data?.readings;
        if (!readings || !readings.length) throw new Error("empty");
        const last = readings[readings.length - 1];
        if (!alive) return;
        setCo2({ status: "ok", value: last.value, updated: last.label, error: null });
      } catch (e) {
        if (!alive) return;
        setCo2({ status: "fallback", value: FALLBACK_CO2.value, updated: FALLBACK_CO2.label, error: "Live feed unavailable — showing last known reading." });
      }
    })();
    return () => { alive = false; };
  }, []);

  /* --- EONET disaster events --- */
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const json = await safeFetchJson("https://eonet.gsfc.nasa.gov/api/v3/events?status=open&limit=60");
        if (!alive) return;
        setEonet({ status: "ok", events: json?.events || [], error: null });
      } catch (e) {
        if (!alive) return;
        setEonet({ status: "error", events: [], error: "Could not reach NASA EONET live feed." });
      }
    })();
    return () => { alive = false; };
  }, []);

  /* --- USGS quakes --- */
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const json = await safeFetchJson("https://earthquake.usgs.gov/earthquake/feed/v1.0/summary/4.5_week.geojson");
        if (!alive) return;
        setQuakes({ status: "ok", list: json?.features || [], error: null });
      } catch (e) {
        if (!alive) return;
        setQuakes({ status: "error", list: [], error: "Could not reach USGS seismic feed." });
      }
    })();
    return () => { alive = false; };
  }, []);

  /* --- Weather for location --- */
  useEffect(() => {
    let alive = true;
    setWeather({ status: "loading", data: null, error: null });
    (async () => {
      try {
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${location.lat}&longitude=${location.lon}&current=temperature_2m,weather_code,wind_speed_10m,relative_humidity_2m&daily=temperature_2m_max,temperature_2m_min,precipitation_sum&forecast_days=3&timezone=auto`;
        const json = await safeFetchJson(url);
        if (!alive) return;
        setWeather({ status: "ok", data: json, error: null });
      } catch (e) {
        if (!alive) return;
        setWeather({ status: "error", data: null, error: "Weather feed unavailable for this location right now." });
      }
    })();
    return () => { alive = false; };
  }, [location.lat, location.lon]);

  /* --- geocode search --- */
  useEffect(() => {
    if (!searchQuery || searchQuery.trim().length < 2) {
      setSearchResults([]);
      return;
    }
    if (searchDebounce.current) clearTimeout(searchDebounce.current);
    searchDebounce.current = setTimeout(async () => {
      setSearchLoading(true);
      try {
        const json = await safeFetchJson(
          `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(searchQuery)}&count=6&language=en&format=json`
        );
        setSearchResults(json?.results || []);
      } catch (e) {
        setSearchResults([]);
      } finally {
        setSearchLoading(false);
      }
    }, 400);
    return () => clearTimeout(searchDebounce.current);
  }, [searchQuery]);

  const useMyLocation = useCallback(() => {
    if (!navigator.geolocation) return;
    setLocSource("locating");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocation({
          name: "Current location",
          lat: pos.coords.latitude,
          lon: pos.coords.longitude,
          country: "",
        });
        setLocSource("gps");
      },
      () => setLocSource("denied"),
      { timeout: 8000 }
    );
  }, []);

  const pickResult = (r) => {
    setLocation({
      name: `${r.name}${r.admin1 ? ", " + r.admin1 : ""}`,
      lat: r.latitude,
      lon: r.longitude,
      country: r.country || "",
    });
    setLocSource("search");
    setSearchQuery("");
    setSearchResults([]);
  };

  const risk = useMemo(
    () => computeRisk({ weather: weather.data, eonetEvents: eonet.events, quakes: quakes.list, location }),
    [weather.data, eonet.events, quakes.list, location]
  );

  const activeCounts = useMemo(() => {
    const cats = {};
    eonet.events.forEach((ev) => {
      const c = ev.categories?.[0]?.title || "Other";
      cats[c] = (cats[c] || 0) + 1;
    });
    return cats;
  }, [eonet.events]);

  return (
    <div className="cp-root">
      <GlobalStyle />
      <TopBar co2={co2} />
      <main style={{ maxWidth: 640, margin: "0 auto", padding: "16px 16px 100px" }}>
        {tab === "overview" && (
          <Overview
            co2={co2}
            eonet={eonet}
            activeCounts={activeCounts}
            risk={risk}
            location={location}
            goRisk={() => setTab("risk")}
            goFeed={() => setTab("feed")}
          />
        )}
        {tab === "risk" && (
          <RiskTab
            location={location}
            locSource={locSource}
            weather={weather}
            risk={risk}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            searchResults={searchResults}
            searchLoading={searchLoading}
            pickResult={pickResult}
            useMyLocation={useMyLocation}
          />
        )}
        {tab === "feed" && <FeedTab eonet={eonet} quakes={quakes} location={location} />}
        {tab === "resilience" && <ResilienceTab location={location} risk={risk} />}
        {tab === "sources" && <SourcesTab />}
      </main>
      <BottomNav tab={tab} setTab={setTab} />
    </div>
  );
}

/* ---------------- Top bar ---------------- */
function TopBar({ co2 }) {
  return (
    <div
      style={{
        position: "sticky",
        top: 0,
        zIndex: 20,
        backdropFilter: "blur(10px)",
        background: "rgba(11,15,14,0.85)",
        borderBottom: `1px solid ${TOKENS.line}`,
      }}
    >
      <div style={{ maxWidth: 640, margin: "0 auto", padding: "12px 16px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div
            style={{
              width: 30, height: 30, borderRadius: 9,
              background: `linear-gradient(135deg, ${TOKENS.ember}, ${TOKENS.emberDeep})`,
              display: "flex", alignItems: "center", justifyContent: "center",
              boxShadow: `0 0 16px ${TOKENS.ember}55`,
            }}
          >
            <Flame size={16} color="#0B0F0E" strokeWidth={2.5} />
          </div>
          <div>
            <div className="cp-display" style={{ fontSize: 15, fontWeight: 700, lineHeight: 1 }}>CarbonPhoenix</div>
            <div className="cp-mono" style={{ fontSize: 9.5, color: TOKENS.muted, letterSpacing: "0.08em" }}>RESILIENCE CONSOLE</div>
          </div>
        </div>
        <div className="cp-mono" style={{ textAlign: "right" }}>
          <div style={{ fontSize: 9.5, color: TOKENS.muted, letterSpacing: "0.06em" }}>ATM. CO2</div>
          <div style={{ fontSize: 15, fontWeight: 600, color: co2.status === "loading" ? TOKENS.muted : TOKENS.ember, display: "flex", alignItems: "center", gap: 4, justifyContent: "flex-end" }}>
            {co2.status === "loading" ? <Loader2 size={12} style={{ animation: "spin 1s linear infinite" }} /> : null}
            {co2.value ? `${co2.value.toFixed(1)}` : "—"}
            <span style={{ fontSize: 10, color: TOKENS.muted }}>ppm</span>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Overview ---------------- */
function Overview({ co2, eonet, activeCounts, risk, location, goRisk, goFeed }) {
  return (
    <div className="cp-fadein" style={{ display: "flex", flexDirection: "column", gap: 16, paddingTop: 18 }}>
      {/* Hero */}
      <div className="cp-card" style={{ padding: "26px 20px", position: "relative", overflow: "hidden" }}>
        <div
          className="cp-ember-ring2"
          style={{ position: "absolute", right: -40, top: -40, width: 180, height: 180, borderRadius: "50%", background: `radial-gradient(circle, ${TOKENS.ember}55, transparent 70%)` }}
        />
        <div
          className="cp-ember-ring1"
          style={{ position: "absolute", right: -10, top: -10, width: 110, height: 110, borderRadius: "50%", background: `radial-gradient(circle, ${TOKENS.ember}66, transparent 70%)` }}
        />
        <Badge color={TOKENS.ember}>Climate migration · Disaster management · Resilient power</Badge>
        <div className="cp-display" style={{ fontSize: 24, fontWeight: 700, marginTop: 12, lineHeight: 1.2, position: "relative" }}>
          Turning captured carbon into clean power — and disaster response into hours, not days.
        </div>
        <div style={{ fontSize: 13, color: TOKENS.muted, marginTop: 10, position: "relative", maxWidth: 480 }}>
          Live climate signals, migration-risk assessment and disaster-resilient power readiness in one console.
        </div>

        <div style={{ display: "flex", gap: 10, marginTop: 20, position: "relative" }}>
          <div className="cp-mono" style={{ fontSize: 40, fontWeight: 600, color: TOKENS.text, lineHeight: 1 }}>
            {co2.value ? co2.value.toFixed(1) : "—"}
          </div>
          <div style={{ fontSize: 11.5, color: TOKENS.muted, alignSelf: "flex-end", paddingBottom: 4 }}>
            ppm CO2<br />vs ~280 ppm pre-industrial
          </div>
        </div>
        {co2.status === "fallback" && <div style={{ marginTop: 10 }}><ErrorNote>{co2.error}</ErrorNote></div>}
      </div>

      {/* Quick stat row */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <button onClick={goFeed} className="cp-card cp-focus" style={{ padding: 16, textAlign: "left", cursor: "pointer", border: `1px solid ${TOKENS.line}` }}>
          <Flame size={18} color={TOKENS.ember} />
          <div className="cp-display" style={{ fontSize: 22, fontWeight: 700, marginTop: 8 }}>
            {eonet.status === "loading" ? "—" : eonet.events.length}
          </div>
          <div style={{ fontSize: 12, color: TOKENS.muted }}>active disaster events tracked (EONET)</div>
        </button>
        <button onClick={goRisk} className="cp-card cp-focus" style={{ padding: 16, textAlign: "left", cursor: "pointer", border: `1px solid ${TOKENS.line}` }}>
          <Gauge size={18} color={risk?.color || TOKENS.muted} />
          <div className="cp-display" style={{ fontSize: 22, fontWeight: 700, marginTop: 8, color: risk?.color || TOKENS.text }}>
            {risk ? risk.level : "—"}
          </div>
          <div style={{ fontSize: 12, color: TOKENS.muted }}>migration risk · {location.name}</div>
        </button>
      </div>

      {/* Category breakdown */}
      <div className="cp-card" style={{ padding: 18 }}>
        <SectionLabel>Events by category — live</SectionLabel>
        {eonet.status === "loading" && <div style={{ fontSize: 13, color: TOKENS.muted }}>Loading global event feed…</div>}
        {eonet.status === "error" && <ErrorNote>{eonet.error}</ErrorNote>}
        {eonet.status === "ok" && Object.keys(activeCounts).length > 0 && (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {Object.entries(activeCounts).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([cat, n]) => (
              <div key={cat} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ fontSize: 12.5, width: 130, color: TOKENS.text, flexShrink: 0 }}>{cat}</div>
                <div style={{ flex: 1, height: 6, background: TOKENS.line, borderRadius: 4, overflow: "hidden" }}>
                  <div style={{ width: `${Math.min(100, (n / Math.max(...Object.values(activeCounts))) * 100)}%`, height: "100%", background: TOKENS.ember }} />
                </div>
                <div className="cp-mono" style={{ fontSize: 12, color: TOKENS.muted, width: 20, textAlign: "right" }}>{n}</div>
              </div>
            ))}
          </div>
        )}
        {eonet.status === "ok" && Object.keys(activeCounts).length === 0 && (
          <div style={{ fontSize: 13, color: TOKENS.muted }}>No open events reported right now.</div>
        )}
      </div>

      <div className="cp-card" style={{ padding: 18, display: "flex", alignItems: "center", gap: 12 }}>
        <Compass size={18} color={TOKENS.teal} style={{ flexShrink: 0 }} />
        <div style={{ fontSize: 12.5, color: TOKENS.muted }}>
          Set your location on the <b style={{ color: TOKENS.text }}>Risk</b> tab for a personalised migration-risk read, or check nearby power &amp; relief infrastructure under <b style={{ color: TOKENS.text }}>Power</b>.
        </div>
      </div>
    </div>
  );
}

/* ---------------- Risk tab ---------------- */
function RiskTab({ location, locSource, weather, risk, searchQuery, setSearchQuery, searchResults, searchLoading, pickResult, useMyLocation }) {
  return (
    <div className="cp-fadein" style={{ display: "flex", flexDirection: "column", gap: 16, paddingTop: 18 }}>
      <div>
        <SectionLabel>Migration risk assessment</SectionLabel>
        <div style={{ position: "relative" }}>
          <div className="cp-card" style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 12px" }}>
            <Search size={16} color={TOKENS.muted} />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search a city or region…"
              className="cp-focus"
              style={{ flex: 1, background: "transparent", border: "none", outline: "none", color: TOKENS.text, fontSize: 14 }}
            />
            {searchLoading && <Loader2 size={14} style={{ animation: "spin 1s linear infinite" }} color={TOKENS.muted} />}
            <button onClick={useMyLocation} className="cp-focus" style={{ background: "none", border: "none", cursor: "pointer", color: TOKENS.teal, display: "flex", alignItems: "center", gap: 4, fontSize: 12 }}>
              <Navigation size={14} /> GPS
            </button>
          </div>
          {searchResults.length > 0 && (
            <div className="cp-card" style={{ position: "absolute", top: "calc(100% + 6px)", left: 0, right: 0, zIndex: 10, overflow: "hidden" }}>
              {searchResults.map((r) => (
                <button
                  key={r.id}
                  onClick={() => pickResult(r)}
                  className="cp-focus"
                  style={{ display: "block", width: "100%", textAlign: "left", padding: "10px 12px", background: "none", border: "none", borderBottom: `1px solid ${TOKENS.line}`, color: TOKENS.text, cursor: "pointer", fontSize: 13 }}
                >
                  {r.name}{r.admin1 ? `, ${r.admin1}` : ""} <span style={{ color: TOKENS.muted }}>· {r.country}</span>
                </button>
              ))}
            </div>
          )}
        </div>
        {locSource === "denied" && <div style={{ marginTop: 8 }}><ErrorNote>Location access denied — search a place instead.</ErrorNote></div>}
      </div>

      <div className="cp-card" style={{ padding: 20 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
          <MapPin size={15} color={TOKENS.ember} />
          <div className="cp-display" style={{ fontSize: 16, fontWeight: 700 }}>{location.name}</div>
        </div>
        <div className="cp-mono" style={{ fontSize: 11, color: TOKENS.muted, marginBottom: 18 }}>
          {location.lat.toFixed(3)}, {location.lon.toFixed(3)}
        </div>

        {risk ? (
          <>
            <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
              <div className="cp-display" style={{ fontSize: 34, fontWeight: 700, color: risk.color }}>{risk.level}</div>
              <div style={{ fontSize: 12, color: TOKENS.muted }}>composite risk</div>
            </div>
            <div style={{ height: 8, background: TOKENS.line, borderRadius: 4, marginTop: 12, overflow: "hidden" }}>
              <div style={{ width: `${Math.min(100, (risk.score / 8) * 100)}%`, height: "100%", background: risk.color, transition: "width 0.4s" }} />
            </div>
            <div style={{ fontSize: 13, color: TOKENS.text, marginTop: 14, background: "rgba(255,255,255,0.04)", padding: "10px 12px", borderRadius: 10 }}>
              {risk.action}
            </div>

            <div style={{ marginTop: 18, display: "flex", flexDirection: "column", gap: 10 }}>
              {risk.factors.map((f, i) => (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <f.icon size={15} color={f.color} style={{ flexShrink: 0 }} />
                  <div style={{ fontSize: 12.5, color: TOKENS.text }}>{f.label}</div>
                </div>
              ))}
            </div>
          </>
        ) : (
          <div style={{ fontSize: 13, color: TOKENS.muted }}>Assessing conditions…</div>
        )}

        {weather.status === "error" && <div style={{ marginTop: 14 }}><ErrorNote>{weather.error}</ErrorNote></div>}
      </div>

      {weather.status === "ok" && weather.data?.current && (
        <div className="cp-card" style={{ padding: 18 }}>
          <SectionLabel>Current conditions</SectionLabel>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
            <StatBlock icon={Thermometer} label="Temp" value={`${weather.data.current.temperature_2m.toFixed(0)}°C`} />
            <StatBlock icon={Droplets} label="Humidity" value={`${weather.data.current.relative_humidity_2m}%`} />
            <StatBlock icon={Wind} label="Wind" value={`${weather.data.current.wind_speed_10m.toFixed(0)} km/h`} />
          </div>
        </div>
      )}
    </div>
  );
}

function StatBlock({ icon: Icon, label, value }) {
  return (
    <div className="cp-card2" style={{ padding: 12, textAlign: "center" }}>
      <Icon size={16} color={TOKENS.teal} style={{ margin: "0 auto" }} />
      <div className="cp-mono" style={{ fontSize: 16, fontWeight: 600, marginTop: 6 }}>{value}</div>
      <div style={{ fontSize: 10.5, color: TOKENS.muted, marginTop: 2 }}>{label}</div>
    </div>
  );
}

/* ---------------- Feed tab ---------------- */
function FeedTab({ eonet, quakes, location }) {
  const eventsWithDist = useMemo(() => {
    return (eonet.events || [])
      .map((ev) => {
        const geom = ev.geometry && ev.geometry[ev.geometry.length - 1];
        const coords = geom?.coordinates;
        const dist = coords ? haversineKm(location.lat, location.lon, coords[1], coords[0]) : null;
        return { ...ev, dist };
      })
      .sort((a, b) => (a.dist ?? 1e9) - (b.dist ?? 1e9));
  }, [eonet.events, location]);

  const quakesWithDist = useMemo(() => {
    return (quakes.list || [])
      .map((q) => {
        const [lon, lat] = q.geometry.coordinates;
        return { ...q, dist: haversineKm(location.lat, location.lon, lat, lon) };
      })
      .sort((a, b) => a.dist - b.dist);
  }, [quakes.list, location]);

  return (
    <div className="cp-fadein" style={{ display: "flex", flexDirection: "column", gap: 20, paddingTop: 18 }}>
      <div>
        <SectionLabel>Live disaster events — NASA EONET</SectionLabel>
        {eonet.status === "loading" && <div style={{ fontSize: 13, color: TOKENS.muted }}>Loading…</div>}
        {eonet.status === "error" && <ErrorNote>{eonet.error}</ErrorNote>}
        {eonet.status === "ok" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {eventsWithDist.slice(0, 15).map((ev) => (
              <a key={ev.id} href={ev.sources?.[0]?.url || "#"} target="_blank" rel="noreferrer" className="cp-card cp-focus" style={{ display: "block", padding: 14, textDecoration: "none", color: "inherit" }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                  <div style={{ fontSize: 13.5, fontWeight: 600, color: TOKENS.text }}>{ev.title}</div>
                  <ExternalLink size={13} color={TOKENS.muted} style={{ flexShrink: 0, marginTop: 2 }} />
                </div>
                <div style={{ display: "flex", gap: 8, marginTop: 8, flexWrap: "wrap" }}>
                  <Badge color={TOKENS.ember}>{ev.categories?.[0]?.title || "Event"}</Badge>
                  {ev.dist != null && <Badge color={TOKENS.teal}>{Math.round(ev.dist)} km away</Badge>}
                </div>
              </a>
            ))}
            {eventsWithDist.length === 0 && <div style={{ fontSize: 13, color: TOKENS.muted }}>No open events reported right now.</div>}
          </div>
        )}
      </div>

      <div>
        <SectionLabel>Significant seismic activity — USGS (past 7 days, M4.5+)</SectionLabel>
        {quakes.status === "loading" && <div style={{ fontSize: 13, color: TOKENS.muted }}>Loading…</div>}
        {quakes.status === "error" && <ErrorNote>{quakes.error}</ErrorNote>}
        {quakes.status === "ok" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {quakesWithDist.slice(0, 10).map((q) => (
              <a key={q.id} href={q.properties.url} target="_blank" rel="noreferrer" className="cp-card cp-focus" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: 14, textDecoration: "none", color: "inherit" }}>
                <div>
                  <div style={{ fontSize: 13.5, fontWeight: 600 }}>{q.properties.place}</div>
                  <div style={{ fontSize: 11.5, color: TOKENS.muted, marginTop: 3 }}>{Math.round(q.dist)} km away · {new Date(q.properties.time).toLocaleDateString()}</div>
                </div>
                <div className="cp-mono" style={{ fontSize: 16, fontWeight: 700, color: q.properties.mag >= 6 ? TOKENS.red : TOKENS.amber }}>
                  M{q.properties.mag.toFixed(1)}
                </div>
              </a>
            ))}
            {quakesWithDist.length === 0 && <div style={{ fontSize: 13, color: TOKENS.muted }}>No significant tremors reported this week.</div>}
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------------- Resilience / Power tab ---------------- */
function ResilienceTab({ location, risk }) {
  // Illustrative CarbonPhoenix disaster-resilient power network — deterministic
  // pseudo-values derived from the selected coordinates, clearly labelled as a
  // concept simulation (no live hardware exists yet), consistent with the
  // hackathon's prototype scope.
  const seed = Math.abs(Math.round((location.lat + location.lon) * 100)) % 100;
  const battery = 55 + (seed % 40);
  const unitsAvailable = 2 + (seed % 4);
  const unitsDeployed = risk?.level === "Severe" || risk?.level === "High" ? unitsAvailable - 1 : 0;

  const camps = [
    { name: "Regional Relief Camp — North", power: battery > 40, water: true, capacity: "820 / 1200" },
    { name: "Regional Relief Camp — Coastal", power: battery > 60, water: seed % 2 === 0, capacity: "410 / 900" },
    { name: "NDMA Staging Warehouse", power: true, water: true, capacity: "Standby" },
  ];

  return (
    <div className="cp-fadein" style={{ display: "flex", flexDirection: "column", gap: 16, paddingTop: 18 }}>
      <div className="cp-card2" style={{ padding: "12px 14px", display: "flex", gap: 10, alignItems: "flex-start" }}>
        <RadioTower size={16} color={TOKENS.teal} style={{ flexShrink: 0, marginTop: 1 }} />
        <div style={{ fontSize: 12, color: TOKENS.muted }}>
          <b style={{ color: TOKENS.text }}>Prototype concept.</b> The disaster-resilient power network below is a hackathon design simulation — illustrative capacities based on the technical proposal, not live sensor telemetry. Climate and disaster data elsewhere in this app is live.
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <div className="cp-card" style={{ padding: 16 }}>
          <Battery size={18} color={TOKENS.teal} />
          <div className="cp-display" style={{ fontSize: 24, fontWeight: 700, marginTop: 8 }}>{battery}%</div>
          <div style={{ fontSize: 12, color: TOKENS.muted }}>EGS thermal battery reserve (nearest plant)</div>
        </div>
        <div className="cp-card" style={{ padding: 16 }}>
          <Truck size={18} color={TOKENS.ember} />
          <div className="cp-display" style={{ fontSize: 24, fontWeight: 700, marginTop: 8 }}>{unitsAvailable - unitsDeployed} / {unitsAvailable}</div>
          <div style={{ fontSize: 12, color: TOKENS.muted }}>mobile disaster-response power units available</div>
        </div>
      </div>

      <div className="cp-card" style={{ padding: 18 }}>
        <SectionLabel>Two-tier carbon-to-power loop</SectionLabel>
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <LoopStep icon={Zap} title="Fixed carbon-to-energy plants" desc="Flue-gas CO2 → green methanol / formate / biogas. Surplus solar & wind banked underground via EGS as a seasonal thermal battery." />
          <LoopStep icon={Truck} title="Mobile disaster response units" desc="Container-sized power units pre-loaded with stored fuel, deployable within hours to power relief camps, purify water and clear organic debris." />
        </div>
      </div>

      <div className="cp-card" style={{ padding: 18 }}>
        <SectionLabel>Nearby relief &amp; power infrastructure (simulated)</SectionLabel>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {camps.map((c) => (
            <div key={c.name} className="cp-card2" style={{ padding: 12, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <Tent size={16} color={TOKENS.muted} />
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600 }}>{c.name}</div>
                  <div style={{ fontSize: 11, color: TOKENS.muted, marginTop: 2 }}>Capacity {c.capacity}</div>
                </div>
              </div>
              <div style={{ display: "flex", gap: 6 }}>
                <Badge color={c.power ? TOKENS.teal : TOKENS.red}>{c.power ? "Power ok" : "Power down"}</Badge>
                <Badge color={c.water ? TOKENS.teal : TOKENS.red}>{c.water ? "Water ok" : "Water low"}</Badge>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function LoopStep({ icon: Icon, title, desc }) {
  return (
    <div style={{ display: "flex", gap: 12 }}>
      <div style={{ width: 34, height: 34, borderRadius: 9, background: TOKENS.surface2, border: `1px solid ${TOKENS.line}`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
        <Icon size={16} color={TOKENS.ember} />
      </div>
      <div>
        <div style={{ fontSize: 13.5, fontWeight: 600, color: TOKENS.text }}>{title}</div>
        <div style={{ fontSize: 12, color: TOKENS.muted, marginTop: 3, lineHeight: 1.5 }}>{desc}</div>
      </div>
    </div>
  );
}

/* ---------------- Sources tab ---------------- */
function SourcesTab() {
  const sources = [
    { name: "NASA Earth Indicator — Atmospheric CO2", note: "~431 ppm, June 2026", url: "https://climate.nasa.gov/" },
    { name: "NOAA Global Monitoring Laboratory", note: "Trends in Atmospheric CO2, ~428.5 ppm global mean, Apr 2026", url: "https://gml.noaa.gov/ccgg/trends/" },
    { name: "NASA EONET", note: "Live natural event tracker (used in this app)", url: "https://eonet.gsfc.nasa.gov/" },
    { name: "USGS Earthquake Hazards Program", note: "Live seismic feed (used in this app)", url: "https://earthquake.usgs.gov/" },
    { name: "Open-Meteo", note: "Live weather & geocoding (used in this app)", url: "https://open-meteo.com/" },
    { name: "UNDRR — Sendai Framework for DRR (2015)", note: "Disaster risk reduction framework", url: "https://www.undrr.org/implementing-sendai-framework/what-sendai-framework" },
    { name: "U.S. EPA — Sources of Greenhouse Gas Emissions", note: "", url: "https://www.epa.gov/ghgemissions" },
    { name: "U.S. Department of Energy", note: "Underground / enhanced geothermal thermal energy storage", url: "https://www.energy.gov/" },
  ];
  return (
    <div className="cp-fadein" style={{ display: "flex", flexDirection: "column", gap: 12, paddingTop: 18 }}>
      <SectionLabel>Data sources &amp; references</SectionLabel>
      {sources.map((s) => (
        <a key={s.name} href={s.url} target="_blank" rel="noreferrer" className="cp-card cp-focus" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: 14, textDecoration: "none", color: "inherit" }}>
          <div>
            <div style={{ fontSize: 13, fontWeight: 600 }}>{s.name}</div>
            {s.note && <div style={{ fontSize: 11.5, color: TOKENS.muted, marginTop: 3 }}>{s.note}</div>}
          </div>
          <ExternalLink size={14} color={TOKENS.muted} style={{ flexShrink: 0, marginLeft: 10 }} />
        </a>
      ))}
      <div style={{ fontSize: 11, color: TOKENS.muted, textAlign: "center", marginTop: 8 }}>
        Smart India Hackathon 2026 · Team Alpha Levelers · CarbonPhoenix
      </div>
    </div>
  );
}

/* ---------------- Bottom nav ---------------- */
function BottomNav({ tab, setTab }) {
  const items = [
    { id: "overview", label: "Overview", icon: Home },
    { id: "risk", label: "Risk", icon: Gauge },
    { id: "feed", label: "Feed", icon: Activity },
    { id: "resilience", label: "Power", icon: ShieldCheck },
    { id: "sources", label: "Sources", icon: BookOpen },
  ];
  return (
    <div
      style={{
        position: "fixed",
        bottom: 0,
        left: 0,
        right: 0,
        zIndex: 30,
        background: "rgba(11,15,14,0.92)",
        backdropFilter: "blur(10px)",
        borderTop: `1px solid ${TOKENS.line}`,
        paddingBottom: "env(safe-area-inset-bottom)",
      }}
    >
      <div style={{ maxWidth: 640, margin: "0 auto", display: "flex", padding: "8px 6px", gap: 4 }}>
        {items.map((it) => {
          const active = tab === it.id;
          return (
            <button
              key={it.id}
              onClick={() => setTab(it.id)}
              className={`cp-focus ${active ? "cp-tab-active" : "cp-tab"}`}
              style={{
                flex: 1,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 3,
                padding: "8px 2px",
                borderRadius: 10,
                border: "none",
                background: active ? undefined : "transparent",
                cursor: "pointer",
                transition: "background 0.15s, color 0.15s",
              }}
            >
              <it.icon size={17} />
              <span style={{ fontSize: 10, fontWeight: 600 }}>{it.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
