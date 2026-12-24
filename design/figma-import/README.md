# Grynd → Figma screen-import kit

Get Grynd's real screens into Figma as **editable frames**, using the free
[html.to.design](https://www.figma.com/community/plugin/1159123024924461424)
plugin. Nothing here authors a Figma file directly — Figma files can only be
built inside Figma — so this kit's job is to get the running app into a
realistic, fully-populated state and hand you everything the plugin needs.

## What's in here

| File | What it is |
|------|------------|
| `grynd-figma-seed.json` | Realistic demo data (4 splits, 12 sessions, body-weight log, a cycle). Import via **Settings ▸ Import data**. |
| `localStorage-seed.js` | Same data as a browser-console snippet. Also restores the **in-progress workout** (an import clears it). |
| `screens/*.png` | Every screen + sheet, seeded, at iPhone 390×844 @2×. A visual checklist, and reference images you can drop into Figma. |
| `routes.md` | Each screen → route → how to reach it. Work down this list while capturing. |
| `capture.mjs` | The Playwright script that produced `screens/`. Re-run it to regenerate shots as the UI changes. |
| `make-seed.mjs` | Generates `grynd-figma-seed.json` + `localStorage-seed.js`. Edit here if you want different demo data. |

## Why the browser **extension**, not URL import

Grynd is a client-rendered PWA — every screen's content lives in the browser's
`localStorage`, not in the HTML the server returns. html.to.design's *URL* import
fetches a cold page server-side, so it would import empty screens. The
**html.to.design companion browser extension** captures the *current tab's* live,
already-rendered DOM — which is what you want. Use the extension.

## Steps

### 1. Run the app with data (on your computer)

```bash
git checkout claude/code-review-optimize-4fcpzy
npm install
npm run build:web           # outputs ./dist
npx serve -s dist -l 8099   # -s = SPA mode, so deep links like /workout/... resolve
```

Open <http://localhost:8099>. (Or `npm run start` and press `w` for the dev web
server — either works.)

### 2. Seed it

**Easiest:** Settings ▸ **Import data** ▸ choose `grynd-figma-seed.json`. Every
screen is now populated.

**To also get the in-progress workout** (for the active-workout + its sheets):
open the browser console on the running app, paste the contents of
`localStorage-seed.js`, and let it reload. This seeds everything *including* the
active workout, which the file import deliberately clears.

### 3. Set up Figma

1. In Figma, install the **html.to.design** plugin (Community).
2. Install its **companion browser extension** (the plugin links to it; it's how
   you capture a live tab).
3. Install the fonts so text doesn't get substituted:
   **Inter** and **JetBrains Mono** (both free on Google Fonts; install locally
   or add to your Figma org fonts).

### 4. Capture each screen

1. Set your browser window to **390 px wide** (or use the device toolbar at
   390 × 844) so frames import at phone size.
2. For each row in `routes.md`: navigate there, open the sheet if the row is a
   sheet state, then click the **html.to.design extension** to capture the tab.
3. The capture opens in / sends to the html.to.design plugin in Figma as
   editable layers. Drop each onto your canvas.

Work from `routes.md` top to bottom — 12 core screens, then the 6 sheet states.
The matching `screens/*.png` tells you what each should look like once seeded.

### Tips
- html.to.design's **free tier caps imports per day** — if you hit the limit,
  finish the rest the next day. The 12 core screens usually fit in one session.
- Capture **create-split** before starting a workout (the in-progress banner can
  cover its button).
- Re-generate the screenshots any time: `node capture.mjs` (see its header for
  the one-time `serve` + optional `PW_CHROMIUM` setup).

## Regenerating

```bash
# new demo data:
node make-seed.mjs            # rewrites grynd-figma-seed.json + localStorage-seed.js

# new screenshots:
npm run build:web
npx serve -s dist -l 8099 &
node capture.mjs              # needs playwright: npm i -D playwright && npx playwright install chromium
```

`make-seed.mjs` is the single source of truth — `capture.mjs` imports it, so the
screenshots and the shipped seed can't drift apart.
