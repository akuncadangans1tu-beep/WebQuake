# WebQuake

WebQuake is an independent, browser-native earthquake-monitoring MVP inspired by [GlobalQuake](https://github.com/xspanger3770/GlobalQuake). It combines a live USGS GeoJSON catalog, an interactive orthographic globe, and a small numerical core compiled to WebAssembly.

> **Scope:** this is not an official GlobalQuake release, a 1:1 Java port, or an early-warning system. The archived GlobalQuake v0.11 application is Java 17 desktop software with Swing, SeedLink, waveform processing, and native/GPU dependencies. Those components cannot simply be compiled into a static GitHub Pages site.

## What works

- Live/near-real-time catalog polling from the USGS `all_hour`, `all_day`, and `all_week` feeds (60-second refresh).
- Interactive canvas globe with drag rotation, zoom, auto-rotation, and clickable earthquake markers.
- Search, magnitude filters, event log, statistics, magnitude distribution, and detailed event dialogs.
- Optional device geolocation for a WASM-powered great-circle distance calculation; location is never sent to a server.
- AssemblyScript core compiled to `public/wasm/webquake.wasm`.
- Static production build in `dist/`, ready for GitHub Pages.
- Labelled offline sample data if the USGS feed or WASM asset cannot be loaded.

## Run locally

Requirements: Node.js 22+ and npm.

```bash
npm ci
npm run dev
```

Open the Vite URL printed in the terminal. The dev server binds to `0.0.0.0` so it also works in an Arena preview.

```bash
npm run build       # compile AssemblyScript, type-check, and build dist/
npm run preview     # serve the production build
npm test            # data normalization and WASM tests
```

The WASM artifact is checked in so the static site has no runtime compiler dependency. To rebuild it after changing `assembly/wasm.ts`, run `npm run wasm:build`.

## GitHub Pages

1. Push/merge the changes to `main`.
2. In the repository settings, open **Settings → Pages** and select **GitHub Actions** as the source if it is not already selected.
3. The workflow `.github/workflows/pages.yml` runs `npm ci`, compiles the WASM core, builds `dist/`, and deploys it with `actions/deploy-pages`.

For a project site, the expected URL is:

```text
https://<owner>.github.io/WebQuake/
```

`vite.config.ts` uses a relative base so the same build works for user and project Pages. No backend or server runtime is needed.

## Architecture and limitations

```text
USGS GeoJSON feed (HTTPS, CORS)
        │
        ▼
React + TypeScript UI / canvas globe
        │
        ├── AssemblyScript → WebAssembly: distance, bands, age, normalization
        └── Optional browser geolocation (stays on the device)

GitHub Actions → static dist/ → GitHub Pages
```

The UI and network layer intentionally remain JavaScript/TypeScript; “compile everything to WASM” is not a meaningful requirement for DOM rendering, HTTP, or canvas APIs. The computational core is the part compiled to WASM.

Raw GlobalQuake SeedLink connections use TCP and require permissions from seismic networks. A browser cannot open that connection directly. A full raw-feed/waveform port would need a separate HTTP/WebSocket backend, a Java-to-WASM strategy for the compatible core modules, and substantial rework of Swing and native dependencies. USGS catalog data is used here instead; it is not raw GlobalQuake station data.

## Data and safety

Earthquake information comes from the [USGS earthquake feeds](https://earthquake.usgs.gov/earthquakes/feed/v1.0/). WebQuake is for monitoring and education only. Do not use it for official alerts, evacuation decisions, or early warning.

The sample data in `src/data/fallback.ts` is synthetic and is always labelled **DEMO DATA** when used after a failed feed request.
