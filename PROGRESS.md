# FocusLite Progress

## How to Run Locally

```bash
cd C:\Antigravity\1_Projects\FocusLite
npm install
npm run dev
```

## Verification Commands

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

## Completed (v1.0.0)

- Built local-first **FocusLite Hub** (React 19 + TypeScript + Tailwind CSS v4 + Vite):
  - Fast 15-second onboarding (name, daily doomscroll baseline, app selection) with zero passwords/backend.
  - Calm dark iOS-style Home dashboard with saved time calculation, focus streak, live intercepted Reels/Shorts counter, and quick launch cards for Instagram & YouTube.
  - Filters tab with per-app toggles for Instagram (`hideReels`, `allowSingleDirectReel`, `hideExplore`, `hideSuggested`, `directOnly`) and YouTube (`hideShorts`, `shortsAction` home/watch, `hideHomeFeed`, `hideComments`, `hideRelated`), plus 2.5-second hold-to-pause mindful friction.
  - Setup & Profile tab with live userscript connection status, 3-step guides for iPhone (Safari Userscripts), Android (Firefox/Edge), and Desktop, friend share button, JSON backup/restore, and reset.
  - Generated custom SVG and PNG icons (`public/icon.svg`, `public/apple-touch-icon.png`, `public/icon-512.png`).
- Built **FocusLite Shield** userscript (`public/focuslite.user.js`):
  - Instant `document-start` CSS injection and SPA navigation guards for Instagram and YouTube (mobile + desktop).
  - Single-DM-Reel scroll lock when watching a reel sent by a friend.
  - Bidirectional `GM.getValue`/`GM.setValue` + `window.postMessage` bridge syncing toggles and real block counts with FocusLite Hub.
- Added automated unit tests (14 tests across `stats`, `storage`, `bridge`, and `userscript` rule engine) and verified mobile 390x844 UI in browser QA.
- Configured GitHub Actions workflow (`.github/workflows/deploy.yml`) for automatic deployment to GitHub Pages.

## Next Steps (Optional v2)

- Verify live on user's physical iPhone Safari with the free `Userscripts` extension from App Store and tune any fresh Instagram/YouTube mobile DOM selectors if needed.
- Optional: add VK Clips / TikTok rules if requested.
- Optional v2: cloud account sync & friend leaderboard (Supabase or Cloudflare D1 free tier) if friends adopt it.
