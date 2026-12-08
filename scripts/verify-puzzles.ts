import { weekdayForPuzzle } from '../src/shared/date';
import { createPaper, findPar, getVisibleGrid, replayFolds } from '../src/shared/engine';
import { gridsEqual } from '../src/shared/engine/paper';
import type { FoldPuzzle, PaperGrid, TutorialPuzzle } from '../src/shared/types';
import {
  DIFFICULTY,
  generateDailyPuzzle,
  generateTutorials,
  generateUnlimitedPuzzle,
  puzzleSummary,
  targetPassesCheapRules,
  unlimitedRuleForLevel,
} from '../src/server/puzzles/generator';

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) {
    throw new Error(message);
  }
}

function gridDimensions(grid: PaperGrid): { width: number; height: number } {
  const height = grid.length;
  const width = grid[0]?.length ?? 0;
  assert(height > 0 && width > 0, 'Grid must not be empty');
  assert(grid.every((row) => row.length === width), 'Grid must be rectangular');
  return { width, height };
}

function verifyColors(grid: PaperGrid, label: string): void {
  for (const color of grid.flat()) {
    assert(Number.isInteger(color) && color >= 0 && color <= 3, `${label} uses a non-palette color`);
  }
}

function verifyGeneratedPuzzle(puzzle: FoldPuzzle, expectedN: number, expectedRule: (typeof DIFFICULTY)[keyof typeof DIFFICULTY], label: string): void {
  assert(puzzle.n === expectedN, `${label}: incorrect n`);
  assert(puzzle.W >= 3 && puzzle.W <= 5 && puzzle.H >= 3 && puzzle.H <= 5, `${label}: size outside 3x3..5x5`);
  assert(puzzle.W === expectedRule.W && puzzle.H === expectedRule.H, `${label}: wrong size`);
  assert(gridDimensions(puzzle.front).width === puzzle.W && gridDimensions(puzzle.front).height === puzzle.H, `${label}: invalid front`);
  assert(gridDimensions(puzzle.back).width === puzzle.W && gridDimensions(puzzle.back).height === puzzle.H, `${label}: invalid back`);
  verifyColors(puzzle.front, `${label} front`);
  verifyColors(puzzle.back, `${label} back`);
  const initialColors = new Set([...puzzle.front.flat(), ...puzzle.back.flat()]);
  assert(initialColors.size >= expectedRule.minColors && initialColors.size <= expectedRule.maxColors, `${label}: wrong color count`);
  assert(targetPassesCheapRules(puzzle.target, puzzle.front, expectedRule.minTargetArea), `${label}: target rule failed`);
  assert(puzzle.par >= expectedRule.minPar && puzzle.par <= expectedRule.maxPar, `${label}: par outside difficulty range`);
  assert(puzzle.solution.length === puzzle.par, `${label}: stored path is not par length`);

  const initial = createPaper(puzzle.W, puzzle.H, puzzle.front, puzzle.back);
  const replayed = replayFolds(initial, puzzle.solution);
  assert(gridsEqual(getVisibleGrid(replayed), puzzle.target), `${label}: stored path does not solve target`);
  const result = findPar(initial, puzzle.target, { knownSolution: puzzle.solution });
  assert(result !== null && result.par === puzzle.par, `${label}: recomputed par mismatch`);
}

export function verifyDailyPuzzle(puzzle: FoldPuzzle, expectedN: number): void {
  assert(puzzle.weekday === weekdayForPuzzle(expectedN), `Puzzle ${expectedN}: incorrect weekday`);
  verifyGeneratedPuzzle(puzzle, expectedN, DIFFICULTY[puzzle.weekday], `Daily #${expectedN}`);
}

export function verifyTutorial(puzzle: TutorialPuzzle, expectedId: number): void {
  assert(puzzle.id === expectedId, `Tutorial ${expectedId}: incorrect id`);
  assert(gridDimensions(puzzle.front).width === puzzle.W, `Tutorial ${expectedId}: invalid front`);
  assert(gridDimensions(puzzle.back).height === puzzle.H, `Tutorial ${expectedId}: invalid back`);
  verifyColors(puzzle.front, `Tutorial ${expectedId} front`);
  verifyColors(puzzle.back, `Tutorial ${expectedId} back`);
  const initial = createPaper(puzzle.W, puzzle.H, puzzle.front, puzzle.back);
  const replayed = replayFolds(initial, puzzle.solution);
  assert(gridsEqual(getVisibleGrid(replayed), puzzle.target), `Tutorial ${expectedId}: bad path`);
  const result = findPar(initial, puzzle.target, { knownSolution: puzzle.solution });
  assert(result !== null && result.par === puzzle.par, `Tutorial ${expectedId}: wrong par`);
}

const dailyCount = 400;
const unlimitedCount = 50;

const dailies: FoldPuzzle[] = [];
for (let n = 1; n <= dailyCount; n += 1) {
  const puzzle = generateDailyPuzzle(n);
  verifyDailyPuzzle(puzzle, n);
  dailies.push(puzzle);
}

for (let level = 1; level <= unlimitedCount; level += 1) {
  const puzzle = generateUnlimitedPuzzle(level);
  verifyGeneratedPuzzle(puzzle, level, unlimitedRuleForLevel(level), `Unlimited #${level}`);
}

const tutorials = generateTutorials();
tutorials.forEach((tutorial, index) => verifyTutorial(tutorial, index + 1));

console.log(`Verified ${dailies.length} daily puzzles, ${unlimitedCount} unlimited 3x3–5x5 puzzles, and ${tutorials.length} tutorials.`);
for (const line of puzzleSummary(dailies)) {
  console.log(line);
}
