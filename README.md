# FocusLite

Zero-backend, zero-cost social media focus shield for **Instagram** (Reels, Explore, Suggested feed, Direct-only mode) and **YouTube** (Shorts, Home feed, Comments, Related videos).

## Architecture

1. **FocusLite Hub (`src/`)** — Calm mobile-first web dashboard hosted statically on GitHub Pages. Stores profile, toggles, and statistics locally on the device (`localStorage`).
2. **FocusLite Shield (`public/focuslite.user.js`)** — Cross-platform userscript running locally in Safari (`Userscripts` free open-source App Store extension on iOS/macOS), Firefox/Edge Android (`Violentmonkey`), or Desktop browsers.
3. **Local Cross-Domain Bridge** — The userscript uses `GM.getValue` / `GM.setValue` + `window.postMessage` to sync settings from the Hub and push real blocked Reels/Shorts counters back to the Hub without any external server.

## Development

```bash
npm install
npm run dev
```

## Verification

```bash
npm run typecheck
npm run lint
npm test
npm run build
```
