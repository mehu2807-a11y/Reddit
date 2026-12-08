import { describe, expect, it } from 'vitest';
import { advanceStreak, type StreakState } from '../../src/shared/streaks';

describe('Fold streaks (Section 4.9)', () => {
  const empty: StreakState = {
    curStreak: 0,
    maxStreak: 0,
    freezes: 0,
    lastOfficialN: null,
  };

  it('starts at 1 on first official finished play', () => {
    const next = advanceStreak(empty, 1, false);
    expect(next).toEqual({
      curStreak: 1,
      maxStreak: 1,
      freezes: 0,
      lastOfficialN: 1,
      freezeUsed: false,
      changed: true,
    });
  });

  it('does not double count when playing twice on the same day', () => {
    const day1 = advanceStreak(empty, 5);
    const repeat = advanceStreak(day1, 5);
    expect(repeat.changed).toBe(false);
    expect(repeat.curStreak).toBe(1);
  });

  it('increments on consecutive days and awards freezes at multiples of 7 (max 2)', () => {
    let state: StreakState = empty;
    for (let day = 1; day <= 21; day += 1) {
      state = advanceStreak(state, day);
    }
    expect(state.curStreak).toBe(21);
    expect(state.maxStreak).toBe(21);
    expect(state.freezes).toBe(2);
  });

  it('consumes a freeze when exactly 1 day is missed and keeps the streak', () => {
    let state: StreakState = empty;
    for (let day = 1; day <= 7; day += 1) {
      state = advanceStreak(state, day);
    }
    expect(state.freezes).toBe(1);

    // Miss day 8, play day 9
    const afterMiss = advanceStreak(state, 9);
    expect(afterMiss.freezeUsed).toBe(true);
    expect(afterMiss.freezes).toBe(0);
    expect(afterMiss.curStreak).toBe(7);
    expect(afterMiss.lastOfficialN).toBe(9);

    // Consecutive day 10 advances to 8
    const day10 = advanceStreak(afterMiss, 10);
    expect(day10.freezeUsed).toBe(false);
    expect(day10.curStreak).toBe(8);
  });

  it('resets to 1 when 1 day is missed with no freeze', () => {
    const day1 = advanceStreak(empty, 1);
    const day3 = advanceStreak(day1, 3);
    expect(day3.freezeUsed).toBe(false);
    expect(day3.curStreak).toBe(1);
    expect(day3.maxStreak).toBe(1);
  });

  it('resets to 1 when 2 or more days are missed even with 1 freeze held', () => {
    let state: StreakState = empty;
    for (let day = 1; day <= 7; day += 1) {
      state = advanceStreak(state, day);
    }
    expect(state.freezes).toBe(1);
    const day10 = advanceStreak(state, 10);
    expect(day10.freezeUsed).toBe(false);
    expect(day10.curStreak).toBe(1);
    expect(day10.maxStreak).toBe(7);
    expect(day10.freezes).toBe(1);
  });

  it('ignores DNF runs and archive past days', () => {
    const day3 = advanceStreak(advanceStreak(advanceStreak(empty, 1), 2), 3);
    const dnf = advanceStreak(day3, 4, true);
    expect(dnf.changed).toBe(false);
    expect(dnf.curStreak).toBe(3);

    const archive = advanceStreak(day3, 1, false);
    expect(archive.changed).toBe(false);
    expect(archive.curStreak).toBe(3);
  });
});
