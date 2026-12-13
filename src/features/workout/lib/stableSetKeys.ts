import type { LoggedSet } from '../types';

/**
 * React keys for a list of sets that survive a sibling being removed.
 *
 * Rows used to be keyed `${loggedAt}-${index}`. Harmless while nothing
 * animated, but once rows have enter/exit motion, deleting set 1 changes the
 * key of every row after it — React remounts them all and each replays its
 * entrance, so one delete makes the whole table flicker.
 *
 * `loggedAt` is stable for a set's lifetime (edits preserve it). Two sets can
 * only share a timestamp through an import or a clock oddity, so the
 * occurrence count disambiguates those without depending on position.
 */
export function stableSetKeys(sets: Pick<LoggedSet, 'loggedAt'>[], prefix = ''): string[] {
  const seen = new Map<number, number>();
  return sets.map((set) => {
    const n = seen.get(set.loggedAt) ?? 0;
    seen.set(set.loggedAt, n + 1);
    return `${prefix}${set.loggedAt}#${n}`;
  });
}
