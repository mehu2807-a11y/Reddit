import { describe, expect, it } from 'vitest';
import {
  LAUNCH_DATE,
  dateISOForPuzzle,
  formatShortDate,
  formatUtcCountdown,
  isoWeekForDate,
  puzzleNumberForDate,
  weekdayForPuzzle,
  wrapPuzzleNumber,
} from '../../src/shared/date';

describe('UTC puzzle dates', () => {
  it('launch date is puzzle 1 throughout its UTC day', () => {
    expect(LAUNCH_DATE).toBe('2026-12-01');
    expect(puzzleNumberForDate(new Date('2026-12-01T00:00:00.000Z'))).toBe(1);
    expect(puzzleNumberForDate(new Date('2026-12-01T23:59:59.999Z'))).toBe(1);
    expect(puzzleNumberForDate(new Date('2026-12-02T00:00:00.000Z'))).toBe(2);
  });

  it('uses UTC rather than local timezone', () => {
    expect(puzzleNumberForDate(new Date('2026-11-30T23:59:59.999Z'))).toBe(0);
    expect(dateISOForPuzzle(1)).toBe('2026-12-01');
    expect(weekdayForPuzzle(1)).toBe('Tue');
    expect(formatShortDate('2026-12-01')).toBe('Tue, Dec 1');
  });

  it('wraps after 400 puzzles and computes ISO week & countdown', () => {
    expect(wrapPuzzleNumber(1)).toBe(1);
    expect(wrapPuzzleNumber(400)).toBe(400);
    expect(wrapPuzzleNumber(401)).toBe(1);
    expect(wrapPuzzleNumber(801)).toBe(1);
    expect(isoWeekForDate(new Date('2026-12-01T12:00:00.000Z'))).toBe('2026-W49');
    expect(formatUtcCountdown(new Date('2026-12-01T22:58:55.000Z'))).toBe('01:01:05');
  });
});
