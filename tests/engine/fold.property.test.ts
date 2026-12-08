import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import {
  createPaper,
  applyFold,
  getBounds,
  getVisibleGrid,
  listValidFolds,
  createSession,
  foldSession,
  undoFold,
} from '../../src/shared/engine';
import type { Fold } from '../../src/shared/types';

const dimensions = fc.record({
  W: fc.integer({ min: 1, max: 5 }),
  H: fc.integer({ min: 1, max: 5 }),
});

const colorGrid = (W: number, H: number) =>
  fc.array(fc.array(fc.integer({ min: 0, max: 3 }), { minLength: W, maxLength: W }), {
    minLength: H,
    maxLength: H,
  });

function makeFolds(initial: ReturnType<typeof createPaper>, count: number): Fold[] {
  const folds: Fold[] = [];
  let state = initial;
  for (let i = 0; i < count; i += 1) {
    const valid = listValidFolds(state);
    if (valid.length === 0) break;
    const fold = valid[Math.floor(Math.random() * valid.length)];
    folds.push(fold);
    state = applyFold(state, fold);
  }
  return folds;
}

describe('Fold property tests', () => {
  it('piece count always equals W×H after any valid sequence', () => {
    fc.assert(
      fc.property(dimensions, ({ W, H }) => {
        const front = fc.sample(colorGrid(W, H), 1)[0];
        const back = fc.sample(colorGrid(W, H), 1)[0];
        let state = createPaper(W, H, front, back);
        const folds = makeFolds(state, 4);
        for (const fold of folds) {
          state = applyFold(state, fold);
        }
        expect(state.pieces).toHaveLength(W * H);
      }),
      { numRuns: 500 },
    );
  });

  it('all pieces lie inside bbox and no two pieces share (x,y,z)', () => {
    fc.assert(
      fc.property(dimensions, ({ W, H }) => {
        const front = fc.sample(colorGrid(W, H), 1)[0];
        const back = fc.sample(colorGrid(W, H), 1)[0];
        let state = createPaper(W, H, front, back);
        const folds = makeFolds(state, 4);
        for (const fold of folds) {
          state = applyFold(state, fold);
        }
        const bounds = getBounds(state);
        const seen = new Set<string>();
        for (const p of state.pieces) {
          expect(p.x).toBeGreaterThanOrEqual(bounds.x0);
          expect(p.x).toBeLessThanOrEqual(bounds.x1);
          expect(p.y).toBeGreaterThanOrEqual(bounds.y0);
          expect(p.y).toBeLessThanOrEqual(bounds.y1);
          const key = `${p.x},${p.y},${p.z}`;
          expect(seen.has(key)).toBe(false);
          seen.add(key);
        }
      }),
      { numRuns: 500 },
    );
  });

  it('every bbox position has at least one piece', () => {
    fc.assert(
      fc.property(dimensions, ({ W, H }) => {
        const front = fc.sample(colorGrid(W, H), 1)[0];
        const back = fc.sample(colorGrid(W, H), 1)[0];
        let state = createPaper(W, H, front, back);
        const folds = makeFolds(state, 4);
        for (const fold of folds) {
          state = applyFold(state, fold);
        }
        const bounds = getBounds(state);
        const occupied = new Set(state.pieces.map((p) => `${p.x},${p.y}`));
        for (let y = bounds.y0; y <= bounds.y1; y += 1) {
          for (let x = bounds.x0; x <= bounds.x1; x += 1) {
            expect(occupied.has(`${x},${y}`)).toBe(true);
          }
        }
      }),
      { numRuns: 500 },
    );
  });

  it('view width and height equal bbox', () => {
    fc.assert(
      fc.property(dimensions, ({ W, H }) => {
        const front = fc.sample(colorGrid(W, H), 1)[0];
        const back = fc.sample(colorGrid(W, H), 1)[0];
        let state = createPaper(W, H, front, back);
        const folds = makeFolds(state, 4);
        for (const fold of folds) {
          state = applyFold(state, fold);
        }
        const bounds = getBounds(state);
        const view = getVisibleGrid(state);
        expect(view.length).toBe(bounds.height);
        for (const row of view) {
          expect(row.length).toBe(bounds.width);
        }
      }),
      { numRuns: 500 },
    );
  });

  it('applying a fold then undo returns the start state', () => {
    fc.assert(
      fc.property(dimensions, ({ W, H }) => {
        const front = fc.sample(colorGrid(W, H), 1)[0];
        const back = fc.sample(colorGrid(W, H), 1)[0];
        const initial = createPaper(W, H, front, back);
        const session = createSession(initial);
        const valid = listValidFolds(initial);
        if (valid.length === 0) return;
        const fold = valid[Math.floor(Math.random() * valid.length)];
        const folded = foldSession(session, fold);
        const undone = undoFold(folded);
        expect(undone.current).toEqual(initial);
      }),
      { numRuns: 500 },
    );
  });
});
