import { formatWeight } from '../../../shared/lib/weight';
import type { LoggedExercise, LoggedSet, SetSide } from '../types';

/**
 * Picks which set from last session to copy numbers from when the lifter lands
 * on an exercise. Matches by position (set 1 seeds set 1, set 2 seeds set 2…)
 * and falls back to the last logged set once this session runs past what was
 * done before, so a 4th set still gets a sensible starting weight.
 */
export function selectPrefillSet(
  previous: LoggedExercise | null | undefined,
  nextSetIndex: number,
): LoggedSet | null {
  if (!previous || previous.sets.length === 0) return null;
  if (nextSetIndex < 0) return null;
  return previous.sets[nextSetIndex] ?? previous.sets[previous.sets.length - 1] ?? null;
}

export type PrefillForm = {
  repInput: string;
  weightMode: 'straight' | 'plates';
  weightInput: string;
  plates: Record<number, number>;
  setSide: SetSide;
};

/**
 * Turns a prior set into seed values for the log pad. Mirrors the weight/reps
 * half of the edit-a-set path but deliberately leaves effort, failure and notes
 * out — those are fresh judgements every set, not things to repeat blindly.
 */
export function prefillFormValues(set: LoggedSet, weightUnit: 'kg' | 'lbs'): PrefillForm {
  const hasPlates =
    !!set.plates &&
    Object.values(set.plates.perSide).some((count) => count > 0) &&
    set.plates.unit === weightUnit;

  if (hasPlates && set.plates) {
    return {
      repInput: String(set.reps),
      weightMode: 'plates',
      weightInput: '',
      plates: { ...set.plates.perSide },
      setSide: set.side === 'right' ? 'right' : 'left',
    };
  }

  return {
    repInput: String(set.reps),
    weightMode: 'straight',
    weightInput: formatWeight(set.weightKg, weightUnit),
    plates: {},
    setSide: set.side === 'right' ? 'right' : 'left',
  };
}
