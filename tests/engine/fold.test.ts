import { describe, it, expect } from 'vitest';
import {
  createPaper,
  applyFold,
  getVisibleGrid,
  getVisibleFaces,
  getStackCounts,
  findPar,
  createSession,
  foldSession,
  resolveSwipeFold,
  undoFold,
} from '../../src/shared/engine';
import type { Fold } from '../../src/shared/types';

function letterToIndex(ch: string): number {
  return ch.toUpperCase().charCodeAt(0) - 'A'.charCodeAt(0);
}

function parseGrid(strings: string[]): number[][] {
  return strings.map((row) => row.split('').map(letterToIndex));
}

function parseView(view: string): { grid: number[][]; faces: ('F' | 'B')[][] } {
  const rows = view.split('/');
  return {
    grid: rows.map((row) =>
      row.split('').map((ch) => ch.toUpperCase().charCodeAt(0) - 'A'.charCodeAt(0)),
    ),
    faces: rows.map((row) => row.split('').map((ch) => (ch === ch.toLowerCase() ? 'B' : 'F'))),
  };
}

describe('Fold engine reference vectors (F1–F8)', () => {
  it('F1: ABC / abc, V k=1 L over -> aC ; stacks 2,1', () => {
    const front = parseGrid(['ABC']);
    const back = parseGrid(['abc']);
    const initial = createPaper(3, 1, front, back);
    const fold: Fold = { axis: 'V', k: 1, side: 'L', mode: 'over' };
    const state = applyFold(initial, fold);
    const { grid, faces } = parseView('aC');
    expect(getVisibleGrid(state)).toEqual(grid);
    expect(getVisibleFaces(state)).toEqual(faces);
    expect(getStackCounts(state)).toEqual([[2, 1]]);
  });

  it('F2: ABC / abc, V k=1 L under -> BC ; stacks 2,1', () => {
    const front = parseGrid(['ABC']);
    const back = parseGrid(['abc']);
    const initial = createPaper(3, 1, front, back);
    const fold: Fold = { axis: 'V', k: 1, side: 'L', mode: 'under' };
    const state = applyFold(initial, fold);
    const { grid, faces } = parseView('BC');
    expect(getVisibleGrid(state)).toEqual(grid);
    expect(getVisibleFaces(state)).toEqual(faces);
    expect(getStackCounts(state)).toEqual([[2, 1]]);
  });

  it('F3: AB/CD / ab/cd, V k=1 R over -> b/d ; stacks 2,2', () => {
    const front = parseGrid(['AB', 'CD']);
    const back = parseGrid(['ab', 'cd']);
    const initial = createPaper(2, 2, front, back);
    const fold: Fold = { axis: 'V', k: 1, side: 'R', mode: 'over' };
    const state = applyFold(initial, fold);
    const { grid, faces } = parseView('b/d');
    expect(getVisibleGrid(state)).toEqual(grid);
    expect(getVisibleFaces(state)).toEqual(faces);
    expect(getStackCounts(state)).toEqual([[2], [2]]);
  });

  it('F4: AB/CD / ab/cd, H k=1 T over -> ab ; stacks 2,2', () => {
    const front = parseGrid(['AB', 'CD']);
    const back = parseGrid(['ab', 'cd']);
    const initial = createPaper(2, 2, front, back);
    const fold: Fold = { axis: 'H', k: 1, side: 'T', mode: 'over' };
    const state = applyFold(initial, fold);
    const { grid, faces } = parseView('ab');
    expect(getVisibleGrid(state)).toEqual(grid);
    expect(getVisibleFaces(state)).toEqual(faces);
    expect(getStackCounts(state)).toEqual([[2, 2]]);
  });

  it('F5: AB/CD / ab/cd, V k=1 L over then H k=1 T over -> a/c then b ; stacks 2/2 then 4', () => {
    const front = parseGrid(['AB', 'CD']);
    const back = parseGrid(['ab', 'cd']);
    let state = createPaper(2, 2, front, back);
    state = applyFold(state, { axis: 'V', k: 1, side: 'L', mode: 'over' });
    let { grid, faces } = parseView('a/c');
    expect(getVisibleGrid(state)).toEqual(grid);
    expect(getVisibleFaces(state)).toEqual(faces);
    expect(getStackCounts(state)).toEqual([[2], [2]]);
    state = applyFold(state, { axis: 'H', k: 1, side: 'T', mode: 'over' });
    ({ grid, faces } = parseView('b'));
    expect(getVisibleGrid(state)).toEqual(grid);
    expect(getVisibleFaces(state)).toEqual(faces);
    expect(getStackCounts(state)).toEqual([[4]]);
  });

  it('F6: ABC / abc, V k=2 R under then V k=1 L over -> AB then a ; stacks 1,2 then 3', () => {
    const front = parseGrid(['ABC']);
    const back = parseGrid(['abc']);
    let state = createPaper(3, 1, front, back);
    state = applyFold(state, { axis: 'V', k: 2, side: 'R', mode: 'under' });
    let { grid, faces } = parseView('AB');
    expect(getVisibleGrid(state)).toEqual(grid);
    expect(getVisibleFaces(state)).toEqual(faces);
    expect(getStackCounts(state)).toEqual([[1, 2]]);
    state = applyFold(state, { axis: 'V', k: 1, side: 'L', mode: 'over' });
    ({ grid, faces } = parseView('a'));
    expect(getVisibleGrid(state)).toEqual(grid);
    expect(getVisibleFaces(state)).toEqual(faces);
    expect(getStackCounts(state)).toEqual([[3]]);
  });

  it('F7: ABCD / abcd, V k=2 L over then V k=3 L over -> ba then c ; stacks 2,2 then 4', () => {
    const front = parseGrid(['ABCD']);
    const back = parseGrid(['abcd']);
    let state = createPaper(4, 1, front, back);
    state = applyFold(state, { axis: 'V', k: 2, side: 'L', mode: 'over' });
    let { grid, faces } = parseView('ba');
    expect(getVisibleGrid(state)).toEqual(grid);
    expect(getVisibleFaces(state)).toEqual(faces);
    expect(getStackCounts(state)).toEqual([[2, 2]]);
    state = applyFold(state, { axis: 'V', k: 3, side: 'L', mode: 'over' });
    ({ grid, faces } = parseView('c'));
    expect(getVisibleGrid(state)).toEqual(grid);
    expect(getVisibleFaces(state)).toEqual(faces);
    expect(getStackCounts(state)).toEqual([[4]]);
  });

  it('F8: ABC / abc, V k=2 L over is invalid (moving 2 > staying 1)', () => {
    const front = parseGrid(['ABC']);
    const back = parseGrid(['abc']);
    const initial = createPaper(3, 1, front, back);
    expect(() => applyFold(initial, { axis: 'V', k: 2, side: 'L', mode: 'over' })).toThrow(
      'Fold moves 2 cells into 1 cell',
    );
  });
});

describe('Par test (Fold)', () => {
  it('3×3 grid, known sequence yields par = 3', () => {
    const front = parseGrid(['ABC', 'DEF', 'GHI']);
    const back = parseGrid(['abc', 'def', 'ghi']);
    const initial = createPaper(3, 3, front, back);
    const targetFolds: Fold[] = [
      { axis: 'V', k: 1, side: 'L', mode: 'over' },
      { axis: 'H', k: 2, side: 'B', mode: 'under' },
      { axis: 'V', k: 2, side: 'R', mode: 'over' },
    ];
    let state = initial;
    for (const fold of targetFolds) {
      state = applyFold(state, fold);
    }
    const target = getVisibleGrid(state);
    const result = findPar(initial, target);
    expect(result).not.toBeNull();
    expect(result!.par).toBe(3);
  });
});

describe('Undo restores exact previous state', () => {
  it('undo after folds yields deep-equal prior state', () => {
    const front = parseGrid(['AB', 'CD']);
    const back = parseGrid(['ab', 'cd']);
    const initial = createPaper(2, 2, front, back);
    let session = createSession(initial);
    session = foldSession(session, { axis: 'V', k: 1, side: 'L', mode: 'over' });
    const afterFirst = session.current;
    session = foldSession(session, { axis: 'H', k: 1, side: 'T', mode: 'over' });
    expect(session.current).not.toEqual(afterFirst);
    session = undoFold(session);
    expect(session.current).toEqual(afterFirst);
    expect(session.past).toHaveLength(1);
    expect(session.moves).toHaveLength(1);
  });
});

describe('Swipe-to-fold resolution', () => {
  it('resolves horizontal and vertical swipes to valid nearest creases', () => {
    const front = parseGrid(['ABCD', 'EFGH', 'IJKL', 'MNOP']);
    const back = parseGrid(['abcd', 'efgh', 'ijkl', 'mnop']);
    const board4 = createPaper(4, 4, front, back);

    expect(
      resolveSwipeFold(board4, {
        startNx: 0.1,
        startNy: 0.5,
        currentNx: 0.35,
        currentNy: 0.5,
        dx: 60,
        dy: 4,
        mode: 'over',
      }),
    ).toEqual({ axis: 'V', k: 1, side: 'L', mode: 'over' });

    expect(
      resolveSwipeFold(board4, {
        startNx: 0.12,
        startNy: 0.5,
        currentNx: 0.85,
        currentNy: 0.5,
        dx: 180,
        dy: 0,
        mode: 'over',
      }),
    ).toEqual({ axis: 'V', k: 2, side: 'L', mode: 'over' });

    expect(
      resolveSwipeFold(board4, {
        startNx: 0.5,
        startNy: 0.85,
        currentNx: 0.5,
        currentNy: 0.62,
        dx: -4,
        dy: -55,
        mode: 'under',
      }),
    ).toEqual({ axis: 'H', k: 3, side: 'B', mode: 'under' });
  });

  it('ignores tiny jitter and forces axis on 1D strips cleanly', () => {
    const strip = createPaper(2, 1, parseGrid(['AB']), parseGrid(['ab']));
    expect(
      resolveSwipeFold(strip, {
        startNx: 0.25,
        startNy: 0.5,
        currentNx: 0.3,
        currentNy: 0.5,
        dx: 6,
        dy: 2,
        mode: 'over',
      }),
    ).toBeNull();

    expect(
      resolveSwipeFold(strip, {
        startNx: 0.2,
        startNy: 0.5,
        currentNx: 0.65,
        currentNy: 0.9,
        dx: 45,
        dy: 90,
        mode: 'over',
      }),
    ).toEqual({ axis: 'V', k: 1, side: 'L', mode: 'over' });

    const single = createPaper(1, 1, [[0]], [[1]]);
    expect(
      resolveSwipeFold(single, {
        startNx: 0.2,
        startNy: 0.5,
        currentNx: 0.8,
        currentNy: 0.5,
        dx: 80,
        dy: 0,
        mode: 'over',
      }),
    ).toBeNull();
  });
});
