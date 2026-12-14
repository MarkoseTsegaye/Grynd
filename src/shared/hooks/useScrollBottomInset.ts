import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { layout } from '../theme/spacing';

/**
 * Bottom padding for a scroll view's content, so its last row clears the home
 * indicator rather than sitting under it.
 *
 * Five pushed screens hardcoded `paddingBottom: 32`, which is under the 34 pt
 * home-indicator inset on every Face ID iPhone — the last tappable row on
 * Body Weight landed beneath it. This is the measured inset plus the scroll
 * breathing room from the spacing tokens, so it holds on every device and on
 * the installed PWA, where the inset comes from env(safe-area-inset-bottom).
 */
export function useScrollBottomInset(): number {
  const insets = useSafeAreaInsets();
  return insets.bottom + layout.scrollBottom;
}
