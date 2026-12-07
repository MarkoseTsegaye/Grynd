/**
 * Motion tokens.
 *
 * Reanimated is a dependency that, before this, was imported in exactly one
 * file. These are the durations and curves new motion should use so the app
 * moves at one speed rather than per-component guesses.
 *
 * The spring values in `snappy` are lifted from `swipeMotion.ts`, which is the
 * one piece of motion in the app that already feels right — so it becomes the
 * reference rather than an outlier.
 */
export const duration = {
  /** Press feedback, tiny state flips. */
  fast: 120,
  /** The default: entrances, exits, layout shifts. */
  base: 200,
  /** Larger surfaces — sheets, full-width transitions. */
  slow: 320,
} as const;

export const spring = {
  /** Gesture cancel / snap-back. Matches the exercise carousel. */
  snappy: { damping: 22, stiffness: 380, mass: 0.8 },
  /** Layout settling where overshoot would read as sloppy. */
  gentle: { damping: 28, stiffness: 220, mass: 1 },
} as const;

/** Scale a pressable shrinks to while held. Subtle on purpose: at 390 pt wide
 *  anything below ~0.96 reads as the button wobbling rather than depressing. */
export const pressScale = 0.97;

export type DurationKey = keyof typeof duration;
export type SpringKey = keyof typeof spring;
