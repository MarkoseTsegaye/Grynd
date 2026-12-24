// Grynd — screen capture for the Figma import kit.
//
// Serves the web export, seeds localStorage with the demo dataset (so screens
// are populated instead of empty), visits every route + key sheet state, and
// writes a PNG per screen into ./screens at an iPhone-sized viewport.
//
// Usage:
//   npm run build:web                       # produces ../../dist
//   npx serve -s ../../dist -l 8099 &       # SPA mode so deep links resolve
//   node capture.mjs                        # writes ./screens/*.png
//
// The screenshots double as a visual checklist and as reference images you can
// drop into Figma beside the frames you import with html.to.design.

import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { buildSeed } from './make-seed.mjs';

// Resolve playwright via CJS so this runs whether it's installed locally
// (`npm i -D playwright`) or provided globally by the environment.
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const BASE = process.env.BASE_URL ?? 'http://localhost:8099';
const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, 'screens');

// iPhone 14/15 logical size. deviceScaleFactor 2 → crisp @2x PNGs.
const VIEWPORT = { width: 390, height: 844 };
const SCALE = 2;

const { storage } = buildSeed();

// Concrete ids from the seed, for the dynamic routes.
const IDS = {
  split: 'split-push',
  session: 'sess-split-legs-1', // most recent completed (5 exercises)
  exercise: 'ex-bench', // appears across many sessions → a full chart
};

// name, path, and an optional action(page) that opens a sheet/overlay after the
// base route has loaded. Actions are best-effort: if the trigger can't be found
// the screen is skipped with a warning rather than failing the run.
const SCREENS = [
  { name: '01-home', path: '/' },
  { name: '02-splits', path: '/splits' },
  { name: '03-history', path: '/history' },
  { name: '04-trends', path: '/trends' },
  { name: '05-settings', path: '/settings' },
  { name: '06-cycle', path: '/cycle' },
  { name: '07-split-editor', path: `/splits/${IDS.split}` },
  { name: '08-session-detail', path: `/history/${IDS.session}` },
  { name: '09-exercise-progress', path: `/progress/exercise/${IDS.exercise}` },
  { name: '10-volume-progress', path: '/progress/volume' },
  { name: '11-weight-trend', path: '/trends/weight' },
  { name: '12-active-workout', path: `/workout/${IDS.split}` },

  // Sheet / overlay states — same route, a trigger tapped. Best-effort.
  {
    name: '13-sheet-log-weight',
    path: '/trends/weight',
    action: (p) => tap(p, ['Edit today', 'Log weight', 'Add weight', 'Add entry']),
  },
  {
    name: '14-sheet-create-split',
    path: '/splits',
    // The "New split" button sits at the bottom, under the in-progress-workout
    // banner; capture this one without the active session so nothing covers it.
    noActive: true,
    action: (p) => tap(p, ['Create new split', 'New split', 'Create split']),
  },
  {
    name: '15-sheet-sign-in',
    path: '/settings',
    action: (p) => tap(p, ['Sign in', 'Sign In', 'Sign in to sync', 'Log in']),
  },
  {
    name: '16-sheet-add-exercise',
    path: `/splits/${IDS.split}`,
    action: (p) => tap(p, ['Add exercise', 'Add Exercise', 'Add']),
  },
  {
    name: '17-sheet-exercise-overview',
    path: `/workout/${IDS.split}`,
    action: (p) => tap(p, ['View all exercises', 'View all', 'Overview', 'Exercise overview']),
  },
  {
    name: '18-sheet-finish-workout',
    path: `/workout/${IDS.split}`,
    action: (p) => tap(p, ['Finish', 'Finish workout', 'Finish Workout', 'End workout']),
  },
];

async function tap(page, labels) {
  for (const label of labels) {
    // aria-label (RN accessibilityLabel) first, then visible text.
    const byAria = page.locator(`[aria-label="${label}"]`).first();
    if (await byAria.count()) {
      await byAria.click({ timeout: 1500 }).catch(() => {});
      return true;
    }
    const byText = page.getByText(label, { exact: true }).first();
    if (await byText.count()) {
      await byText.click({ timeout: 1500 }).catch(() => {});
      return true;
    }
  }
  return false;
}

async function settle(page) {
  await page.waitForLoadState('networkidle').catch(() => {});
  await page.evaluate(() => document.fonts?.ready).catch(() => {});
  await page.waitForTimeout(700); // entrance animations + chart draw
}

async function run() {
  const browser = await chromium.launch({
    // On the user's machine, omit this and Playwright uses its own Chromium
    // (`npx playwright install chromium`). PW_CHROMIUM points at a prebuilt one.
    executablePath: process.env.PW_CHROMIUM || undefined,
    args: ['--no-sandbox'],
  });
  const seedScript = (seed) => {
    try {
      for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v);
    } catch {
      /* private mode / blocked storage — screens will just look empty */
    }
  };

  // Full seed (with the in-progress workout) and a variant without it, for
  // screens whose trigger sits behind the in-progress-workout banner.
  const storageNoActive = { ...storage };
  delete storageNoActive['sessions:active'];

  const context = await browser.newContext({ viewport: VIEWPORT, deviceScaleFactor: SCALE });
  await context.addInitScript(seedScript, storage);
  const page = await context.newPage();

  const contextNoActive = await browser.newContext({ viewport: VIEWPORT, deviceScaleFactor: SCALE });
  await contextNoActive.addInitScript(seedScript, storageNoActive);
  const pageNoActive = await contextNoActive.newPage();

  const results = [];

  for (const screen of SCREENS) {
    const p = screen.noActive ? pageNoActive : page;
    try {
      await p.goto(BASE + screen.path, { waitUntil: 'domcontentloaded', timeout: 20000 });
      await settle(p);
      if (screen.action) {
        const opened = await screen.action(p);
        if (!opened) {
          results.push(`SKIP  ${screen.name} (trigger not found)`);
          continue;
        }
        await p.waitForTimeout(650); // sheet slide-in
      }
      const file = join(OUT, `${screen.name}.png`);
      await p.screenshot({ path: file });
      results.push(`OK    ${screen.name}`);
    } catch (err) {
      results.push(`FAIL  ${screen.name}: ${String(err).split('\n')[0]}`);
    }
  }

  await browser.close();
  console.log(results.join('\n'));
  const failed = results.filter((r) => r.startsWith('FAIL'));
  if (failed.length) process.exitCode = 1;
}

run();
