import { describe, expect, it } from 'vitest';
import { bestPreviousOneRepMax, isSetPersonalBest } from '../lib/livePersonalBest';
import type { LoggedExercise, LoggedSet, WorkoutSession } from '../types';

function set(weightKg: number, reps: number): LoggedSet {
  return { weightKg, reps, loggedAt: 1000 };
}

function ex(exerciseId: string, sets: LoggedSet[], overrides: Partial<LoggedExercise> = {}): LoggedExercise {
  return { exerciseId, exerciseName: exerciseId.toUpperCase(), sets, ...overrides };
}

function session(
  id: string,
  exercises: LoggedExercise[],
  overrides: Partial<WorkoutSession> = {},
): WorkoutSession {
  return {
    id,
    splitId: 'sp1',
    splitName: 'Push',
    startedAt: 1000,
    completedAt: 5000,
    exercises,
    ...overrides,
  };
}

describe('bestPreviousOneRepMax', () => {
  it('is 0 with no history', () => {
    expect(bestPreviousOneRepMax('e1', [])).toBe(0);
  });

  it('takes the best e1RM across every session and set', () => {
    const sessions = [
      session('s1', [ex('e1', [set(100, 1), set(80, 5)])]),
      session('s2', [ex('e1', [set(90, 3)])]),
    ];
    // 90 x 3 => 90 * (1 + 3/30) = 99; 100 x 1 => 100.
    expect(bestPreviousOneRepMax('e1', sessions)).toBeCloseTo(100);
  });

  it('ignores other exercises', () => {
    const sessions = [session('s1', [ex('e2', [set(200, 5)])])];
    expect(bestPreviousOneRepMax('e1', sessions)).toBe(0);
  });

  it('ignores the excluded session, so the current workout does not beat itself', () => {
    const sessions = [session('cur', [ex('e1', [set(150, 5)])])];
    expect(bestPreviousOneRepMax('e1', sessions, 'cur')).toBe(0);
  });

  it('ignores in-progress and soft-deleted sessions', () => {
    const sessions = [
      session('live', [ex('e1', [set(300, 5)])], { completedAt: null }),
      session('gone', [ex('e1', [set(400, 5)])], { deletedAt: 123 }),
      session('real', [ex('e1', [set(100, 1)])]),
    ];
    expect(bestPreviousOneRepMax('e1', sessions)).toBeCloseTo(100);
  });

  it('resolves a substitute to the slot it replaced', () => {
    const sessions = [
      session('s1', [
        ex('sub-x', [set(120, 1)], {
          substitutedForExerciseId: 'e1',
          substitutedForExerciseName: 'Bench',
        }),
      ]),
    ];
    expect(bestPreviousOneRepMax('e1', sessions)).toBeCloseTo(120);
    expect(bestPreviousOneRepMax('sub-x', sessions)).toBe(0);
  });
});

describe('isSetPersonalBest', () => {
  const history = [session('s1', [ex('e1', [set(100, 1)])])];

  it('is true when the set beats the best e1RM', () => {
    expect(isSetPersonalBest('e1', set(105, 1), history)).toBe(true);
  });

  it('counts an extra rep at the same weight as a PR', () => {
    // 100 x 2 => 106.67, beating 100 x 1 => 100.
    expect(isSetPersonalBest('e1', set(100, 2), history)).toBe(true);
  });

  it('is false for an equal set', () => {
    expect(isSetPersonalBest('e1', set(100, 1), history)).toBe(false);
  });

  it('is false for a lighter set', () => {
    expect(isSetPersonalBest('e1', set(95, 1), history)).toBe(false);
  });

  it('is false with no history — a first-ever set is a baseline, not a PR', () => {
    expect(isSetPersonalBest('e1', set(500, 5), [])).toBe(false);
  });

  it('is false for a zero or nonsense set', () => {
    expect(isSetPersonalBest('e1', set(0, 5), history)).toBe(false);
    expect(isSetPersonalBest('e1', set(100, 0), history)).toBe(false);
  });
});
