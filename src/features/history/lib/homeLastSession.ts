import { formatWeight } from '../../../shared/lib/weight';
import type { LoggedSet, WorkoutSession } from '../../workout/types';
import { pickTopSet } from './exerciseLine';

/** Most recent completed session for a split, as the whole row, or null. */
export function findLastSessionForSplit(
  sessions: WorkoutSession[],
  splitId: string,
): WorkoutSession | null {
  let best: WorkoutSession | null = null;
  for (const session of sessions) {
    if (session.splitId !== splitId) continue;
    if (session.completedAt === null || session.completedAt === undefined) continue;
    if (best === null || session.completedAt > best.completedAt!) best = session;
  }
  return best;
}

/** `"165×8"`, or `"BW×8"` for an unloaded set. */
export function summarizeTopSetLine(set: LoggedSet, unit: 'kg' | 'lbs'): string {
  if (set.weightKg === 0) return `BW×${set.reps}`;
  return `${formatWeight(set.weightKg, unit)}×${set.reps}`;
}

export interface HomeLastExercise {
  exerciseId: string;
  name: string;
  /** Top set of that exercise last time, e.g. `"165×8"`. */
  summary: string;
}

export interface HomeLastSession {
  completedAt: number;
  exercises: HomeLastExercise[];
}

/**
 * The "last time" glance for today's split on Home: the top set of each
 * exercise from the most recent completed session of that split. Returns null
 * when the split has never been finished or that session logged nothing, so the
 * card can omit the block entirely.
 */
export function buildHomeLastSession(
  sessions: WorkoutSession[],
  splitId: string,
  unit: 'kg' | 'lbs',
): HomeLastSession | null {
  const session = findLastSessionForSplit(sessions, splitId);
  if (!session || session.completedAt === null || session.completedAt === undefined) {
    return null;
  }

  const exercises: HomeLastExercise[] = [];
  for (const exercise of session.exercises) {
    const top = pickTopSet(exercise.sets);
    if (top === null) continue;
    exercises.push({
      exerciseId: exercise.exerciseId,
      name: exercise.exerciseName,
      summary: summarizeTopSetLine(top, unit),
    });
  }

  if (exercises.length === 0) return null;
  return { completedAt: session.completedAt, exercises };
}
