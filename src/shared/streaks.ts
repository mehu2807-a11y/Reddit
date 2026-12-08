export interface StreakState {
  readonly curStreak: number;
  readonly maxStreak: number;
  readonly freezes: number;
  readonly lastOfficialN: number | null;
}

export interface StreakUpdateResult extends StreakState {
  readonly freezeUsed: boolean;
  readonly changed: boolean;
}

/**
 * Pure UTC-day streak transition for finished official runs (never called on DNF or archive runs).
 * Earns 1 freeze (max 2) whenever an active streak increment hits a multiple of 7.
 * Missing exactly 1 day while holding a freeze consumes 1 freeze and keeps the streak intact.
 */
export function advanceStreak(
  state: StreakState,
  puzzleN: number,
  gaveUp = false,
): StreakUpdateResult {
  if (gaveUp) {
    return { ...state, freezeUsed: false, changed: false };
  }

  if (state.lastOfficialN === puzzleN) {
    return { ...state, freezeUsed: false, changed: false };
  }

  let curStreak = state.curStreak;
  let maxStreak = state.maxStreak;
  let freezes = state.freezes;
  let freezeUsed = false;

  if (state.lastOfficialN === null) {
    curStreak = 1;
  } else if (puzzleN === state.lastOfficialN + 1) {
    curStreak += 1;
  } else if (puzzleN === state.lastOfficialN + 2 && freezes > 0) {
    freezes -= 1;
    freezeUsed = true;
  } else if (puzzleN < state.lastOfficialN) {
    return { ...state, freezeUsed: false, changed: false };
  } else {
    curStreak = 1;
  }

  maxStreak = Math.max(maxStreak, curStreak);
  if (!freezeUsed && curStreak > 0 && curStreak % 7 === 0) {
    freezes = Math.min(2, freezes + 1);
  }

  return {
    curStreak,
    maxStreak,
    freezes,
    lastOfficialN: puzzleN,
    freezeUsed,
    changed: true,
  };
}
