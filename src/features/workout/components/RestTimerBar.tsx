import React, { useEffect } from 'react';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { duration } from '../../../shared/theme/motion';
import { View, Text, TouchableOpacity } from 'react-native';
import { Icon } from '../../../shared/components/Icon';
import { textRoles } from '../../../shared/theme/typography';
import type { RestTimerStatus } from '../hooks/useRestTimer';

function formatRemaining(ms: number): string {
  const totalSec = Math.ceil(ms / 1000);
  const minutes = Math.floor(totalSec / 60);
  const seconds = totalSec % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

/**
 * The fill used to be a plain width percentage recomputed by a once-a-second
 * interval, so it stepped in ~1% jumps rather than draining. Each tick now
 * tweens linearly over the second until the next one, which reads as a
 * continuous drain; adding time (+15s) jumps the value *up*, and that gets a
 * short ease instead so it does not crawl backwards for a full second.
 *
 * Layout only on the Animated.View — it gets no NativeWind interop — and the
 * tinted classes on the plain View inside it.
 */
function DrainingFill({ progress, running }: { progress: number; running: boolean }) {
  const fill = useSharedValue(progress);

  useEffect(() => {
    const draining = running && progress <= fill.value;
    fill.value = draining
      ? withTiming(progress, { duration: TICK_MS, easing: Easing.linear })
      : withTiming(progress, { duration: duration.base });
  }, [progress, running, fill]);

  const animated = useAnimatedStyle(() => ({ width: `${fill.value * 100}%` }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[{ position: 'absolute', left: 0, top: 0, bottom: 0 }, animated]}
    >
      <View className="flex-1 bg-accent/10 border-r border-accent/40" />
    </Animated.View>
  );
}

/** Matches useRestTimer's interval, so each tween ends as the next tick lands. */
const TICK_MS = 1000;

interface Props {
  status: RestTimerStatus;
  remainingMs: number;
  /** Remaining fraction (1 → 0) driving the background fill. */
  progress: number;
  onToggle: () => void;
  onAdjustPlus: () => void;
  onDismiss: () => void;
}

/**
 * Slim rest strip: 40px instead of the old ~100px card. The countdown drains
 * as a background fill so the time is readable peripherally, +15s stays one
 * tap, and the whole thing can be dismissed outright.
 */
export function RestTimerBar({
  status,
  remainingMs,
  progress,
  onToggle,
  onAdjustPlus,
  onDismiss,
}: Props) {
  const isComplete = status === 'complete';
  const isRunning = status === 'running';
  const displayTime = isComplete ? '0:00' : formatRemaining(remainingMs);

  return (
    <View
      className={`flex-row items-center rounded-lg overflow-hidden mb-2 ${isComplete ? 'bg-accent/15 border border-accent/40' : 'bg-surface-1'}`}
      style={{ height: 40 }}
    >
      {/* Countdown as a draining fill */}
      {!isComplete && <DrainingFill progress={progress} running={isRunning} />}

      <TouchableOpacity
        className="flex-row items-center gap-2 flex-1 h-full pl-3"
        onPress={onToggle}
        disabled={isComplete}
        accessibilityRole="button"
        accessibilityLabel={
          isComplete
            ? 'Rest complete'
            : `Rest ${displayTime} remaining, tap to ${isRunning ? 'pause' : 'resume'}`
        }
        activeOpacity={0.7}
      >
        <Icon name={isRunning ? 'timer-outline' : isComplete ? 'check-circle' : 'pause'} size={15} color="accent" />
        <Text className={`text-accent ${textRoles.metricBold}`}>{displayTime}</Text>
        <Text className={`${textRoles.caption} ${isComplete ? 'text-accent' : 'text-text-secondary'}`}>
          {isComplete ? 'rest done' : isRunning ? 'rest' : 'paused'}
        </Text>
      </TouchableOpacity>

      {!isComplete && (
        <TouchableOpacity
          className="bg-surface-2 rounded-md px-2 py-1 mr-1.5"
          onPress={onAdjustPlus}
          accessibilityRole="button"
          accessibilityLabel="Add 15 seconds to rest"
          activeOpacity={0.7}
        >
          <Text className={`text-text-secondary ${textRoles.caption}`} style={{ fontSize: 12 }}>
            +15s
          </Text>
        </TouchableOpacity>
      )}

      <TouchableOpacity
        className="h-full justify-center pr-3 pl-1"
        onPress={onDismiss}
        accessibilityRole="button"
        accessibilityLabel="Dismiss rest timer"
        hitSlop={8}
        activeOpacity={0.7}
      >
        <Icon name="close" size={16} color={isComplete ? 'accent' : 'text-secondary'} />
      </TouchableOpacity>
    </View>
  );
}
