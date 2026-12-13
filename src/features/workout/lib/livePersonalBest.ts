import { estimateOneRepMax } from '../../progress/lib/chartMetric';
import { plannedIdOf } from './previousExerciseOrder';
import type { LoggedSet, WorkoutSession } from '../types';

/**
 * Was this set the best you have ever done on this lift?
 *
 * Personal bests were only ever computed *after* a workout, in the finish
 * summary and the progress screen. Nothing noticed one at the moment it
 * happened — which is the moment it means something. This is the live check.
 *
 * Measured in estimated 1RM rather than raw weight, matching
 * `chartMetric.getMetricValue`: adding a rep at the same weight is real
 * progress, and a raw-weight comparison calls that a non-event.
 *
 * Substituted lifts resolve to the exercise they replaced (`plannedIdOf`), so
 * a substitute is compared against the slot's own history rather than starting
 * from zero and reporting a PR on its first set.
 */
export function bestPreviousOneRepMax(
  plannedExerciseId: string,
  sessions: WorkoutSession[],
  excludeSessionId?: string,
): number {
  let best = 0;

  for (const session of sessions) {
    if (session.id === excludeSessionId) continue;
    if (session.deletedAt) continue;
    // In-progress sessions are not history yet; counting them would compare
    // this set against earlier sets in the same workout.
    if (!session.completedAt) continue;

    for (const exercise of session.exercises) {
      if (plannedIdOf(exercise) !== plannedExerciseId) continue;
      for (const set of exercise.sets) {
        const e1rm = estimateOneRepMax(set.weightKg, set.reps);
        if (e1rm > best) best = e1rm;
      }
    }
  }

  return best;
}

/**
 * A PR needs a history to beat — the first time you ever do a lift is not a
 * personal best, it is a baseline, and buzzing for it would make the signal
 * meaningless on every new exercise.
 */
export function isSetPersonalBest(
  plannedExerciseId: string,
  set: Pick<LoggedSet, 'weightKg' | 'reps'>,
  sessions: WorkoutSession[],
  excludeSessionId?: string,
): boolean {
  const best = bestPreviousOneRepMax(plannedExerciseId, sessions, excludeSessionId);
  if (best <= 0) return false;

  const candidate = estimateOneRepMax(set.weightKg, set.reps);
  if (candidate <= 0) return false;

  // A hair over is float noise from the e1RM multiply, not a PR.
  return candidate > best + 1e-6;
}
