import { describe, expect, it } from 'vitest';
import {
  buildHomeLastSession,
  findLastSessionForSplit,
  summarizeTopSetLine,
} from '../homeLastSession';
import type { LoggedSet, WorkoutSession } from '../../../workout/types';

function set(partial: Partial<LoggedSet>): LoggedSet {
  return { reps: 8, weightKg: 100, loggedAt: 0, ...partial };
}

function session(partial: Partial<WorkoutSession>): WorkoutSession {
  return {
    id: 's',
    splitId: 'push',
    splitName: 'Push',
    startedAt: 0,
    completedAt: 1000,
    exercises: [],
    ...partial,
  };
}

describe('findLastSessionForSplit', () => {
  it('returns the most recent completed session for the split', () => {
    const sessions = [
      session({ id: 'a', completedAt: 100 }),
      session({ id: 'b', completedAt: 300 }),
      session({ id: 'c', completedAt: 200 }),
    ];
    expect(findLastSessionForSplit(sessions, 'push')?.id).toBe('b');
  });

  it('ignores other splits and unfinished sessions', () => {
    const sessions = [
      session({ id: 'other', splitId: 'pull', completedAt: 999 }),
      session({ id: 'live', completedAt: null }),
      session({ id: 'done', completedAt: 10 }),
    ];
    expect(findLastSessionForSplit(sessions, 'push')?.id).toBe('done');
  });

  it('returns null when the split was never finished', () => {
    expect(findLastSessionForSplit([session({ completedAt: null })], 'push')).toBeNull();
  });
});

describe('summarizeTopSetLine', () => {
  it('formats weight and reps in the active unit', () => {
    expect(summarizeTopSetLine(set({ weightKg: 100, reps: 8 }), 'kg')).toBe('100×8');
    expect(summarizeTopSetLine(set({ weightKg: 100, reps: 5 }), 'lbs')).toBe('220.5×5');
  });

  it('shows BW for an unloaded set', () => {
    expect(summarizeTopSetLine(set({ weightKg: 0, reps: 12 }), 'kg')).toBe('BW×12');
  });
});

describe('buildHomeLastSession', () => {
  it('summarizes the top set of each exercise from the last session', () => {
    const sessions = [
      session({
        id: 'latest',
        completedAt: 500,
        exercises: [
          {
            exerciseId: 'bench',
            exerciseName: 'Bench Press',
            sets: [set({ weightKg: 70, reps: 8 }), set({ weightKg: 75, reps: 6 })],
          },
          {
            exerciseId: 'ohp',
            exerciseName: 'Overhead Press',
            sets: [set({ weightKg: 45, reps: 8 })],
          },
        ],
      }),
    ];
    const result = buildHomeLastSession(sessions, 'push', 'kg');
    expect(result?.completedAt).toBe(500);
    expect(result?.exercises).toEqual([
      { exerciseId: 'bench', name: 'Bench Press', summary: '75×6' },
      { exerciseId: 'ohp', name: 'Overhead Press', summary: '45×8' },
    ]);
  });

  it('skips exercises that logged no sets', () => {
    const sessions = [
      session({
        exercises: [
          { exerciseId: 'a', exerciseName: 'A', sets: [] },
          { exerciseId: 'b', exerciseName: 'B', sets: [set({})] },
        ],
      }),
    ];
    expect(buildHomeLastSession(sessions, 'push', 'kg')?.exercises).toHaveLength(1);
  });

  it('returns null when nothing was logged', () => {
    const sessions = [
      session({ exercises: [{ exerciseId: 'a', exerciseName: 'A', sets: [] }] }),
    ];
    expect(buildHomeLastSession(sessions, 'push', 'kg')).toBeNull();
  });

  it('returns null when the split has no finished session', () => {
    expect(buildHomeLastSession([], 'push', 'kg')).toBeNull();
  });
});
