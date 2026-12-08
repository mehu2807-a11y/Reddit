import { weekdayForPuzzle } from '../../shared/date';
import {
  applyFold,
  createPaper,
  findPar,
  getVisibleGrid,
  isSolved,
  listValidFolds,
} from '../../shared/engine';
import { mulberry32, pick, randomInt, shuffled } from '../../shared/rng';
import type {
  ClientFoldPuzzle,
  Fold,
  FoldPuzzle,
  PaperColor,
  PaperGrid,
  TutorialPuzzle,
  Weekday,
} from '../../shared/types';

export interface DifficultyRule {
  readonly W: number;
  readonly H: number;
  readonly minScramble: number;
  readonly maxScramble: number;
  readonly minPar: number;
  readonly maxPar: number;
  readonly minTargetArea: number;
  readonly minColors: number;
  readonly maxColors: number;
}

export const DIFFICULTY: Readonly<Record<Weekday, DifficultyRule>> = {
  Mon: { W: 3, H: 3, minScramble: 2, maxScramble: 2, minPar: 2, maxPar: 2, minTargetArea: 2, minColors: 3, maxColors: 3 },
  Tue: { W: 3, H: 3, minScramble: 2, maxScramble: 3, minPar: 2, maxPar: 3, minTargetArea: 2, minColors: 3, maxColors: 3 },
  Wed: { W: 4, H: 3, minScramble: 3, maxScramble: 3, minPar: 3, maxPar: 3, minTargetArea: 2, minColors: 3, maxColors: 4 },
  Thu: { W: 4, H: 4, minScramble: 3, maxScramble: 4, minPar: 3, maxPar: 4, minTargetArea: 2, minColors: 4, maxColors: 4 },
  Fri: { W: 4, H: 4, minScramble: 4, maxScramble: 4, minPar: 4, maxPar: 4, minTargetArea: 2, minColors: 4, maxColors: 4 },
  Sat: { W: 5, H: 4, minScramble: 4, maxScramble: 5, minPar: 4, maxPar: 5, minTargetArea: 2, minColors: 4, maxColors: 4 },
  Sun: { W: 5, H: 5, minScramble: 5, maxScramble: 5, minPar: 5, maxPar: 5, minTargetArea: 2, minColors: 4, maxColors: 4 },
};

export const UNLIMITED_TIERS: readonly DifficultyRule[] = [
  { W: 3, H: 3, minScramble: 2, maxScramble: 3, minPar: 2, maxPar: 3, minTargetArea: 2, minColors: 3, maxColors: 3 },
  { W: 4, H: 3, minScramble: 3, maxScramble: 3, minPar: 3, maxPar: 3, minTargetArea: 2, minColors: 3, maxColors: 4 },
  { W: 4, H: 4, minScramble: 3, maxScramble: 4, minPar: 3, maxPar: 4, minTargetArea: 2, minColors: 4, maxColors: 4 },
  { W: 5, H: 4, minScramble: 4, maxScramble: 5, minPar: 4, maxPar: 5, minTargetArea: 2, minColors: 4, maxColors: 4 },
  { W: 5, H: 5, minScramble: 4, maxScramble: 5, minPar: 4, maxPar: 5, minTargetArea: 2, minColors: 4, maxColors: 4 },
];

const MAX_PUZZLE_CACHE = 128;
const puzzleCache = new Map<string, FoldPuzzle>();
let cachedTutorials: readonly TutorialPuzzle[] | null = null;

function rememberPuzzle(key: string, puzzle: FoldPuzzle): void {
  if (puzzleCache.size >= MAX_PUZZLE_CACHE) {
    const oldest = puzzleCache.keys().next().value;
    if (oldest !== undefined) {
      puzzleCache.delete(oldest);
    }
  }
  puzzleCache.set(key, puzzle);
}

export function isUnfoldedSubrectangle(target: PaperGrid, front: PaperGrid): boolean {
  const height = target.length;
  const width = target[0]?.length ?? 0;
  if (height === 0 || width === 0 || target.some((row) => row.length !== width)) {
    return false;
  }
  for (let y0 = 0; y0 + height <= front.length; y0 += 1) {
    for (let x0 = 0; x0 + width <= (front[0]?.length ?? 0); x0 += 1) {
      let equal = true;
      for (let y = 0; y < height && equal; y += 1) {
        for (let x = 0; x < width; x += 1) {
          if (target[y][x] !== front[y0 + y][x0 + x]) {
            equal = false;
            break;
          }
        }
      }
      if (equal) {
        return true;
      }
    }
  }
  return false;
}

export function targetPassesCheapRules(target: PaperGrid, front: PaperGrid, minimumArea: number): boolean {
  const height = target.length;
  const width = target[0]?.length ?? 0;
  const area = width * height;
  if (area < minimumArea || height === 0 || width === 0 || target.some((row) => row.length !== width)) {
    return false;
  }
  const counts = new Map<PaperColor, number>();
  for (const color of target.flat()) {
    counts.set(color, (counts.get(color) ?? 0) + 1);
  }
  if (counts.size < 2 || Math.max(...counts.values()) > area * 0.6) {
    return false;
  }
  return !isUnfoldedSubrectangle(target, front);
}

function randomGrid(random: () => number, width: number, height: number, activeColors: readonly number[]): PaperGrid {
  const cells = Array.from({ length: width * height }, () => pick(random, activeColors));
  const required = shuffled(random, activeColors);
  for (let index = 0; index < required.length; index += 1) {
    cells[index] = required[index]!;
  }
  const mixed = shuffled(random, cells);
  return Array.from({ length: height }, (_, y) => mixed.slice(y * width, (y + 1) * width));
}

function generateWithRule(
  n: number,
  weekday: Weekday,
  rule: DifficultyRule,
  seedForAttempt: (attempt: number) => number,
): FoldPuzzle {
  for (let attempt = 0; attempt < 5_000; attempt += 1) {
    const random = mulberry32(seedForAttempt(attempt));
    const colorCount = randomInt(random, rule.minColors, rule.maxColors);
    const activeColors = shuffled(random, [0, 1, 2, 3]).slice(0, colorCount);
    const front = randomGrid(random, rule.W, rule.H, activeColors);
    const back = randomGrid(random, rule.W, rule.H, activeColors);
    const initial = createPaper(rule.W, rule.H, front, back);
    const scrambleLength = randomInt(random, rule.minScramble, rule.maxScramble);
    const scramble: Fold[] = [];
    let state = initial;
    for (let step = 0; step < scrambleLength; step += 1) {
      const fold = pick(random, listValidFolds(state));
      scramble.push(fold);
      state = applyFold(state, fold);
    }
    const target = getVisibleGrid(state);
    if (!targetPassesCheapRules(target, front, rule.minTargetArea)) {
      continue;
    }

    const result = findPar(initial, target, { knownSolution: scramble, maxDepth: rule.maxPar });
    if (result === null || result.par < rule.minPar || result.par > rule.maxPar) {
      continue;
    }
    return {
      n,
      weekday,
      W: rule.W,
      H: rule.H,
      front,
      back,
      target,
      par: result.par,
      solution: result.solution,
    };
  }
  throw new Error(`Could not generate Fold puzzle ${n} (${rule.W}x${rule.H}) after 5,000 attempts`);
}

export function generateDailyPuzzle(n: number): FoldPuzzle {
  if (!Number.isInteger(n) || n < 1) {
    throw new RangeError('Daily puzzle number must be a positive integer');
  }
  const key = `d:${n}`;
  const cached = puzzleCache.get(key);
  if (cached) return cached;

  const weekday = weekdayForPuzzle(n);
  const rule = DIFFICULTY[weekday];
  const puzzle = generateWithRule(
    n,
    weekday,
    rule,
    (attempt) => (attempt === 0 ? n : n * 1_000 + attempt),
  );
  rememberPuzzle(key, puzzle);
  return puzzle;
}

export function unlimitedRuleForLevel(level: number): DifficultyRule {
  if (!Number.isInteger(level) || level < 1) {
    throw new RangeError('Unlimited puzzle level must be a positive integer');
  }
  return UNLIMITED_TIERS[(level - 1) % UNLIMITED_TIERS.length];
}

export function generateUnlimitedPuzzle(level: number): FoldPuzzle {
  if (!Number.isInteger(level) || level < 1) {
    throw new RangeError('Unlimited puzzle level must be a positive integer');
  }
  const key = `u:${level}`;
  const cached = puzzleCache.get(key);
  if (cached) return cached;

  const rule = unlimitedRuleForLevel(level);
  const weekday = weekdayForPuzzle(level);
  const puzzle = generateWithRule(
    level,
    weekday,
    rule,
    (attempt) => (10_000_000 + level * 1_009 + attempt * 7_919) >>> 0,
  );
  rememberPuzzle(key, puzzle);
  return puzzle;
}

function tutorial(
  id: number,
  front: PaperGrid,
  back: PaperGrid,
  folds: readonly Fold[],
): TutorialPuzzle {
  const H = front.length;
  const W = front[0].length;
  const initial = createPaper(W, H, front, back);
  let state = initial;
  for (const fold of folds) {
    state = applyFold(state, fold);
  }
  const target = getVisibleGrid(state);
  const result = findPar(initial, target, { maxDepth: folds.length });
  if (result === null || !isSolved(state, target)) {
    throw new Error(`Invalid fixed tutorial ${id}`);
  }
  return { id, W, H, front, back, target, par: result.par, solution: result.solution };
}

export function generateTutorials(): TutorialPuzzle[] {
  if (cachedTutorials) {
    return [...cachedTutorials];
  }
  cachedTutorials = [
    tutorial(1, [[0, 1]], [[0, 1]], [{ axis: 'V', k: 1, side: 'L', mode: 'over' }]),
    tutorial(2, [[0, 1]], [[2, 3]], [{ axis: 'V', k: 1, side: 'L', mode: 'over' }]),
    tutorial(3, [[0, 1, 2]], [[0, 1, 2]], [{ axis: 'V', k: 1, side: 'L', mode: 'under' }]),
    tutorial(
      4,
      [[0, 1], [2, 3]],
      [[3, 2], [1, 0]],
      [
        { axis: 'V', k: 1, side: 'L', mode: 'over' },
        { axis: 'H', k: 1, side: 'T', mode: 'over' },
      ],
    ),
    tutorial(
      5,
      [[0, 1, 2], [2, 3, 0]],
      [[3, 2, 1], [0, 1, 3]],
      [
        { axis: 'V', k: 1, side: 'L', mode: 'over' },
        { axis: 'H', k: 1, side: 'T', mode: 'under' },
      ],
    ),
  ];
  return [...cachedTutorials];
}

export function toClientPuzzle(puzzle: FoldPuzzle | TutorialPuzzle): ClientFoldPuzzle {
  return {
    W: puzzle.W,
    H: puzzle.H,
    front: puzzle.front,
    back: puzzle.back,
    target: puzzle.target,
    par: puzzle.par,
  };
}

export function loadClientTutorials(): ClientFoldPuzzle[] {
  return generateTutorials().map(toClientPuzzle);
}

export function puzzleSummary(puzzles: readonly FoldPuzzle[]): string[] {
  const weekdays: readonly Weekday[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  return weekdays.map((weekday) => {
    const entries = puzzles.filter((puzzle) => puzzle.weekday === weekday);
    const pars = entries.map((puzzle) => puzzle.par);
    const sizes = [...new Set(entries.map((puzzle) => `${puzzle.W}x${puzzle.H}`))].join(', ');
    const average = pars.reduce((sum, par) => sum + par, 0) / pars.length;
    return `${weekday}: ${entries.length} puzzles, ${sizes}, par ${Math.min(...pars)}–${Math.max(...pars)} (mean ${average.toFixed(2)})`;
  });
}
