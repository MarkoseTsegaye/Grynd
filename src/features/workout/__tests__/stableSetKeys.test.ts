import { describe, expect, it } from 'vitest';
import { stableSetKeys } from '../lib/stableSetKeys';

const s = (loggedAt: number) => ({ loggedAt });

describe('stableSetKeys', () => {
  it('keys each set by its timestamp', () => {
    expect(stableSetKeys([s(1), s(2), s(3)])).toEqual(['1#0', '2#0', '3#0']);
  });

  it('keeps later keys unchanged when an earlier set is removed', () => {
    const before = stableSetKeys([s(1), s(2), s(3)]);
    const after = stableSetKeys([s(2), s(3)]);
    expect(after).toEqual(before.slice(1));
  });

  it('disambiguates sets that share a timestamp', () => {
    const keys = stableSetKeys([s(5), s(5), s(6)]);
    expect(new Set(keys).size).toBe(3);
    expect(keys).toEqual(['5#0', '5#1', '6#0']);
  });

  it('applies a prefix, so ghost and logged rows cannot collide', () => {
    expect(stableSetKeys([s(1)], 'ghost-')).toEqual(['ghost-1#0']);
  });

  it('handles an empty list', () => {
    expect(stableSetKeys([])).toEqual([]);
  });
});
