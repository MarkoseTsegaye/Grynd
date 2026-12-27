import { describe, expect, it } from 'vitest';
import { prefillFormValues, selectPrefillSet } from '../lib/prefillFromPrevious';
import type { LoggedExercise, LoggedSet } from '../types';

function set(partial: Partial<LoggedSet>): LoggedSet {
  return { reps: 8, weightKg: 100, loggedAt: 0, ...partial };
}

function exercise(sets: LoggedSet[]): LoggedExercise {
  return { exerciseId: 'ex1', exerciseName: 'Bench', sets };
}

describe('selectPrefillSet', () => {
  it('returns null when there is no previous performance', () => {
    expect(selectPrefillSet(null, 0)).toBeNull();
    expect(selectPrefillSet(undefined, 0)).toBeNull();
    expect(selectPrefillSet(exercise([]), 0)).toBeNull();
  });

  it('matches the prior set by position', () => {
    const prev = exercise([set({ reps: 8 }), set({ reps: 6 }), set({ reps: 5 })]);
    expect(selectPrefillSet(prev, 0)?.reps).toBe(8);
    expect(selectPrefillSet(prev, 1)?.reps).toBe(6);
    expect(selectPrefillSet(prev, 2)?.reps).toBe(5);
  });

  it('falls back to the last prior set once past what was logged before', () => {
    const prev = exercise([set({ reps: 8 }), set({ reps: 6 })]);
    expect(selectPrefillSet(prev, 5)?.reps).toBe(6);
  });

  it('ignores a negative index', () => {
    expect(selectPrefillSet(exercise([set({})]), -1)).toBeNull();
  });
});

describe('prefillFormValues', () => {
  it('seeds reps and a straight weight in the active unit', () => {
    const result = prefillFormValues(set({ reps: 8, weightKg: 100 }), 'kg');
    expect(result).toEqual({
      repInput: '8',
      weightMode: 'straight',
      weightInput: '100',
      plates: {},
      setSide: 'left',
    });
  });

  it('converts the weight to lbs for display', () => {
    const result = prefillFormValues(set({ reps: 5, weightKg: 100 }), 'lbs');
    expect(result.weightInput).toBe('220.5');
    expect(result.repInput).toBe('5');
  });

  it('restores plate mode when the prior set used plates in the same unit', () => {
    const result = prefillFormValues(
      set({ reps: 8, plates: { unit: 'lbs', perSide: { 45: 2, 25: 1 } } }),
      'lbs',
    );
    expect(result.weightMode).toBe('plates');
    expect(result.plates).toEqual({ 45: 2, 25: 1 });
    expect(result.weightInput).toBe('');
  });

  it('falls back to a straight weight when the plate unit differs', () => {
    const result = prefillFormValues(
      set({ reps: 8, weightKg: 60, plates: { unit: 'kg', perSide: { 20: 1 } } }),
      'lbs',
    );
    expect(result.weightMode).toBe('straight');
    expect(result.plates).toEqual({});
  });

  it('carries the logged side through', () => {
    const result = prefillFormValues(set({ reps: 10, side: 'right' }), 'kg');
    expect(result.setSide).toBe('right');
  });
});
