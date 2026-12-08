import type { Fold, PaperGrid, PaperState, ParResult } from '../types';
import { applyFold, listValidFolds } from './fold';
import { getVisibleGrid, gridsEqual, isSolved, stateKey } from './paper';
import { replayFolds } from './session';

export interface ParOptions {
  /** Maximum solution length; omit to search until the target is found. */
  readonly maxDepth?: number;
  /**
   * A verified path gives an upper bound. BFS then only explores strictly
   * shorter depths, avoiding a complete extra frontier at the known depth.
   */
  readonly knownSolution?: readonly Fold[];
}

interface SearchNode {
  readonly state: PaperState;
  readonly parent: SearchNode | null;
  readonly move: Fold | null;
  readonly depth: number;
}

function pathTo(node: SearchNode): Fold[] {
  const reversed: Fold[] = [];
  let current: SearchNode | null = node;
  while (current.parent !== null) {
    reversed.push(current.move!);
    current = current.parent;
  }
  return reversed.reverse();
}

export function findPar(initial: PaperState, target: PaperGrid, options: ParOptions = {}): ParResult | null {
  const maximum = options.maxDepth ?? Number.POSITIVE_INFINITY;
  const known = options.knownSolution;
  if (maximum < 0 || (known === undefined && maximum === 0 && !isSolved(initial, target))) {
    return null;
  }

  if (known !== undefined) {
    const knownResult = replayFolds(initial, known);
    if (!isSolved(knownResult, target)) {
      throw new Error('knownSolution does not produce the target');
    }
  }

  const root: SearchNode = { state: initial, parent: null, move: null, depth: 0 };
  if (gridsEqual(getVisibleGrid(initial), target)) {
    return { par: 0, solution: [], statesVisited: 1 };
  }
  if (maximum === 0 || (known !== undefined && known.length === 0)) {
    return null;
  }

  const searchDepth = known === undefined ? maximum : Math.min(maximum, known.length - 1);
  const queue: SearchNode[] = [root];
  const seen = new Set<string>([stateKey(initial)]);
  let head = 0;

  while (head < queue.length) {
    const node = queue[head];
    head += 1;
    if (node.depth >= searchDepth) {
      continue;
    }

    for (const fold of listValidFolds(node.state)) {
      const nextState = applyFold(node.state, fold);
      const key = stateKey(nextState);
      if (seen.has(key)) {
        continue;
      }
      seen.add(key);
      const next: SearchNode = {
        state: nextState,
        parent: node,
        move: fold,
        depth: node.depth + 1,
      };
      if (gridsEqual(getVisibleGrid(nextState), target)) {
        const solution = pathTo(next);
        return { par: solution.length, solution, statesVisited: seen.size };
      }
      queue.push(next);
    }
  }

  if (known !== undefined && known.length <= maximum) {
    return { par: known.length, solution: [...known], statesVisited: seen.size };
  }
  return null;
}
