export type Face = 'F' | 'B';
export type FoldAxis = 'V' | 'H';
export type VerticalFoldSide = 'L' | 'R';
export type HorizontalFoldSide = 'T' | 'B';
export type FoldSide = VerticalFoldSide | HorizontalFoldSide;
export type FoldMode = 'over' | 'under';

export type Fold =
  | {
      readonly axis: 'V';
      readonly k: number;
      readonly side: VerticalFoldSide;
      readonly mode: FoldMode;
    }
  | {
      readonly axis: 'H';
      readonly k: number;
      readonly side: HorizontalFoldSide;
      readonly mode: FoldMode;
    };

/** Colors are numeric in the engine; generated daily puzzles use palette IDs 0–3. */
export type PaperColor = number;
export type PaperGrid = readonly (readonly PaperColor[])[];

export interface Piece {
  readonly ox: number;
  readonly oy: number;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly up: Face;
  readonly front: PaperColor;
  readonly back: PaperColor;
}

export interface PaperState {
  readonly pieces: readonly Piece[];
}

export interface Bounds {
  readonly x0: number;
  readonly x1: number;
  readonly y0: number;
  readonly y1: number;
  readonly width: number;
  readonly height: number;
}

export interface VisibleCell {
  readonly color: PaperColor;
  readonly up: Face;
  readonly z: number;
}

export interface FoldSession {
  readonly initial: PaperState;
  readonly current: PaperState;
  readonly past: readonly PaperState[];
  readonly moves: readonly Fold[];
}

export interface ParResult {
  readonly par: number;
  readonly solution: readonly Fold[];
  readonly statesVisited: number;
}

export type Weekday = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';

export interface FoldPuzzle {
  readonly n: number;
  readonly weekday: Weekday;
  readonly W: number;
  readonly H: number;
  readonly front: PaperGrid;
  readonly back: PaperGrid;
  readonly target: PaperGrid;
  readonly par: number;
  readonly solution: readonly Fold[];
}

export interface TutorialPuzzle {
  readonly id: number;
  readonly W: number;
  readonly H: number;
  readonly front: PaperGrid;
  readonly back: PaperGrid;
  readonly target: PaperGrid;
  readonly par: number;
  readonly solution: readonly Fold[];
}

export interface PuzzleFile {
  readonly version: 1;
  readonly puzzles: readonly FoldPuzzle[];
  readonly tutorials: readonly TutorialPuzzle[];
}

export type ClientFoldPuzzle = Pick<
  FoldPuzzle,
  'W' | 'H' | 'front' | 'back' | 'target' | 'par'
>;

export interface FoldShareResult {
  readonly puzzleNumber: number;
  readonly par: number;
  readonly folds: number | null;
  readonly streak: number;
  readonly gaveUp?: boolean;
  readonly note?: string;
}

export interface UserSettings {
  readonly sound: boolean;
  readonly reducedMotion: boolean;
  readonly flairOptIn: boolean;
  readonly highContrast: boolean;
  readonly tutorialSeen?: boolean;
}

export interface FoldResultSummary {
  readonly puzzleNumber: number;
  readonly folds: number | null;
  readonly par: number;
  readonly elapsedMs: number;
  readonly gaveUp: boolean;
  readonly stars: 0 | 1 | 2 | 3;
  readonly starString: string;
  readonly totalFoldsIncludingUndone?: number;
  readonly freezeUsed?: boolean;
  readonly sizeLabel?: string;
}

export interface DistributionBucket {
  readonly bucket: string;
  readonly count: number;
}

export interface CommunityStats {
  readonly playersToday: number;
  readonly avgScore: number;
  readonly perfects: number;
  readonly distribution: readonly DistributionBucket[];
}

export interface UserStatsSummary {
  readonly played: number;
  readonly finished: number;
  readonly perfects: number;
  readonly totalStars: number;
  readonly unlimitedSolved: number;
  readonly curStreak: number;
  readonly maxStreak: number;
  readonly freezes: number;
  readonly freezeUsed: boolean;
  readonly rank: string;
  readonly nextRank: string | null;
  readonly rankProgress: number;
  readonly personalDist: Readonly<Record<string, number>>;
}

export interface UnlimitedPuzzlePayload {
  readonly level: number;
  readonly sizeLabel: string;
  readonly puzzle: ClientFoldPuzzle;
  readonly par: number;
  readonly unlimitedSolved: number;
  readonly totalStars: number;
}

export interface UnlimitedSubmitPayload {
  readonly result: FoldResultSummary;
  readonly level: number;
  readonly nextLevel: number;
  readonly alreadyScored: boolean;
  readonly rank: number | null;
  readonly totalPlayers: number;
  readonly totalStars: number;
  readonly unlimitedSolved: number;
  readonly rankInfo: {
    readonly name: string;
    readonly nextRank: string | null;
    readonly progress: number;
  };
}

export interface FoldInitData {
  readonly puzzleNumber: number;
  readonly dateISO: string;
  readonly isToday: boolean;
  readonly isArchive: boolean;
  readonly subredditName?: string;
  readonly puzzle: ClientFoldPuzzle;
  readonly par: number;
  readonly tutorials: readonly ClientFoldPuzzle[];
  readonly user: {
    readonly loggedIn: boolean;
    readonly username?: string;
    readonly settings: UserSettings;
    readonly stats?: UserStatsSummary;
    readonly streak: {
      readonly current: number;
      readonly max: number;
      readonly freezes: number;
      readonly freezeUsed: boolean;
    };
    readonly todayResult?: FoldResultSummary;
    readonly inProgress?: {
      readonly folds: number;
    };
  };
  readonly community: CommunityStats;
}

export type LeaderboardBoard = 'today' | 'unlimited' | 'practice' | 'week' | 'streak';

export interface LeaderboardEntry {
  readonly rank: number;
  readonly uid: string;
  readonly username: string;
  readonly score: number;
  readonly folds?: number;
  readonly timeMs?: number;
  readonly streak?: number;
  readonly totalStars?: number;
  readonly solvedCount?: number;
  readonly isCurrent?: boolean;
}
