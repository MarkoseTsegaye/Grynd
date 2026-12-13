import { useMemo } from 'react';
import * as Haptics from 'expo-haptics';

/**
 * Haptic vocabulary.
 *
 * The app fired haptics on 15 of 123 press handlers, and 11 of those 15 were
 * the same Medium impact — logging a set, leaving a workout, deleting a split
 * and swiping between exercises all felt identical. The number pad, the most
 * pressed control in the app, had none at all.
 *
 * These are ordered by weight so the feel maps to consequence:
 *
 *   selection  a keypress or a toggle — the lightest tick the OS has
 *   light      a minor, reversible action
 *   impact     the default confirm; a logged set
 *   heavy      something genuinely notable; a new personal best
 *   success    a completed sequence — a finished workout, rest over
 *   warning    a destructive confirm
 *
 * Memoised because the previous version returned fresh function identities on
 * every render, which quietly broke memoisation in every consumer that put
 * them in a dependency array.
 */
export function useHaptics() {
  return useMemo(
    () => ({
      selection: () => Haptics.selectionAsync(),
      light: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light),
      impact: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium),
      heavy: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy),
      success: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
      warning: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning),
    }),
    [],
  );
}
