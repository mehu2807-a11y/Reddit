import type { Weekday } from './types';

export const LAUNCH_DATE = '2026-12-01' as const;
export const PUZZLE_COUNT = 400;
export const MILLISECONDS_PER_DAY = 86_400_000;

const LAUNCH_TIMESTAMP = Date.UTC(2026, 11, 1);
const WEEKDAYS: readonly Weekday[] = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function requireValidDate(date: Date): number {
  const timestamp = date.getTime();
  if (!Number.isFinite(timestamp)) {
    throw new RangeError('Invalid date');
  }
  return timestamp;
}

export function puzzleNumberForDate(date: Date): number {
  return Math.floor((requireValidDate(date) - LAUNCH_TIMESTAMP) / MILLISECONDS_PER_DAY) + 1;
}

export function dateISOForPuzzle(n: number): string {
  if (!Number.isInteger(n)) {
    throw new RangeError('Puzzle number must be an integer');
  }
  return new Date(LAUNCH_TIMESTAMP + (n - 1) * MILLISECONDS_PER_DAY)
    .toISOString()
    .slice(0, 10);
}

export function weekdayForDateISO(dateISO: string): Weekday {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateISO);
  if (match === null) {
    throw new RangeError('Expected a YYYY-MM-DD date');
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const d = new Date(Date.UTC(year, month - 1, day));
  if (
    d.getUTCFullYear() !== year ||
    d.getUTCMonth() !== month - 1 ||
    d.getUTCDate() !== day
  ) {
    throw new RangeError('Invalid UTC calendar date');
  }
  return WEEKDAYS[d.getUTCDay()];
}

export function weekdayForPuzzle(n: number): Weekday {
  return weekdayForDateISO(dateISOForPuzzle(n));
}

export function wrapPuzzleNumber(n: number): number {
  if (!Number.isInteger(n) || n < 1) {
    throw new RangeError('Puzzle number must be a positive integer');
  }
  return ((n - 1) % PUZZLE_COUNT) + 1;
}

export function isoWeekForDate(date: Date): string {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / MILLISECONDS_PER_DAY + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function formatUtcCountdown(now: Date): string {
  const nextMidnight = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate() + 1,
    0,
    0,
    0,
    0,
  );
  const diffSeconds = Math.max(0, Math.floor((nextMidnight - now.getTime()) / 1000));
  const hours = Math.floor(diffSeconds / 3600);
  const minutes = Math.floor((diffSeconds % 3600) / 60);
  const seconds = diffSeconds % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function formatShortDate(dateISO: string): string {
  const date = new Date(`${dateISO}T00:00:00.000Z`);
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}
