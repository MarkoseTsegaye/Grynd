// Grynd — Figma import seed generator.
//
// Single source of truth for the demo dataset used to populate the app before
// capturing screens for Figma (see README.md). Running this file writes:
//   - grynd-figma-seed.json   → import via Settings ▸ Import data
//   - localStorage-seed.js    → paste-in alternative (also seeds the
//                               in-progress workout, which an import clears)
//
// `buildSeed()` is also imported by capture.mjs so the screenshots and the
// shipped seed never drift apart.
//
// Weights are stored internally in kilograms (LoggedSet.weightKg); body-weight
// entries are stored in pounds (WeightEntry.weightLbs). Dates are generated
// relative to "now" so the history and weight trend always look recent.

import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

// Storage keys — mirrored from src/storage/keys.ts. Kept inline so this file
// runs as plain ESM with no TypeScript/bundler step.
const K = {
  SPLITS: 'splits:all',
  EXERCISES: 'exercises:all',
  SESSIONS: 'sessions:all',
  ACTIVE_SESSION: 'sessions:active',
  WORKOUT_CYCLE: 'cycle:workout',
  WEIGHT_ENTRIES: 'weight:all',
  WEIGHT_UNIT: 'prefs:weightUnit',
  AUTO_ADVANCE_CYCLE: 'prefs:autoAdvanceCycle',
  DEFAULT_REST_SECONDS: 'prefs:defaultRestSeconds',
  HAS_SEEN_SWIPE_HINT: 'prefs:hasSeenSwipeHint',
  SPLITS_GESTURE_HINT_SEEN: 'prefs:splitsGestureHintSeen',
  PREFS_UPDATED_AT: 'prefs:updatedAt',
  CYCLE_UPDATED_AT: 'cycle:updatedAt',
  SIGN_IN_PROMPT_DISMISSED: 'auth:signInPromptDismissed',
};

const DAY = 86_400_000;
const MIN = 60_000;

// ── Exercises ────────────────────────────────────────────────────────────
// id, name, and optional attributes the UI keys off (plateLoaded, unilateral).
const EX = {
  bench: { id: 'ex-bench', name: 'Barbell Bench Press', plateLoaded: true },
  inclineDb: { id: 'ex-incline-db', name: 'Incline Dumbbell Press' },
  ohp: { id: 'ex-ohp', name: 'Overhead Press', plateLoaded: true },
  lateral: { id: 'ex-lateral', name: 'Lateral Raise' },
  pushdown: { id: 'ex-pushdown', name: 'Triceps Pushdown' },
  pulldown: { id: 'ex-pulldown', name: 'Lat Pulldown' },
  row: { id: 'ex-row', name: 'Barbell Row', plateLoaded: true },
  cableRow: { id: 'ex-cable-row', name: 'Seated Cable Row' },
  facePull: { id: 'ex-face-pull', name: 'Face Pull' },
  curl: { id: 'ex-curl', name: 'Dumbbell Curl', unilateral: true },
  squat: { id: 'ex-squat', name: 'Barbell Back Squat', plateLoaded: true },
  rdl: { id: 'ex-rdl', name: 'Romanian Deadlift', plateLoaded: true },
  legPress: { id: 'ex-leg-press', name: 'Leg Press', plateLoaded: true },
  legCurl: { id: 'ex-leg-curl', name: 'Seated Leg Curl' },
  calf: { id: 'ex-calf', name: 'Standing Calf Raise' },
};

function exercisesList(now) {
  return Object.values(EX).map((e) => ({
    id: e.id,
    name: e.name,
    ...(e.unilateral ? { unilateral: true } : {}),
    ...(e.plateLoaded ? { plateLoaded: true } : {}),
    updatedAt: now - 40 * DAY,
    deletedAt: null,
  }));
}

// ── Splits ───────────────────────────────────────────────────────────────
const SPLITS_DEF = [
  { id: 'split-push', name: 'Push Day', ex: [EX.bench, EX.ohp, EX.inclineDb, EX.lateral, EX.pushdown] },
  { id: 'split-pull', name: 'Pull Day', ex: [EX.pulldown, EX.row, EX.cableRow, EX.facePull, EX.curl] },
  { id: 'split-legs', name: 'Leg Day', ex: [EX.squat, EX.rdl, EX.legPress, EX.legCurl, EX.calf] },
  { id: 'split-upper', name: 'Upper Body', ex: [EX.bench, EX.row, EX.ohp, EX.pulldown, EX.curl] },
];

function splitsList(now) {
  return SPLITS_DEF.map((s, i) => ({
    id: s.id,
    name: s.name,
    exerciseIds: s.ex.map((e) => e.id),
    createdAt: now - (45 - i) * DAY,
    updatedAt: now - (45 - i) * DAY,
    deletedAt: null,
  }));
}

// ── Cycle ──────────────────────────────────────────────────────────────────
function cycle(now) {
  const days = [
    { id: 'cd-1', type: 'split', splitId: 'split-push' },
    { id: 'cd-2', type: 'split', splitId: 'split-pull' },
    { id: 'cd-3', type: 'split', splitId: 'split-legs' },
    { id: 'cd-4', type: 'rest' },
    { id: 'cd-5', type: 'split', splitId: 'split-push' },
    { id: 'cd-6', type: 'split', splitId: 'split-pull' },
    { id: 'cd-7', type: 'split', splitId: 'split-legs' },
    { id: 'cd-8', type: 'rest' },
  ];
  return {
    days,
    currentIndex: 0, // today = Push Day
    lastAdvancedAt: now - 1 * DAY,
    updatedAt: now - 1 * DAY,
  };
}

// ── Sessions (history) ───────────────────────────────────────────────────
// A plan per split: exercise → { base kg, reps, sets }. Progressive overload is
// applied by week so the trend charts slope upward.
const PLAN = {
  'split-push': [
    { ex: EX.bench, kg: 70, reps: 8, sets: 4 },
    { ex: EX.ohp, kg: 42.5, reps: 8, sets: 3 },
    { ex: EX.inclineDb, kg: 26, reps: 10, sets: 3 },
    { ex: EX.lateral, kg: 12, reps: 15, sets: 3 },
    { ex: EX.pushdown, kg: 30, reps: 12, sets: 3 },
  ],
  'split-pull': [
    { ex: EX.pulldown, kg: 60, reps: 10, sets: 4 },
    { ex: EX.row, kg: 70, reps: 8, sets: 4 },
    { ex: EX.cableRow, kg: 55, reps: 10, sets: 3 },
    { ex: EX.facePull, kg: 25, reps: 15, sets: 3 },
    { ex: EX.curl, kg: 14, reps: 12, sets: 3 },
  ],
  'split-legs': [
    { ex: EX.squat, kg: 100, reps: 6, sets: 4 },
    { ex: EX.rdl, kg: 90, reps: 8, sets: 3 },
    { ex: EX.legPress, kg: 160, reps: 10, sets: 3 },
    { ex: EX.legCurl, kg: 45, reps: 12, sets: 3 },
    { ex: EX.calf, kg: 80, reps: 15, sets: 4 },
  ],
};

function makeSets(entry, week, startMs) {
  // +2.5% load per week, small rep variance. Top set carries an RIR tag.
  const load = Math.round((entry.kg * (1 + week * 0.025)) * 2) / 2;
  const sets = [];
  for (let i = 0; i < entry.sets; i += 1) {
    const reps = Math.max(4, entry.reps - (i >= entry.sets - 1 ? 1 : 0));
    const set = {
      reps,
      weightKg: load,
      loggedAt: startMs + (i + 1) * 3 * MIN,
    };
    if (i === entry.sets - 1) set.effort = { toFailure: false, rir: 1 };
    sets.push(set);
  }
  return sets;
}

function sessionForSplit(splitId, dayOffset, week, now) {
  const def = SPLITS_DEF.find((s) => s.id === splitId);
  const startedAt = now - dayOffset * DAY + 18 * 60 * MIN; // ~6pm that day
  const exercises = PLAN[splitId].map((entry, idx) => {
    const sets = makeSets(entry, week, startedAt + idx * 12 * MIN);
    return {
      exerciseId: entry.ex.id,
      exerciseName: entry.ex.name,
      sets,
      firstLoggedAt: sets[0].loggedAt,
      ...(entry.ex.unilateral ? { unilateral: true } : {}),
      ...(entry.ex.plateLoaded ? { plateLoaded: true } : {}),
    };
  });
  const lastLogged = exercises.at(-1).sets.at(-1).loggedAt;
  const completedAt = lastLogged + 4 * MIN;
  return {
    id: `sess-${splitId}-${dayOffset}`,
    splitId,
    splitName: def.name,
    startedAt,
    completedAt,
    exercises,
    updatedAt: completedAt,
    deletedAt: null,
  };
}

function sessions(now) {
  // Four weeks, 3 sessions/week (Push, Pull, Legs), oldest → newest.
  // dayOffset counts back from today; week 0 is the oldest.
  const rows = [];
  const schedule = [
    // [dayOffset, splitId, week]
    [26, 'split-push', 0], [24, 'split-pull', 0], [22, 'split-legs', 0],
    [19, 'split-push', 1], [17, 'split-pull', 1], [15, 'split-legs', 1],
    [12, 'split-push', 2], [10, 'split-pull', 2], [8, 'split-legs', 2],
    [5, 'split-push', 3], [3, 'split-pull', 3], [1, 'split-legs', 3],
  ];
  for (const [off, id, wk] of schedule) rows.push(sessionForSplit(id, off, wk, now));
  // newest first, matching how the app stores/sorts
  return rows.sort((a, b) => b.completedAt - a.completedAt);
}

// Active (in-progress) workout — Push Day, started ~22 min ago, first exercise
// done, now on the second. Lives only in ACTIVE_SESSION (an import clears it).
function activeSession(now) {
  const startedAt = now - 22 * MIN;
  const benchSets = [
    { reps: 8, weightKg: 75, loggedAt: startedAt + 4 * MIN },
    { reps: 8, weightKg: 75, loggedAt: startedAt + 8 * MIN },
    { reps: 7, weightKg: 75, loggedAt: startedAt + 12 * MIN, effort: { toFailure: false, rir: 1 } },
  ];
  return {
    id: 'sess-active',
    splitId: 'split-push',
    splitName: 'Push Day',
    startedAt,
    completedAt: null,
    currentExerciseIndex: 1,
    exercises: [
      {
        exerciseId: EX.bench.id,
        exerciseName: EX.bench.name,
        sets: benchSets,
        firstLoggedAt: benchSets[0].loggedAt,
        plateLoaded: true,
      },
      {
        exerciseId: EX.ohp.id,
        exerciseName: EX.ohp.name,
        sets: [{ reps: 8, weightKg: 45, loggedAt: startedAt + 18 * MIN }],
        firstLoggedAt: startedAt + 18 * MIN,
        plateLoaded: true,
      },
    ],
    updatedAt: now,
    deletedAt: null,
  };
}

// ── Body-weight log ────────────────────────────────────────────────────────
function pad(n) {
  return String(n).padStart(2, '0');
}
function dateKey(ms) {
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
function weightEntries(now) {
  // ~30 days, roughly every other day, trending 182 → 178 lbs with noise.
  const entries = [];
  const start = 181.5;
  for (let off = 30; off >= 0; off -= 2) {
    const t = now - off * DAY + 7 * 60 * MIN; // morning weigh-in
    const progress = (30 - off) / 30;
    const noise = ((off * 37) % 10) / 10 - 0.5; // deterministic ±0.5
    const lbs = Math.round((start - progress * 3.5 + noise) * 10) / 10;
    entries.push({
      id: `wt-${off}`,
      dateKey: dateKey(t),
      loggedAt: t,
      weightLbs: lbs,
      updatedAt: t,
      deletedAt: null,
    });
  }
  return entries;
}

// ── Assemble ─────────────────────────────────────────────────────────────
export function buildSeed(now = Date.now()) {
  const backup = {
    version: 1,
    exportedAt: new Date(now).toISOString(),
    app: 'grynd',
    data: {
      splits: splitsList(now),
      exercises: exercisesList(now),
      sessions: sessions(now),
      cycle: cycle(now),
      prefs: { weightUnit: 'lbs', autoAdvanceCycle: true, defaultRestSeconds: 90 },
      weight: weightEntries(now),
    },
  };

  // Full localStorage map (AsyncStorage-on-web writes keys verbatim; prefs are
  // raw strings, everything else is JSON).
  const storage = {
    [K.SPLITS]: JSON.stringify(backup.data.splits),
    [K.EXERCISES]: JSON.stringify(backup.data.exercises),
    [K.SESSIONS]: JSON.stringify(backup.data.sessions),
    [K.ACTIVE_SESSION]: JSON.stringify(activeSession(now)),
    [K.WORKOUT_CYCLE]: JSON.stringify(backup.data.cycle),
    [K.WEIGHT_ENTRIES]: JSON.stringify(backup.data.weight),
    [K.WEIGHT_UNIT]: 'lbs',
    [K.AUTO_ADVANCE_CYCLE]: 'true',
    [K.DEFAULT_REST_SECONDS]: '90',
    [K.PREFS_UPDATED_AT]: String(now),
    [K.CYCLE_UPDATED_AT]: String(now - DAY),
    // Retire one-time hint chrome so screenshots are clean.
    [K.HAS_SEEN_SWIPE_HINT]: 'true',
    [K.SPLITS_GESTURE_HINT_SEEN]: 'true',
    [K.SIGN_IN_PROMPT_DISMISSED]: 'true',
  };

  return { backup, storage };
}

// ── CLI: write the shipped files ───────────────────────────────────────────
function main() {
  const here = dirname(fileURLToPath(import.meta.url));
  const { backup, storage } = buildSeed();

  writeFileSync(join(here, 'grynd-figma-seed.json'), JSON.stringify(backup, null, 2) + '\n');

  const snippet = `// Grynd demo seed — paste into the browser console on the running web app,
// then let it reload. Populates every screen, including the in-progress
// workout. Generated by make-seed.mjs; do not edit by hand.
(() => {
  const seed = ${JSON.stringify(storage, null, 2)};
  try {
    for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v);
    console.log('Grynd seed loaded —', Object.keys(seed).length, 'keys. Reloading…');
    location.reload();
  } catch (e) {
    console.error('Seed failed:', e);
  }
})();
`;
  writeFileSync(join(here, 'localStorage-seed.js'), snippet);
  console.log('Wrote grynd-figma-seed.json and localStorage-seed.js');
  console.log(
    `splits=${backup.data.splits.length} exercises=${backup.data.exercises.length} ` +
      `sessions=${backup.data.sessions.length} weight=${backup.data.weight.length}`,
  );
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main();
}
