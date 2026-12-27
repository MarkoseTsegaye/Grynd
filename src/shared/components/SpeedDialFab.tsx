import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { Icon, type IconName } from './Icon';
import { colors } from '../theme/colors';
import { duration, spring } from '../theme/motion';
import { textRoles } from '../theme/typography';
import { shadow } from '../theme/elevation';
import { useHaptics } from '../hooks/useHaptics';

interface Action {
  label: string;
  icon: IconName;
  onPress: () => void;
  /** How far up the action rises when the dial opens. */
  rise: number;
  /** Diagonal offset to the left; 0 keeps it straight above the button. */
  drift: number;
}

interface Props {
  /** Clearance above the bottom edge (tab bar + floating banner). */
  bottomInset: number;
  onStartWorkout: () => void;
  onLogWeight: () => void;
  /** Tailored per screen — "Start workout" on a training day, etc. */
  startLabel?: string;
}

const FAB_SIZE = 58;
const ACTION_SIZE = 48;

/**
 * The round "+" that owns the bottom-right of Home. Tapping it blooms two
 * labelled actions — start the next workout (straight up) and log body weight
 * (up and to the left) — over a dimmed backdrop that closes on an outside tap.
 *
 * Per the Reanimated interop rule, every moving piece is an `Animated.View`
 * with its visuals on a plain child; NativeWind classes never go on the
 * animated node.
 */
export function SpeedDialFab({
  bottomInset,
  onStartWorkout,
  onLogWeight,
  startLabel = 'Start workout',
}: Props) {
  const [open, setOpen] = useState(false);
  const progress = useSharedValue(0);
  const { impact, selection } = useHaptics();

  const actions: Action[] = [
    { label: startLabel, icon: 'play-circle-outline', onPress: onStartWorkout, rise: 74, drift: 0 },
    { label: 'Log body weight', icon: 'scale-bathroom', onPress: onLogWeight, rise: 138, drift: 62 },
  ];

  const setOpenState = (next: boolean) => {
    setOpen(next);
    progress.value = withSpring(next ? 1 : 0, spring.snappy);
  };

  const toggle = () => {
    impact();
    setOpenState(!open);
  };

  const runAction = (fn: () => void) => {
    selection();
    setOpen(false);
    progress.value = withTiming(0, { duration: duration.fast });
    fn();
  };

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: progress.value * 0.55,
  }));

  const plusStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${progress.value * 45}deg` }],
  }));

  return (
    <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
      <Animated.View
        pointerEvents={open ? 'auto' : 'none'}
        style={[StyleSheet.absoluteFill, { backgroundColor: '#000000' }, backdropStyle]}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={() => setOpenState(false)}
          accessibilityRole="button"
          accessibilityLabel="Close menu"
        />
      </Animated.View>

      <View
        pointerEvents="box-none"
        style={[styles.anchor, { bottom: bottomInset }]}
      >
        {actions.map((action) => (
          <SpeedDialAction
            key={action.label}
            action={action}
            progress={progress}
            open={open}
            onPress={() => runAction(action.onPress)}
          />
        ))}

        <Pressable
          onPress={toggle}
          accessibilityRole="button"
          accessibilityLabel={open ? 'Close quick actions' : 'Quick actions'}
          style={[styles.fab, shadow('floating')]}
        >
          <Animated.View style={plusStyle}>
            <Icon name="plus" size={30} color="surface-0" />
          </Animated.View>
        </Pressable>
      </View>
    </View>
  );
}

function SpeedDialAction({
  action,
  progress,
  open,
  onPress,
}: {
  action: Action;
  progress: { value: number };
  open: boolean;
  onPress: () => void;
}) {
  const style = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [
      { translateY: -action.rise * progress.value },
      { translateX: -action.drift * progress.value },
      { scale: 0.7 + progress.value * 0.3 },
    ],
  }));

  return (
    <Animated.View
      pointerEvents={open ? 'auto' : 'none'}
      style={[styles.actionWrap, style]}
    >
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={action.label}
        style={styles.actionRow}
      >
        <View style={styles.actionLabel}>
          <Text className={textRoles.bodySmall} style={{ color: colors['text-primary'] }}>
            {action.label}
          </Text>
        </View>
        <View style={styles.actionCircle}>
          <Icon name={action.icon} size={22} color="surface-0" />
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  anchor: {
    position: 'absolute',
    right: 20,
    width: FAB_SIZE,
    height: FAB_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fab: {
    width: FAB_SIZE,
    height: FAB_SIZE,
    borderRadius: FAB_SIZE / 2,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionWrap: {
    position: 'absolute',
    right: (FAB_SIZE - ACTION_SIZE) / 2,
    bottom: (FAB_SIZE - ACTION_SIZE) / 2,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  actionLabel: {
    marginRight: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: colors['surface-2'],
    ...shadow('floating'),
  },
  actionCircle: {
    width: ACTION_SIZE,
    height: ACTION_SIZE,
    borderRadius: ACTION_SIZE / 2,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow('floating'),
  },
});
