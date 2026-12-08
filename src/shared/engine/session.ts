import type { Fold, FoldSession, PaperGrid, PaperState } from '../types';
import { applyFold, FoldRuleError } from './fold';
import { isSolved } from './paper';

export function createSession(initial: PaperState): FoldSession {
  return { initial, current: initial, past: [], moves: [] };
}

export function foldSession(session: FoldSession, fold: Fold): FoldSession {
  return {
    initial: session.initial,
    current: applyFold(session.current, fold),
    past: [...session.past, session.current],
    moves: [...session.moves, fold],
  };
}

export function undoFold(session: FoldSession): FoldSession {
  const previous = session.past.at(-1);
  if (previous === undefined) {
    return session;
  }
  return {
    initial: session.initial,
    current: previous,
    past: session.past.slice(0, -1),
    moves: session.moves.slice(0, -1),
  };
}

export function resetSession(session: FoldSession): FoldSession {
  return createSession(session.initial);
}

export function replayFolds(initial: PaperState, folds: readonly Fold[]): PaperState {
  let current = initial;
  for (const fold of folds) {
    current = applyFold(current, fold);
  }
  return current;
}

export function validateSolution(initial: PaperState, target: PaperGrid, folds: readonly Fold[]): PaperState {
  const result = replayFolds(initial, folds);
  if (!isSolved(result, target)) {
    throw new FoldRuleError('NOT_SOLVED', 'Submitted folds do not produce the target');
  }
  return result;
}
