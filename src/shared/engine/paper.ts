import type {
  Bounds,
  Face,
  PaperGrid,
  PaperState,
  Piece,
  VisibleCell,
} from '../types';

export function createPaper(width: number, height: number, front: PaperGrid, back: PaperGrid): PaperState {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1) {
    throw new RangeError('Paper dimensions must be positive integers');
  }
  if (front.length !== height || back.length !== height) {
    throw new RangeError('Front and back grids must match the paper height');
  }

  const pieces: Piece[] = [];
  for (let y = 0; y < height; y += 1) {
    if (front[y].length !== width || back[y].length !== width) {
      throw new RangeError('Front and back grids must be rectangular and match the paper width');
    }
    for (let x = 0; x < width; x += 1) {
      pieces.push({
        ox: x,
        oy: y,
        x,
        y,
        z: 0,
        up: 'F',
        front: front[y][x],
        back: back[y][x],
      });
    }
  }
  return { pieces };
}

export function getBounds(state: PaperState): Bounds {
  if (state.pieces.length === 0) {
    throw new RangeError('Paper must contain at least one piece');
  }
  const first = state.pieces[0];
  let x0 = first.x;
  let x1 = first.x;
  let y0 = first.y;
  let y1 = first.y;
  for (let index = 1; index < state.pieces.length; index += 1) {
    const piece = state.pieces[index];
    x0 = Math.min(x0, piece.x);
    x1 = Math.max(x1, piece.x);
    y0 = Math.min(y0, piece.y);
    y1 = Math.max(y1, piece.y);
  }
  return { x0, x1, y0, y1, width: x1 - x0 + 1, height: y1 - y0 + 1 };
}

export function getVisibleCells(state: PaperState): readonly (readonly VisibleCell[])[] {
  const bounds = getBounds(state);
  const visible = new Map<string, VisibleCell>();
  for (const piece of state.pieces) {
    const key = `${piece.x},${piece.y}`;
    const previous = visible.get(key);
    if (previous === undefined || piece.z > previous.z) {
      visible.set(key, {
        color: piece.up === 'F' ? piece.front : piece.back,
        up: piece.up,
        z: piece.z,
      });
    }
  }

  const grid: VisibleCell[][] = [];
  for (let y = bounds.y0; y <= bounds.y1; y += 1) {
    const row: VisibleCell[] = [];
    for (let x = bounds.x0; x <= bounds.x1; x += 1) {
      const cell = visible.get(`${x},${y}`);
      if (cell === undefined) {
        throw new Error('Folded paper is not a full rectangle');
      }
      row.push(cell);
    }
    grid.push(row);
  }
  return grid;
}

export function getVisibleGrid(state: PaperState): number[][] {
  return getVisibleCells(state).map((row) => row.map((cell) => cell.color));
}

export function getVisibleFaces(state: PaperState): Face[][] {
  return getVisibleCells(state).map((row) => row.map((cell) => cell.up));
}

export function getStackCounts(state: PaperState): number[][] {
  const bounds = getBounds(state);
  const counts = Array.from({ length: bounds.height }, () => Array<number>(bounds.width).fill(0));
  for (const piece of state.pieces) {
    counts[piece.y - bounds.y0][piece.x - bounds.x0] += 1;
  }
  return counts;
}

export function gridsEqual(left: PaperGrid, right: PaperGrid): boolean {
  return (
    left.length === right.length &&
    left.every(
      (row, y) => row.length === right[y].length && row.every((color, x) => color === right[y][x]),
    )
  );
}

export function isSolved(state: PaperState, target: PaperGrid): boolean {
  return gridsEqual(getVisibleGrid(state), target);
}

/**
 * Canonical BFS identity: sorted (ox, oy, x, y, z, up) tuples. Original colors
 * are immutable functions of (ox, oy), so they need not be repeated in the key.
 */
export function stateKey(state: PaperState): string {
  const sorted = [...state.pieces].sort(
    (left, right) =>
      left.oy - right.oy ||
      left.ox - right.ox ||
      left.y - right.y ||
      left.x - right.x ||
      left.z - right.z ||
      left.up.localeCompare(right.up),
  );
  return sorted
    .map((piece) => `${piece.ox},${piece.oy},${piece.x},${piece.y},${piece.z},${piece.up}`)
    .join(';');
}
