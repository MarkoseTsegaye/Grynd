import React from 'react';
import { View, Text } from 'react-native';
import { PressableScale } from '../../../shared/components/PressableScale';
import { Icon } from '../../../shared/components/Icon';
import { textRoles } from '../../../shared/theme/typography';
import { useHaptics } from '../../../shared/hooks/useHaptics';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'del'] as const;

/** Shared 3×4 numeric keypad. Emits '0'–'9', '.', or 'del'. */
export function NumberPad({
  onKey,
  disabledKeys = [],
}: {
  /** Return `false` when the key was rejected (e.g. the field is full). */
  onKey: (key: string) => boolean | void;
  /**
   * Keys that cannot apply in the current field. The decimal point used to
   * render and depress normally while entering reps, then silently do
   * nothing; it now reads as disabled instead.
   */
  disabledKeys?: readonly string[];
}) {
  // The most-pressed control in the app — 4 to 6 taps per set — and it had no
  // feedback at all. `selection` is the lightest tick available, which is what
  // a keypress wants; anything heavier becomes exhausting at this frequency.
  // A rejected key gets `warning` instead of the tick, so a full field does
  // not swallow digits silently.
  const { selection, warning } = useHaptics();

  return (
    <View className="flex-row flex-wrap gap-2">
      {KEYS.map((key) => {
        const isDisabled = disabledKeys.includes(key);
        return (
        <PressableScale
          key={key}
          // Width and flexGrow are row layout, so they sit on the outer
          // wrapper; a percentage on the inner Pressable would resolve against
          // the wrapper rather than the row.
          containerStyle={{ width: '31.5%', flexGrow: 1 }}
          className="bg-surface-1 rounded-control items-center justify-center"
          style={{ height: 48 }}
          disabled={isDisabled}
          onPress={() => {
            const accepted = onKey(key);
            if (accepted === false) warning();
            else selection();
          }}
          accessibilityRole="button"
          accessibilityState={{ disabled: isDisabled }}
          accessibilityLabel={key === 'del' ? 'Delete' : key === '.' ? 'Decimal point' : key}
        >
          {key === 'del' ? (
            <Icon name="backspace-outline" size={20} color="text-secondary" />
          ) : (
            <Text
              className={`${isDisabled ? 'text-text-disabled' : 'text-text-primary'} ${textRoles.metricLarge}`}
            >
              {key}
            </Text>
          )}
        </PressableScale>
        );
      })}
    </View>
  );
}

/** Append/erase a keypad digit against a string field. */
export function applyKey(
  current: string,
  key: string,
  opts: { decimal: boolean; maxLen: number },
): string {
  if (key === 'del') return current.slice(0, -1);
  if (key === '.') {
    if (!opts.decimal || current.includes('.')) return current;
    return current === '' ? '0.' : current + '.';
  }
  if (current.length >= opts.maxLen) return current;
  if (current === '0') return key; // replace a lone leading zero
  return current + key;
}
