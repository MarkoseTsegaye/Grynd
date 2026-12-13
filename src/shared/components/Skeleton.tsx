import React, { useEffect } from 'react';
import { View, type DimensionValue } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSequence,
} from 'react-native-reanimated';
import { radius } from '../theme/radii';
import { colors } from '../theme/colors';
import { duration } from '../theme/motion';
import { layout } from '../theme/spacing';

interface Props {
  width?: DimensionValue;
  height?: number;
  /** Defaults to the control radius; pass `radius.card` for block placeholders. */
  borderRadius?: number;
}

/**
 * A pulsing placeholder.
 *
 * Eight of the app's eleven screens rendered a bare `<View>` while loading, and
 * three showed the literal string "Loading...". Both read as a stall rather
 * than as progress. A skeleton keeps the layout stable, so content does not
 * jump into place when it lands.
 */
export function Skeleton({ width = "100%", height = 16, borderRadius }: Props) {
  const opacity = useSharedValue(0.5);

  useEffect(() => {
    opacity.value = withRepeat(
      withSequence(
        withTiming(1, { duration: duration.slow * 2 }),
        withTiming(0.5, { duration: duration.slow * 2 }),
      ),
      -1,
      false,
    );
  }, [opacity]);

  const style = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      // Inline, not className: Reanimated's Animated.View gets no NativeWind
      // interop, so a bg-surface-2 class here rendered nothing at all.
      style={[
        {
          width,
          height,
          borderRadius: borderRadius ?? radius.control,
          backgroundColor: colors['surface-2'],
        },
        style,
      ]}
    />
  );
}

/** A card-shaped placeholder: title line, subtitle line, aligned to a real card. */
export function SkeletonCard({ lines = 2 }: { lines?: number }) {
  return (
    <View
      className="bg-surface-1 rounded-card mb-card-gap"
      style={{ padding: layout.cardPadding }}
    >
      <Skeleton width="55%" height={18} />
      {Array.from({ length: lines - 1 }, (_, i) => (
        <View key={i} className="mt-2">
          <Skeleton width={i === lines - 2 ? '35%' : '80%'} height={13} />
        </View>
      ))}
    </View>
  );
}

/** The standard screen-level loading body: a header line and a few cards. */
export function SkeletonList({ count = 3 }: { count?: number }) {
  return (
    <View className="px-gutter">
      <Skeleton width="30%" height={13} />
      <View className="mt-4">
        {Array.from({ length: count }, (_, i) => (
          <SkeletonCard key={i} />
        ))}
      </View>
    </View>
  );
}
