# Grynd screens — capture manifest

Every screen worth importing into Figma, the route it lives at, the data it needs,
and how to reach it in the running web app. Screenshots of each (seeded) are in
`screens/`. Dynamic-route ids below come from `grynd-figma-seed.json`.

**Viewport for capture:** 390 × 844 (iPhone 14/15). Set your browser window /
device toolbar to **390 px wide** before capturing so frames land at phone width.

## Core screens (12)

| # | Screen | File | Route | How to reach |
|---|--------|------|-------|--------------|
| 1 | Home / Workouts | `01-home.png` | `/` | Home tab |
| 2 | Splits list | `02-splits.png` | `/splits` | Splits tab |
| 3 | History | `03-history.png` | `/history` | History tab |
| 4 | Trends | `04-trends.png` | `/trends` | Trends tab |
| 5 | Settings | `05-settings.png` | `/settings` | Settings tab |
| 6 | Training Cycle | `06-cycle.png` | `/cycle` | Home ▸ cycle strip ▸ edit, or go to `/cycle` |
| 7 | Split editor | `07-split-editor.png` | `/splits/split-push` | Splits ▸ tap a split |
| 8 | Session detail | `08-session-detail.png` | `/history/sess-split-legs-1` | History ▸ *View session* |
| 9 | Exercise progress | `09-exercise-progress.png` | `/progress/exercise/ex-bench` | Split editor ▸ an exercise ▸ chart |
| 10 | Volume progress | `10-volume-progress.png` | `/progress/volume` | Trends ▸ *Volume* |
| 11 | Body-weight trend | `11-weight-trend.png` | `/trends/weight` | Trends ▸ *Body weight* |
| 12 | Active workout | `12-active-workout.png` | `/workout/split-push` | Home ▸ *Resume* (needs a workout in progress) |

## Sheet & overlay states (6)

These are where most components appear (inputs, pads, pickers). Open the sheet,
then capture. Same route as the base screen.

| # | State | File | Base route | Trigger |
|---|-------|------|------------|---------|
| 13 | Log-weight sheet | `13-sheet-log-weight.png` | `/trends/weight` | *Edit today* |
| 14 | Create-split sheet | `14-sheet-create-split.png` | `/splits` | *New split* (bottom button) |
| 15 | Sign-in sheet | `15-sheet-sign-in.png` | `/settings` | *Sign in* |
| 16 | Add-exercise form | `16-sheet-add-exercise.png` | `/splits/split-push` | *Add exercise* |
| 17 | Exercise overview | `17-sheet-exercise-overview.png` | `/workout/split-push` | header *N / N · View all* |
| 18 | Finish-workout sheet | `18-sheet-finish-workout.png` | `/workout/split-push` | *Finish* |

## Notes
- **Active workout** and the two workout sheets (17, 18) only exist while a
  workout is in progress. The seed includes one (Push Day, mid-workout). If you
  import the seed via Settings instead of the console snippet, the in-progress
  workout is cleared — start one from Home ▸ *Resume Push Day* / tap a split ▸
  log a set to get back into that state. The console snippet
  (`localStorage-seed.js`) restores it directly.
- **Create-split (14)** is a bottom button that the "workout in progress" banner
  can cover. Capture it before starting a workout, or dismiss the banner first.
- Dynamic ids if you change the seed: splits `split-push|pull|legs|upper`,
  most-recent session `sess-split-legs-1`, exercise `ex-bench` (also `ex-squat`,
  `ex-ohp`, … — see `grynd-figma-seed.json`).
