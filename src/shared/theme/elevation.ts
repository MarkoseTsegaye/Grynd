import { Platform } from 'react-native';

/**
 * Elevation.
 *
 * The app had three shadows at three opacities and two offsets, and one of
 * them (`SyncErrorBanner`) set `shadowColor` without `elevation`, so it cast
 * no shadow at all on Android. Both platforms are covered here in one place.
 *
 * Depth in Grynd is carried mostly by the surface ramp (surface-0 → 1 → 2);
 * shadow is reserved for things that genuinely float *above* the page.
 */
type Elevation = {
  shadowColor: string;
  shadowOffset: { width: number; height: number };
  shadowOpacity: number;
  shadowRadius: number;
  elevation: number;
};

const make = (height: number, opacity: number, radius: number, android: number): Elevation => ({
  shadowColor: '#000000',
  shadowOffset: { width: 0, height },
  shadowOpacity: opacity,
  shadowRadius: radius,
  elevation: android,
});

export const elevation = {
  /** Floating bars and FABs that sit over scrolling content. */
  floating: make(2, 0.35, 8, 8),
  /** Modals, dialogs and anything over a backdrop. */
  overlay: make(4, 0.45, 16, 12),
} as const;

export type ElevationKey = keyof typeof elevation;

/**
 * Web needs `boxShadow` instead; react-native-web ignores `elevation` and
 * renders the iOS shadow props inconsistently across versions.
 */
export function shadow(key: ElevationKey) {
  const e = elevation[key];
  if (Platform.OS === 'web') {
    return {
      boxShadow: `0 ${e.shadowOffset.height}px ${e.shadowRadius * 2}px rgba(0,0,0,${e.shadowOpacity})`,
    } as const;
  }
  return e;
}
