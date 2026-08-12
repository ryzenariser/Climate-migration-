# CarbonPhoenix — Resilience Console

A responsive, mobile-first web app for **climate migration risk**, **live disaster tracking**, and **disaster-resilient power supply** status — built for the CarbonPhoenix (Smart India Hackathon 2026) concept.

Live data, no login, no API keys required.

## What it does

| Tab | What it shows |
|---|---|
| **Overview** | Live global CO2 ppm reading, count of active tracked disasters, quick risk summary |
| **Risk** | Search any city (or use GPS) for a composite migration-risk score — heat, rainfall, nearby disasters, and seismic activity, each shown transparently |
| **Feed** | Live open events from NASA EONET (wildfires, floods, storms, volcanoes) and significant earthquakes from USGS, sorted by distance |
| **Power** | The CarbonPhoenix disaster-resilient power concept — carbon-to-energy plants, mobile response units, and relief-camp power/water readiness (clearly labeled as a prototype simulation) |
| **Sources** | Every data source the app relies on, linked back to its origin |

## Live data sources

- **[NASA EONET](https://eonet.gsfc.nasa.gov/)** — open natural-event tracker (no key required)
- **[USGS Earthquake Hazards Program](https://earthquake.usgs.gov/)** — significant seismic activity feed (no key required)
- **[Open-Meteo](https://open-meteo.com/)** — weather forecast and place geocoding (no key required)
- **[climatemonitor.info](https://climatemonitor.info/)** — daily atmospheric CO2 reading, with a static NASA fallback value if the feed is unreachable

All requests are made directly from the visitor's browser. If any single feed is slow or unreachable, that panel shows a clear inline notice and falls back gracefully — the rest of the app keeps working.

> **Note on the "Power" tab:** the CarbonPhoenix hardware network (plants, mobile units, relief-camp telemetry) doesn't exist yet — those figures are an illustrative simulation of the hackathon design, and the app says so on-screen. Everything else (CO2, weather, disasters, earthquakes) is real, live data.

## Run locally

```bash
npm install
npm run dev
```

Open the printed local URL (typically `http://localhost:5173`).

## Build for production

```bash
npm run build
npm run preview   # sanity-check the production build locally
```

Output goes to `dist/`.

## Deploy to GitHub Pages (recommended — already set up)

This repo includes a GitHub Actions workflow at `.github/workflows/deploy.yml` that builds and publishes automatically.

1. Push this project to a new GitHub repository.
2. In the repo, go to **Settings → Pages** and set **Source** to **GitHub Actions**.
3. Push to the `main` branch (or run the workflow manually from the **Actions** tab).
4. Your app will be live at `https://<your-username>.github.io/<repo-name>/`.

The Vite config uses a relative build base (`base: "./"`), so it works out of the box at any GitHub Pages subpath — no extra configuration needed.

## Deploy elsewhere (Vercel / Netlify)

The app is a standard Vite + React project — import the repo into either platform and use the defaults:

- **Build command:** `npm run build`
- **Output directory:** `dist`

## Tech stack

- React 18 + Vite
- [lucide-react](https://lucide.dev/) icons
- No CSS framework — all styling is scoped inline / in a single stylesheet, so there's nothing extra to configure
- No backend, no environment variables, no secrets

## Browser support

Modern evergreen browsers (Chrome, Safari, Firefox, Edge). Uses `fetch`, the Geolocation API (optional — falls back to search), and CSS `backdrop-filter`.

---

Smart India Hackathon 2026 · Team Alpha Levelers · CarbonPhoenix
