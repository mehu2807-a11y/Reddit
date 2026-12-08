import { describe, expect, it } from 'vitest';
import {
  createPaper,
  getBounds,
  getVisibleCells,
  getVisibleGrid,
  gridsEqual,
  isSolved,
  stateKey,
} from '../../src/shared/engine/paper';
import { findPar } from '../../src/shared/engine/par';
import {
  createSession,
  foldSession,
  undoFold,
  resetSession,
  replayFolds,
  validateSolution,
} from '../../src/shared/engine/session';
import { applyFold, FoldRuleError } from '../../src/shared/engine/fold';
import type { PaperState, Fold } from '../../src/shared/types';

describe('Engine coverage helpers', () => {
  it('createPaper throws on invalid dimensions', () => {
    expect(() => createPaper(0, 1, [[0]], [[0]])).toThrow('positive integers');
    expect(() => createPaper(1, 0, [[0]], [[0]])).toThrow('positive integers');
    expect(() => createPaper(2, 1, [[0]], [[0]])).toThrow('match the paper width');
    expect(() => createPaper(1, 2, [[0]], [[0, 1]])).toThrow('match the paper height');
  });

  it('getBounds throws on empty pieces', () => {
    expect(() => getBounds({ pieces: [] })).toThrow('at least one piece');
  });

  it('getVisibleCells throws when a bbox cell has no piece', () => {
    const pieces = [
      { ox: 0, oy: 0, x: 0, y: 0, z: 0, up: 'F' as const, front: 0, back: 0 },
      { ox: 1, oy: 0, x: 2, y: 0, z: 0, up: 'F' as const, front: 1, back: 1 },
    ];
    const state: PaperState = { pieces };
    expect(() => getVisibleCells(state)).toThrow('not a full rectangle');
  });

  it('gridsEqual works correctly', () => {
    expect(gridsEqual([[0, 1]], [[0, 1]])).toBe(true);
    expect(gridsEqual([[0, 1]], [[0, 2]])).toBe(false);
    expect(gridsEqual([[0], [1]], [[0], [1]])).toBe(true);
    expect(gridsEqual([[0], [1]], [[0]])).toBe(false);
  });

  it('isSolved delegates to gridsEqual', () => {
    const state: PaperState = {
      pieces: [{ ox: 0, oy: 0, x: 0, y: 0, z: 0, up: 'F', front: 0, back: 0 }],
    };
    expect(isSolved(state, [[0]])).toBe(true);
    expect(isSolved(state, [[1]])).toBe(false);
  });

  it('stateKey sorts by oy, ox, y, x, z, up', () => {
    const pieces = [
      { ox: 0, oy: 1, x: 0, y: 1, z: 0, up: 'F' as const, front: 0, back: 0 },
      { ox: 0, oy: 0, x: 0, y: 0, z: 0, up: 'F' as const, front: 0, back: 0 },
      { ox: 1, oy: 0, x: 1, y: 0, z: 1, up: 'B' as const, front: 1, back: 1 },
      { ox: 1, oy: 0, x: 1, y: 0, z: 0, up: 'F' as const, front: 2, back: 2 },
    ];
    const key = stateKey({ pieces });
    expect(key).toContain('0,0,0,0,0,F');
    expect(key).toContain('0,1,0,1,0,F');
    expect(key).toContain('1,0,1,0,0,F');
    expect(key).toContain('1,0,1,0,1,B');
  });
});

describe('Par search edge cases', () => {
  it('returns null when maxDepth is 0 and initial is not solved', () => {
    const initial = createPaper(1, 1, [[0]], [[0]]);
    expect(findPar(initial, [[1]], { maxDepth: 0 })).toBeNull();
  });

  it('returns par 0 when initial already matches target', () => {
    const initial = createPaper(1, 1, [[0]], [[0]]);
    expect(findPar(initial, [[0]], { maxDepth: 0 })).toEqual({
      par: 0,
      solution: [],
      statesVisited: 1,
    });
  });

  it('returns knownSolution fallback when maxDepth covers it but BFS finds nothing shorter', () => {
    const initial = createPaper(2, 1, [[0, 1]], [[0, 1]]);
    const target = getVisibleGrid(applyFold(initial, { axis: 'V', k: 1, side: 'L', mode: 'over' }));
    const known: Fold[] = [{ axis: 'V', k: 1, side: 'L', mode: 'over' }];
    const result = findPar(initial, target, { maxDepth: 2, knownSolution: known });
    expect(result).not.toBeNull();
    expect(result!.par).toBe(1);
  });

  it('returns null when maxDepth < known length and no shorter solution exists', () => {
    // 3x1 paper: two valid vertical folds in sequence
    const initial = createPaper(3, 1, [[0, 1, 2]], [[0, 1, 2]]);
    // First fold V k=1 L over -> 2 cells
    const afterFirst = applyFold(initial, { axis: 'V', k: 1, side: 'L', mode: 'over' });
    // Second fold V k=2 R under (valid on 2-wide paper)
    const afterSecond = applyFold(afterFirst, { axis: 'V', k: 2, side: 'R', mode: 'under' });
    const target = getVisibleGrid(afterSecond);
    const known: Fold[] = [
      { axis: 'V', k: 1, side: 'L', mode: 'over' },
      { axis: 'V', k: 2, side: 'R', mode: 'under' },
    ];
    // maxDepth 1 cannot reach depth 2
    expect(findPar(initial, target, { maxDepth: 1, knownSolution: known })).toBeNull();
  });

  it('searchDepth branch continues without expanding when depth reached', () => {
    const initial = createPaper(1, 2, [[0], [1]], [[0], [1]]);
    const target = getVisibleGrid(applyFold(initial, { axis: 'H', k: 1, side: 'T', mode: 'over' }));
    expect(findPar(initial, target, { maxDepth: 1 })).toEqual({
      par: 1,
      solution: [{ axis: 'H', k: 1, side: 'T', mode: 'over' }],
      statesVisited: 2,
    });
  });
});

describe('Session edge cases', () => {
  it('undo on empty past returns same session', () => {
    const initial = createPaper(1, 1, [[0]], [[0]]);
    const session = createSession(initial);
    const undone = undoFold(session);
    expect(undone).toBe(session);
  });

  it('resetSession creates fresh session with same initial', () => {
    const initial = createPaper(2, 1, [[0, 1]], [[0, 1]]);
    const session = createSession(initial);
    const folded = foldSession(session, { axis: 'V', k: 1, side: 'L', mode: 'over' });
    const reset = resetSession(folded);
    expect(reset.current).toEqual(initial);
    expect(reset.past).toHaveLength(0);
    expect(reset.moves).toHaveLength(0);
  });

  it('replayFolds with empty array returns initial unchanged', () => {
    const initial = createPaper(1, 1, [[0]], [[0]]);
    expect(replayFolds(initial, [])).toEqual(initial);
  });

  it('replayFolds applies folds sequentially', () => {
    const initial = createPaper(3, 1, [[0, 1, 2]], [[0, 1, 2]]);
    const folded = replayFolds(initial, [
      { axis: 'V', k: 1, side: 'L', mode: 'over' },
      { axis: 'V', k: 2, side: 'R', mode: 'under' },
    ]);
    expect(folded).not.toEqual(initial);
  });

  it('validateSolution throws FoldRuleError with code NOT_SOLVED', () => {
    const initial = createPaper(1, 1, [[0]], [[0]]);
    try {
      validateSolution(initial, [[1]], []);
      expect.fail('Expected NOT_SOLVED');
    } catch (err) {
      expect(err).toBeInstanceOf(FoldRuleError);
      expect((err as FoldRuleError).code).toBe('NOT_SOLVED');
    }
  });
});
