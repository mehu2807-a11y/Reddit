import type { Face, Fold, FoldMode, PaperState, Piece } from '../types';
import { getBounds } from './paper';

export class FoldRuleError extends Error {
  public readonly code: 'INVALID_FOLD' | 'NOT_SOLVED';

  public constructor(code: 'INVALID_FOLD' | 'NOT_SOLVED', message: string) {
    super(message);
    this.name = 'FoldRuleError';
    this.code = code;
  }
}

export interface FoldValidation {
  readonly valid: boolean;
  readonly movingLength: number;
  readonly stayingLength: number;
}

function invalidFold(message = 'Invalid fold'): never {
  throw new FoldRuleError('INVALID_FOLD', message);
}

export function validateFold(state: PaperState, fold: Fold): FoldValidation {
  const bounds = getBounds(state);
  const alongStart = fold.axis === 'V' ? bounds.x0 : bounds.y0;
  const alongEnd = fold.axis === 'V' ? bounds.x1 : bounds.y1;
  if (!Number.isInteger(fold.k) || fold.k <= alongStart || fold.k > alongEnd) {
    return { valid: false, movingLength: 0, stayingLength: 0 };
  }

  const movesLowSide = fold.side === 'L' || fold.side === 'T';
  if (
    (fold.axis === 'V' && fold.side !== 'L' && fold.side !== 'R') ||
    (fold.axis === 'H' && fold.side !== 'T' && fold.side !== 'B') ||
    (fold.mode !== 'over' && fold.mode !== 'under')
  ) {
    return { valid: false, movingLength: 0, stayingLength: 0 };
  }

  const lowLength = fold.k - alongStart;
  const highLength = alongEnd - fold.k + 1;
  const movingLength = movesLowSide ? lowLength : highLength;
  const stayingLength = movesLowSide ? highLength : lowLength;
  return {
    valid: movingLength <= stayingLength,
    movingLength,
    stayingLength,
  };
}

export function isValidFold(state: PaperState, fold: Fold): boolean {
  return validateFold(state, fold).valid;
}

export function listValidFolds(state: PaperState): Fold[] {
  const bounds = getBounds(state);
  const folds: Fold[] = [];
  const modes = ['over', 'under'] as const;

  for (let k = bounds.x0 + 1; k <= bounds.x1; k += 1) {
    for (const side of ['L', 'R'] as const) {
      for (const mode of modes) {
        const fold: Fold = { axis: 'V', k, side, mode };
        if (isValidFold(state, fold)) {
          folds.push(fold);
        }
      }
    }
  }
  for (let k = bounds.y0 + 1; k <= bounds.y1; k += 1) {
    for (const side of ['T', 'B'] as const) {
      for (const mode of modes) {
        const fold: Fold = { axis: 'H', k, side, mode };
        if (isValidFold(state, fold)) {
          folds.push(fold);
        }
      }
    }
  }
  return folds;
}

function flip(face: Face): Face {
  return face === 'F' ? 'B' : 'F';
}

export function applyFold(state: PaperState, fold: Fold): PaperState {
  const validation = validateFold(state, fold);
  if (!validation.valid) {
    const moveUnit = validation.movingLength === 1 ? 'cell' : 'cells';
    const stayUnit = validation.stayingLength === 1 ? 'cell' : 'cells';
    return invalidFold(
      `Fold moves ${validation.movingLength} ${moveUnit} into ${validation.stayingLength} ${stayUnit}`,
    );
  }

  let minAll = Infinity;
  let maxAll = -Infinity;
  let minMoving = Infinity;
  let maxMoving = -Infinity;
  const moving = (piece: Piece): boolean =>
    fold.axis === 'V'
      ? fold.side === 'L'
        ? piece.x < fold.k
        : piece.x >= fold.k
      : fold.side === 'T'
        ? piece.y < fold.k
        : piece.y >= fold.k;

  for (const piece of state.pieces) {
    minAll = Math.min(minAll, piece.z);
    maxAll = Math.max(maxAll, piece.z);
    if (moving(piece)) {
      minMoving = Math.min(minMoving, piece.z);
      maxMoving = Math.max(maxMoving, piece.z);
    }
  }

  const transformed = state.pieces.map((piece): Piece => {
    if (!moving(piece)) {
      return piece;
    }
    return {
      ...piece,
      x: fold.axis === 'V' ? 2 * fold.k - 1 - piece.x : piece.x,
      y: fold.axis === 'H' ? 2 * fold.k - 1 - piece.y : piece.y,
      z:
        fold.mode === 'over'
          ? maxAll + 1 + (maxMoving - piece.z)
          : minAll - 1 - (piece.z - minMoving),
      up: flip(piece.up),
    };
  });

  const layers = [...new Set(transformed.map((piece) => piece.z))].sort((a, b) => a - b);
  const ranks = new Map(layers.map((z, rank) => [z, rank] as const));
  return {
    pieces: transformed.map((piece) => ({ ...piece, z: ranks.get(piece.z)! })),
  };
}

export interface SwipeFoldInput {
  readonly startNx: number;
  readonly startNy: number;
  readonly currentNx: number;
  readonly currentNy: number;
  readonly dx: number;
  readonly dy: number;
  readonly mode: FoldMode;
  readonly minMovePx?: number;
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

export function resolveSwipeFold(state: PaperState, input: SwipeFoldInput): Fold | null {
  const bounds = getBounds(state);
  const canVertical = bounds.width > 1;
  const canHorizontal = bounds.height > 1;
  if (!canVertical && !canHorizontal) return null;

  const threshold = input.minMovePx ?? 14;
  const absX = Math.abs(input.dx);
  const absY = Math.abs(input.dy);
  if (Math.hypot(absX, absY) < threshold) return null;

  let axis: 'V' | 'H';
  if (!canHorizontal) {
    if (absX < 8) return null;
    axis = 'V';
  } else if (!canVertical) {
    if (absY < 8) return null;
    axis = 'H';
  } else {
    axis = absX >= absY ? 'V' : 'H';
  }

  const alongStart = axis === 'V' ? bounds.x0 : bounds.y0;
  const alongEnd = axis === 'V' ? bounds.x1 : bounds.y1;
  const span = axis === 'V' ? bounds.width : bounds.height;
  const startCoord =
    alongStart + clamp01(axis === 'V' ? input.startNx : input.startNy) * span;
  const curCoord =
    alongStart + clamp01(axis === 'V' ? input.currentNx : input.currentNy) * span;
  const midCoord = (startCoord + curCoord) / 2;

  let bestFold: Fold | null = null;
  let bestDist = Infinity;
  for (let k = alongStart + 1; k <= alongEnd; k += 1) {
    const candidate: Fold =
      axis === 'V'
        ? { axis: 'V', k, side: input.dx >= 0 ? 'L' : 'R', mode: input.mode }
        : { axis: 'H', k, side: input.dy >= 0 ? 'T' : 'B', mode: input.mode };
    if (!isValidFold(state, candidate)) continue;
    const dist = Math.abs(k - midCoord);
    if (dist < bestDist - 1e-6) {
      bestDist = dist;
      bestFold = candidate;
    }
  }
  return bestFold;
}
