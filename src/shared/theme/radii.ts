/**
 * Corner radii.
 *
 * The app used seven distinct radii across 133 declarations, with "card"
 * rendered at 8, 12 and 16 px — twice within a single scroll view on Trends.
 * This collapses that into a two-tier system:
 *
 *   controls (buttons, inputs, chips, small tiles) → 8
 *   containers (cards, panels, sheets)             → 12 / 16
 *
 * The split is what makes the hierarchy legible: a control sits *inside* a
 * container, so it should be the tighter corner.
 */
export const radii = {
  none: 0,
  sm: 6,
  md: 8,
  lg: 12,
  xl: 16,
  full: 9999,
} as const;

export type RadiusKey = keyof typeof radii;

export const radius = {
  /** Buttons, inputs, chips, segmented controls, icon tiles. */
  control: radii.md,
  /** Cards and raised panels. */
  card: radii.lg,
  /** Bottom sheets and large overlays. */
  sheet: radii.xl,
  /** Fully rounded — dots, badges, pills. */
  pill: radii.full,
} as const;
