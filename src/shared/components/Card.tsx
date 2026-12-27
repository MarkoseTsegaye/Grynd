import React from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { PressableScale } from './PressableScale';
import { colors } from '../theme/colors';
import { radius } from '../theme/radii';
import { shadow } from '../theme/elevation';

interface Props {
  children: React.ReactNode;
  /**
   * `flat` — the default list/panel surface: the hairline outline with a
   * brighter top edge, no shadow. `raised` adds the floating shadow for hero
   * cards and docked surfaces that sit above the page.
   */
  variant?: 'flat' | 'raised';
  /** Makes the whole card a pressable target (adds the shared press-scale). */
  onPress?: () => void;
  /** Visual/layout extras — padding, margins, flex. */
  className?: string;
  /** Inline style escape hatch (e.g. an accent left edge). */
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

/**
 * The Slate surface. Depth comes from the surface ramp plus a 1px hairline
 * border whose top edge is brighter — light catching the card — rather than a
 * glow. The border lives in inline style, not className: NativeWind silently
 * drops `borderTopColor`/`borderTopWidth` (the same reason `SplitCard`'s accent
 * edge is inline), which would flatten the whole effect.
 */
export function Card({
  children,
  variant = 'flat',
  onPress,
  className,
  style,
  accessibilityLabel,
}: Props) {
  const surface: ViewStyle = {
    backgroundColor: colors['surface-1'],
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.hairline,
    borderTopColor: colors['hairline-strong'],
    ...(variant === 'raised' ? shadow('floating') : null),
  };

  if (onPress) {
    return (
      <PressableScale
        onPress={onPress}
        className={className}
        style={[surface, style]}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
      >
        {children}
      </PressableScale>
    );
  }

  return (
    <View className={className} style={[surface, style]} accessibilityLabel={accessibilityLabel}>
      {children}
    </View>
  );
}
