import React from 'react';
import { View, Text, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { textRoles } from '../theme/typography';
import { spacing } from '../theme/spacing';

/**
 * An installed PWA has a status bar but, depending on the browser, can report
 * `env(safe-area-inset-top)` as 0 — which is why the code this replaces kept a
 * hard 56 px floor on web. Trusting a 0 there would put the title under the
 * clock. A browser tab has no system chrome and needs no such floor, so the
 * floor is applied only in standalone display mode.
 */
function webInsetFloor(): number {
  if (Platform.OS !== 'web') return 0;
  if (typeof window === 'undefined' || !window.matchMedia) return 0;
  try {
    return window.matchMedia('(display-mode: standalone)').matches ? 44 : 0;
  } catch {
    return 0;
  }
}

interface Props {
  title: string;
  /** Trailing slot — a sync dot, a small action. Vertically centred on the title. */
  right?: React.ReactNode;
}

/**
 * The header for a tab root.
 *
 * This replaces a block that was copy-pasted into all five tab roots (six
 * times — `splits.tsx` has it twice, once per branch), each carrying the same
 * expression:
 *
 *   paddingTop: Platform.OS === 'web' ? Math.max(insets.top + 8, 56) : 56
 *
 * On native that discarded the measured inset in favour of a flat 56 pt. 56
 * clears a 47 pt status bar, but an iPhone 15/16 Pro reports 59–62, so the
 * title rode up into the Dynamic Island; an SE reports 20 and got a 36 pt gap
 * of nothing. It also could not track a future device.
 *
 * The inset is now honoured on every platform, with `spacing.sm` of breathing
 * room below it — which is what the system itself does — over a floor that only
 * engages where the reading cannot be trusted (see `webInsetFloor`).
 *
 * `AGENTS.md` has claimed this component existed for some time; it did not.
 */
export function ScreenHeader({ title, right }: Props) {
  const insets = useSafeAreaInsets();
  const top = Math.max(insets.top, webInsetFloor(), spacing.md) + spacing.sm;

  return (
    <View
      className="px-gutter pb-4 flex-row items-center justify-between"
      style={{ paddingTop: top }}
    >
      <Text
        className={`flex-1 text-text-primary ${textRoles.screenTitle}`}
        accessibilityRole="header"
        numberOfLines={1}
      >
        {title}
      </Text>
      {right}
    </View>
  );
}
