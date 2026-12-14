# Grynd — Agent Instructions

## Stack

| Layer | Technology |
|---|---|
| Framework | Expo SDK 58 + React Native 0.88 |
| Navigation | Expo Router v58 (`app/`) |
| Styling | NativeWind v4 (Tailwind) |
| State | Zustand v5 |
| Animations | React Native Reanimated v4 + gesture-handler v3 |
| Language | TypeScript 5.9 |

**Always read Expo v58 docs before writing platform code:** https://docs.expo.dev/versions/v58.0.0/

Upgrade the SDK one major at a time (`npx expo install expo@~<N>.0.0 && npx expo
install --fix`), run the gates and build every platform at each step. `--fix`
does not manage `babel-preset-expo`; align it by hand (`npx expo install
babel-preset-expo@<its version in expo's deps>`) or the native bundle fails in
codegen.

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
`Chip` is a documented exception at 40. Grow the real box (`min-w-tap`,
`min-h-tap`, padding) rather than adding `hitSlop` — the PWA is a primary
target and `hitSlop` there is unverified.

## Shared primitives

`src/shared/components/` — reach for these before hand-rolling:
`ScreenHeader`, `Button`, `Chip`, `Badge`, `Icon`, `NumericInput`,
`EmptyState`, `Skeleton` / `SkeletonCard` / `SkeletonList`, `PressableScale`,
and the toast host (`ToastHost`, mounted once in `app/_layout.tsx`).

`Button`, `Chip` and the number pad already scale on press and fire haptics —
do not add either at the call site.

**Icons:** `Icon` takes a Material Community name and draws the mapped SF Symbol
on iOS (`expo-symbols`), Material elsewhere. Its `ICONS` table is the allow-list:
an unmapped name is a type error, and the `SFSymbol` type rejects a misspelled
symbol. It does not check which iOS version a symbol needs — the fallback covers
that at runtime. Add a row to `ICONS` to use a new icon.

## Patterns

- **State:** Zustand stores in `src/features/*/store/`. Persist via storage adapters, not raw AsyncStorage in components.
- **Writes stay optimistic.** Store actions set state, then await the write.
  Callers fire user feedback (haptic, field reset, timers) on the tap, not after
  the `await` — see `useWorkout.handleConfirmSet`.
- **Failures are surfaced, not swallowed:** `showToast(message, { tone: 'error' })`
  from `src/shared/store/toastStore.ts` works from stores and hooks as well as components.
- **Styling:** `className` via NativeWind. Two places it is silently dropped:
  - bottom sheets on web — the `BottomSheetView → gesture-handler → react-native-web`
    chain loses it; use inline `style`.
  - **Reanimated's `Animated.View`** — it gets no NativeWind interop. Put motion and
    layout on the `Animated.View` and every visual class on a plain `View` (or
    `Pressable`) inside it. Getting this wrong renders a transparent, unpadded box.
- **Headers:** Tab roots use `ScreenHeader` (handles the safe-area inset itself —
  do not add `paddingTop`). Stack-pushed screens use the `stackHeader` const in `app/_layout.tsx`.
- **Haptics:** `useHaptics()`, ordered by weight — `selection` (keypress, toggle),
  `light`, `impact` (medium; a logged set), `heavy` (a new personal best),
  `success` (workout finished, rest over), `warning` (destructive or rejected input).
  There is no `medium`; use `impact`.
- **List animation:** key rows by something stable — not the index — or a removal
  remounts every row after it and replays their entrances. See `stableSetKeys`.
- **Bottom insets:** on iOS the tab bar floats (blurred, `TAB_BAR_FLOATS`), so a
  tab screen's scroll content adds `useTabBarInset()` to its bottom padding.
  Pushed screens use `useScrollBottomInset()` (home indicator + `layout.scrollBottom`)
  — never a hardcoded `paddingBottom: 32`, which sits under the 34 pt indicator.
- **IDs:** `src/shared/lib/id.ts` for UUID generation.
- **Navigation hooks:** Expo Router vendors React Navigation, so there is no
  `@react-navigation/*` dependency. Import `useFocusEffect` from `expo-router`,
  `usePreventRemove` from `expo-router/react-navigation`, and
  `useBottomTabBarHeight` from `expo-router/tabs`.
- **Swipe to delete:** the default export of
  `react-native-gesture-handler/ReanimatedSwipeable` (gesture-handler v3 dropped
  the old `Swipeable`). Ref type is `SwipeableMethods`.
- **Component refs:** RN 0.88 ships `ScrollView`, `TextInput` etc. as function
  components, so type a ref with `React.ComponentRef<typeof TextInput>`, not the
  component itself.
- **Custom web shell:** `app/+html.tsx` must render `headNodes` and `bodyNodes`
  from `useServerDocumentContext()`; the router streams the bundle scripts
  through there, and a shell that drops them ships a page that never hydrates.

## App config, assets and builds

- `app.config.ts` is the only app config — there is no `app.json`. Bundle ID and
  package are `com.mtsegaye.grynd`. Keep the `workout-logger` scheme: Supabase
  email links redirect to `workout-logger://auth-callback`.
- Icons and the splash mark are generated: edit `design/assets/mark.png` or
  `scripts/generate-icons.sh` and re-run it (ImageMagick). Do not hand-edit the
  PNGs in `assets/` or `public/`.
- Launch: `expo-splash-screen` holds the native splash until fonts load; the
  font gate in `app/_layout.tsx` renders `LaunchMark`, which matches it.
- EAS: `eas.json` has `preview` and `production` profiles. `EXPO_PUBLIC_SUPABASE_URL`
  and `EXPO_PUBLIC_SUPABASE_ANON_KEY` must exist as EAS environment variables;
  local or Vercel env does not reach a cloud build, and without them sync is off.
- Before removing a dependency, bundle every platform (`npx expo export -p ios
  -p android` and `npm run build:web`). The quality gates do not bundle, and a
  library can need a package as a peer (`@shopify/flash-list` via the date picker).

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
