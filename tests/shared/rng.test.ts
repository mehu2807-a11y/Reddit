import { describe, expect, it } from 'vitest';
import { mulberry32, randomInt, shuffled } from '../../src/shared/rng';

describe('mulberry32', () => {
  it('is deterministic and stays in [0, 1)', () => {
    const left = mulberry32(123);
    const right = mulberry32(123);
    const other = mulberry32(124);
    for (let index = 0; index < 1_000; index += 1) {
      const value = left();
      expect(value).toBe(right());
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
      if (index === 0) {
        expect(value).not.toBe(other());
      }
    }
  });

  it('provides deterministic inclusive integer ranges and shuffles', () => {
    const random = mulberry32(9);
    for (let index = 0; index < 100; index += 1) {
      const value = randomInt(random, 2, 4);
      expect(value).toBeGreaterThanOrEqual(2);
      expect(value).toBeLessThanOrEqual(4);
    }
    expect(shuffled(mulberry32(4), [0, 1, 2, 3])).toEqual(shuffled(mulberry32(4), [0, 1, 2, 3]));
  });
});
