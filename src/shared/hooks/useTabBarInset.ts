import { Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBottomTabBarHeight } from 'expo-router/tabs';
import { webTabBarInset } from '../theme/tabBar';

/**
 * On iOS the tab bar is translucent and floats over the screen (see
 * app/(tabs)/_layout.tsx), the way iOS's own tab bars do: content scrolls
 * beneath it and shows through the blur. Elsewhere it stays an opaque bar that
 * takes up its own space — the web bar in particular, whose bottom-inset
 * handling has a long bug history in the installed PWA.
 */
export const TAB_BAR_FLOATS = Platform.OS === 'ios';

/**
 * Extra bottom padding a tab screen's scroll content needs so its last row
 * can scroll clear of a floating tab bar. Zero wherever the bar does not
 * float, so web and Android layouts are unchanged.
 *
 * Must be called from a screen inside the tab navigator, and — like any hook —
 * before that screen's early returns.
 */
export function useTabBarInset(): number {
  const insets = useSafeAreaInsets();
  const height = useBottomTabBarHeight();
  // Web: the pill floats absolutely (app/(tabs)/_layout.tsx), so React
  // Navigation reserves no space — scroll content must pad by the pill's
  // occupied height itself. iOS floats too; Android's opaque bar reserves its
  // own space, so no extra padding.
  if (Platform.OS === 'web') return webTabBarInset(insets.bottom);
  return TAB_BAR_FLOATS ? height : 0;
}
