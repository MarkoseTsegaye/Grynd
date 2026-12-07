/**
 * Spacing scale — 4 pt grid.
 *
 * Before this existed the app made 675 spacing decisions across 15 distinct
 * values, 102 of them off the grid (2/6/10/14 px). Tailwind's default scale is
 * still available, so nothing breaks; these are the values new code should use,
 * and the named `layout` entries below are what screens and sheets should
 * reach for rather than restating a number.
 *
 * `hair` is deliberately 2 px and deliberately named: it is the title → subtitle
 * gap that appeared 22 times as a bare `mt-0.5`, and it is the one value we keep
 * off the 4 pt grid because optically a 4 px gap there reads as a break.
 */
export const spacing = {
  none: 0,
  hair: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  '2xl': 24,
  '3xl': 32,
  '4xl': 40,
  '5xl': 64,
} as const;

export type SpacingKey = keyof typeof spacing;

/**
 * Named layout constants. These are the decisions, not just the numbers —
 * change `screenGutter` here and every screen moves together.
 */
export const layout = {
  /** Horizontal gutter for screen content. Previously written three ways in
   *  the same files: `px-5`, `mx-5` and `paddingHorizontal: 20`. */
  screenGutter: spacing.xl,
  /** Inner padding of a card or panel. */
  cardPadding: spacing.lg,
  /** Vertical gap between stacked cards. */
  cardGap: spacing.md,
  /** Vertical gap between rows inside a card. */
  rowGap: spacing.sm,
  /** Horizontal gutter inside a bottom sheet. */
  sheetGutter: spacing.xl,
  /** Bottom padding inside a bottom sheet, above the safe-area inset. */
  sheetBottom: spacing['3xl'],
  /** Bottom padding for a scroll view, so the last row clears the home
   *  indicator. Five screens hardcoded 32, which is below the 34 pt inset. */
  scrollBottom: spacing['4xl'],
  /** Apple's minimum touch target. Controls should not be built below this. */
  minTapTarget: 44,
} as const;
