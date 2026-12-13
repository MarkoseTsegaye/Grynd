import React from 'react';
import { Text } from 'react-native';
import { PressableScale } from './PressableScale';
import { textRoles } from '../theme/typography';
import { useHaptics } from '../hooks/useHaptics';

interface Props {
  label: string;
  selected: boolean;
  onPress: () => void;
  disabled?: boolean;
  accessibilityLabel?: string;
  /**
   * Which surface the chip sits on. Unselected chips need to be one step
   * lighter than their background to read as a control at all — on `page`
   * (surface-0) that is surface-1, inside a card (surface-1) it is surface-2.
   */
  tone?: 'page' | 'card';
}

/**
 * The one selectable-pill control. Before this the app had three
 * different treatments for "pick one of N" — range chips, a segmented
 * control, and disabled-able range pills — which read as three
 * different kinds of control for the same job.
 *
 * 40 px tall rather than 44: these sit in dense horizontal rows where
 * a 44 px pill crowds the content it filters, and they are always
 * adjacent to same-purpose siblings, so a mis-tap picks a neighbouring
 * filter rather than doing something destructive.
 */
export function Chip({
  label,
  selected,
  onPress,
  disabled,
  accessibilityLabel,
  tone = 'page',
}: Props) {
  const unselected = tone === 'card' ? 'bg-surface-2' : 'bg-surface-1';
  const { selection } = useHaptics();

  return (
    <PressableScale
      className={`rounded-control px-4 h-10 items-center justify-center ${
        selected ? 'bg-accent' : unselected
      } ${disabled ? 'opacity-40' : ''}`}
      // Picking one of N is exactly what selectionAsync is for, and putting it
      // here covers every filter and toggle in the app at once — before this,
      // none of the twelve fired anything.
      onPress={() => {
        selection();
        onPress();
      }}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ selected, disabled: !!disabled }}
      accessibilityLabel={accessibilityLabel ?? label}
    >
      <Text
        className={`${textRoles.toggleLabel} ${
          selected ? 'text-surface-0' : 'text-text-secondary'
        }`}
      >
        {label}
      </Text>
    </PressableScale>
  );
}
