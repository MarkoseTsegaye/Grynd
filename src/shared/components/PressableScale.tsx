import React from 'react';
import {
  Pressable,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
} from 'react-native-reanimated';
import { duration, pressScale, spring } from '../theme/motion';

interface Props extends Omit<PressableProps, 'style' | 'children'> {
  children: React.ReactNode;
  /** Visual classes — applied to the Pressable, where NativeWind works. */
  className?: string;
  /** Inline visual style on the Pressable (e.g. a fixed height). */
  style?: StyleProp<ViewStyle>;
  /**
   * Layout style on the outer animated wrapper — percentage widths, flex,
   * margins. It has to live outside, or a `width: '31.5%'` would resolve
   * against the wrapper instead of the row.
   */
  containerStyle?: StyleProp<ViewStyle>;
  /** How far to shrink while held. Defaults to the motion token. */
  scaleTo?: number;
}

/**
 * A pressable that physically depresses.
 *
 * The app had 94 TouchableOpacity and no scale-on-press anywhere, so every
 * control in it answered a touch with the same flat opacity fade, at three
 * unprincipled values (0.6, 0.7, 0.8).
 *
 * Structure matters here and is easy to get wrong: Reanimated's Animated.View
 * receives no NativeWind interop, so classes on it are silently dropped. The
 * animated wrapper therefore carries only motion and inline layout; every
 * visual class goes on the Pressable inside it.
 *
 * Press-in eases down quickly; release springs back with the same curve as the
 * exercise carousel, the one piece of motion that already felt right.
 */
export function PressableScale({
  children,
  className,
  style,
  containerStyle,
  scaleTo = pressScale,
  disabled,
  onPressIn,
  onPressOut,
  ...rest
}: Props) {
  const pressed = useSharedValue(0);

  const animated = useAnimatedStyle(() => ({
    transform: [{ scale: 1 - (1 - scaleTo) * pressed.value }],
    opacity: 1 - 0.15 * pressed.value,
  }));

  return (
    <Animated.View style={[containerStyle, animated]}>
      <Pressable
        {...rest}
        disabled={disabled}
        className={className}
        style={style}
        onPressIn={(e) => {
          if (!disabled) pressed.value = withTiming(1, { duration: duration.fast });
          onPressIn?.(e);
        }}
        onPressOut={(e) => {
          pressed.value = withSpring(0, spring.snappy);
          onPressOut?.(e);
        }}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
}
