# Grynd — Agent Instructions

## Stack

| Layer | Technology |
|---|---|
| Framework | Expo SDK 54 + React Native 0.81 |
| Navigation | Expo Router v6 (`app/`) |
| Styling | NativeWind v4 (Tailwind) |
| State | Zustand v5 |
| Animations | React Native Reanimated v4 |
| Language | TypeScript 5.9 |

**Always read Expo v54 docs before writing platform code:** https://docs.expo.dev/versions/v54.0.0/

## Orchestration

This project uses a `.squad/` multi-agent convention. Read:

- `.squad/charter.md` — mission and agreements
- `.squad/team.md` — agent roster
- `.squad/ceremonies.md` — gates and response modes

CLI orchestrator: `npm run orchestrate -- "your request"` (requires `CURSOR_API_KEY`).

## Quality gates

Run before claiming work is done:

```bash
npm run typecheck   # tsc --noEmit
npm run lint        # eslint src/ app/
npm run test        # vitest (orchestrator + shared lib tests)
```

## File conventions

| Area | Path | Notes |
|---|---|---|
| Screens | `app/` | Expo Router file-based routing |
| Features | `src/features/<name>/` | components, hooks, store, types |
| Shared UI | `src/shared/components/` | Button, Badge, ScreenHeader, etc. |
| Theme | `src/shared/theme/` | colors, typography |
| Storage | `src/storage/adapters/` | AsyncStorage persistence |
| Backup | `src/storage/backup/` | export/import/validate |

## Design system

Tokens live in `src/shared/theme/` and are the single source of truth —
`tailwind.config.ts` derives from them rather than restating values.

| File | Provides | Use it as |
|---|---|---|
| `colors.ts` | 11 colour tokens | `bg-surface-1`, `text-text-secondary` |
| `typography.ts` | 10 sizes, 34 semantic roles | `textRoles.cardTitle` — never a raw `text-sm` |
| `spacing.ts` | 4 pt scale + named `layout` | `px-gutter`, `p-card`, `mb-card-gap` |
| `radii.ts` | control 8 / card 12 / sheet 16 | `rounded-control`, `rounded-card` |
| `elevation.ts` | `shadow('floating' \| 'overlay')` | covers iOS, Android and web |
| `motion.ts` | durations, springs, `pressScale` | — |

**Never set `fontSize` inline.** The scale floors at 11 px (`text-3xs`); if a
size seems to be missing, add a rung rather than an override.

**Colour contrast:** `text-disabled` measures 1.5–1.8:1 and is for genuinely
disabled controls and decorative chrome only. Content and functional icons use
`text-secondary` (4.5–5.4:1) or better.

**Button weights:** `primary` is scarce — it belongs to the action a screen
exists for, which in Grynd is almost always logging. Use `secondary` (accent
label, muted fill) for a screen's main action, `ghost` for neutral siblings,
`tertiary` for asides.

**Tap targets:** 44 pt minimum (`layout.minTapTarget`, `h-tap`, `min-h-tap`).
`Chip` is a documented exception at 40.

## Shared primitives

`src/shared/components/` — reach for these before hand-rolling:
`ScreenHeader`, `Button`, `Chip`, `Badge`, `Icon`, `NumericInput`,
`EmptyState`, `Skeleton` / `SkeletonCard` / `SkeletonList`.

## Patterns

- **State:** Zustand stores in `src/features/*/store/`. Persist via storage adapters, not raw AsyncStorage in components.
- **Styling:** `className` via NativeWind. Bottom sheets need inline `style` — the
  `BottomSheetView → gesture-handler → react-native-web` chain drops `className` on web.
- **Headers:** Tab roots use `ScreenHeader` (handles the safe-area inset itself —
  do not add `paddingTop`). Stack-pushed screens use the `stackHeader` const in `app/_layout.tsx`.
- **Haptics:** `useHaptics()` — `light`, `impact` (medium), `success`. There is no
  `medium` or `heavy`; this doc claimed otherwise and calling them threw.
- **IDs:** `src/shared/lib/id.ts` for UUID generation.

## Anti-patterns

- Do not touch `.env`, `.env.*`, or credential files.
- Do not rewrite entire files for small fixes.
- Do not add dependencies without justification.
- Do not use outdated Expo APIs — check v54 docs.
- Do not skip tests for new pure functions or store logic.
- Do not hardcode a colour, spacing value, radius or font size — use the tokens.
- Do not hand-roll a button, chip, card, empty state or screen header; a shared
  primitive exists, and the ones that got hand-rolled anyway produced 8 distinct
  button heights and 7 radii.
- Do not swallow an error silently. 60% of catch blocks did, there are no
  `console.*` calls to fall back on, and five stores write an `error` field no
  screen reads.
- Do not persist before updating state. Every store action sets state first and
  awaits the write after, so the UI stays optimistic.

## Commit style

- Feature: `feat: description`
- Fix: `fix: description`
- Orchestrator auto-commits: `[orchestrator] <ticket title>`
