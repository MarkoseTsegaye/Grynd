import React from 'react';
import { Text, ActivityIndicator } from 'react-native';
import { PressableScale } from './PressableScale';
import { Icon, type IconName } from './Icon';
import { colors } from '../theme/colors';
import { textRoles } from '../theme/typography';
import { useHaptics } from '../hooks/useHaptics';

/**
 * Button weights.
 *
 * The app used full-saturation accent for everything that mattered a little:
 * "New split", "Sign in", "+ Edit today". On the Splits tab that made the
 * brightest, largest element on screen a button you press once a month, while
 * the splits themselves sat in dim grey cards above it.
 *
 * `primary` is now scarce on purpose — it belongs to the action a screen
 * exists for, which in Grynd is almost always logging. `secondary` carries the
 * accent in the label rather than the fill, so it still reads as *the* action
 * on its screen without shouting across the whole app.
 */
interface Props {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'tertiary' | 'danger';
  size?: 'md' | 'sm';
  /** Leading glyph. Tinted to match the variant's label. */
  icon?: IconName;
  /** Swaps the label for a spinner and blocks presses. */
  loading?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
  /**
   * Tap feedback. Defaults to `light` — or `warning` on `danger`, since the
   * press itself is the thing worth hesitating over. Pass `none` where the
   * handler fires its own, so a tap does not buzz twice.
   */
  haptic?: 'light' | 'impact' | 'warning' | 'none';
}

// `sm` was h-9 (36 pt), under Apple's 44 pt minimum — which matters more here
// than most apps, since these get pressed mid-set with chalk on your hands.
const SIZES = {
  md: { frame: 'px-6 py-4', label: textRoles.buttonLabel, icon: 20 },
  sm: { frame: 'px-4 h-tap', label: textRoles.buttonLabelSmall, icon: 16 },
} as const;

const VARIANTS = {
  /** Reserved for the action a screen exists for. */
  primary: { frame: 'bg-accent', text: 'text-surface-0', tint: 'surface-0' },
  /** The main action on a secondary surface — accent in the label, not the fill. */
  secondary: { frame: 'bg-surface-2', text: 'text-accent', tint: 'accent' },
  /** Neutral action with equal weight to its siblings. */
  ghost: { frame: 'bg-surface-2', text: 'text-text-primary', tint: 'text-primary' },
  /** Lowest weight — an aside, or the second of two choices. */
  tertiary: { frame: 'bg-transparent', text: 'text-accent', tint: 'accent' },
  danger: { frame: 'bg-danger', text: 'text-text-primary', tint: 'text-primary' },
} as const;

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  icon,
  loading,
  disabled,
  accessibilityLabel,
  haptic,
}: Props) {
  const v = VARIANTS[variant];
  const s = SIZES[size];
  const isBlocked = disabled || loading;
  const haptics = useHaptics();

  const feedback = haptic ?? (variant === 'danger' ? 'warning' : 'light');
  const handlePress = () => {
    if (feedback !== 'none') haptics[feedback]();
    onPress();
  };

  return (
    <PressableScale
      className={`flex-row items-center justify-center gap-2 rounded-control ${s.frame} ${v.frame} ${
        isBlocked ? 'opacity-40' : ''
      }`}
      onPress={handlePress}
      disabled={isBlocked}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!isBlocked, busy: !!loading }}
      accessibilityLabel={accessibilityLabel ?? label}
    >
      {loading ? (
        <ActivityIndicator color={colors[v.tint]} />
      ) : (
        <>
          {icon && <Icon name={icon} size={s.icon} color={v.tint} />}
          <Text className={`${v.text} ${s.label}`}>{label}</Text>
        </>
      )}
    </PressableScale>
  );
}
