import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  createPaper,
  createSession,
  foldSession,
  isSolved,
  listValidFolds,
  replayFolds,
  resetSession,
  undoFold,
} from '../shared/engine';
import { foldStars, starGlyphs } from '../shared/scoring';
import { buildFoldShare } from '../shared/share';
import type {
  CommunityStats,
  Fold,
  FoldInitData,
  FoldResultSummary,
  FoldSession,
  LeaderboardBoard,
  LeaderboardEntry,
  UnlimitedPuzzlePayload,
  UnlimitedSubmitPayload,
  UserSettings,
  UserStatsSummary,
} from '../shared/types';
import { playFoldSound, playUndoSound, playWinSound, vibrateFold, vibrateWin } from './audio/sound';
import { FoldSheet, type CreaseSelection } from './components/FoldSheet';
import {
  ConfirmModal,
  HelpModal,
  LeaderboardModal,
  SettingsModal,
  StatsModal,
} from './components/Modals';
import { PaperBoard } from './components/PaperBoard';
import {
  FlipViewIcon,
  FoldWordmark,
  HelpIcon,
  InfinityIcon,
  ResetIcon,
  SettingsIcon,
  TrophyIcon,
  UndoIcon,
} from './components/PaperIcons';
import { ResultCard } from './components/ResultCard';
import { TutorialView } from './components/TutorialView';
import { STRINGS } from './strings';
import './styles.css';

type LoadState = 'loading' | 'ready' | 'error';

const TUTORIAL_STORAGE_KEY = 'fold-daily:tutorial-seen';

async function api<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options?.headers },
  });
  const payload = (await response.json()) as {
    ok: boolean;
    data?: T;
    error?: { code?: string; message?: string };
  };
  if (!response.ok || !payload.ok || payload.data === undefined) {
    throw new Error(payload.error?.message ?? `Request failed (${response.status})`);
  }
  return payload.data;
}

function osReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

function Game(): React.JSX.Element {
  const [loadState, setLoadState] = useState<LoadState>('loading');
  const [loadError, setLoadError] = useState<string>(STRINGS.offlineError);
  const [init, setInit] = useState<FoldInitData | null>(null);
  const [session, setSession] = useState<FoldSession | null>(null);
  const [practiceMode, setPracticeMode] = useState(false);
  const [unlimitedMode, setUnlimitedMode] = useState(false);
  const [unlimitedPuzzle, setUnlimitedPuzzle] = useState<UnlimitedPuzzlePayload | null>(null);
  const [unlimitedResult, setUnlimitedResult] = useState<FoldResultSummary | null>(null);
  const [unlimitedRank, setUnlimitedRank] = useState<{ rank: number | null; total: number }>({
    rank: null,
    total: 0,
  });
  const [totalCareerStars, setTotalCareerStars] = useState<number | undefined>(undefined);
  const [unlimitedSolvedCount, setUnlimitedSolvedCount] = useState<number>(0);
  const [loadingNextPuzzle, setLoadingNextPuzzle] = useState(false);
  const [showSwipeCoach, setShowSwipeCoach] = useState(false);
  const [showTutorial, setShowTutorial] = useState(false);

  const [selectedCrease, setSelectedCrease] = useState<CreaseSelection | null>(null);
  const [previewFold, setPreviewFold] = useState<Fold | null>(null);
  const [animatingFold, setAnimatingFold] = useState<Fold | null>(null);
  const [flippedView, setFlippedView] = useState(false);
  const [totalFoldsWithUndone, setTotalFoldsWithUndone] = useState(0);
  const [announcement, setAnnouncement] = useState('');

  const [officialResult, setOfficialResult] = useState<FoldResultSummary | null>(null);
  const [practiceResult, setPracticeResult] = useState<FoldResultSummary | null>(null);
  const [rankInfo, setRankInfo] = useState<{ rank: number | null; total: number }>({
    rank: null,
    total: 0,
  });
  const [community, setCommunity] = useState<CommunityStats>({
    playersToday: 0,
    avgScore: 0,
    perfects: 0,
    distribution: [],
  });
  const [streakCount, setStreakCount] = useState(0);
  const [freezeUsed, setFreezeUsed] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  const [replayingMoves, setReplayingMoves] = useState(false);

  const [settings, setSettings] = useState<UserSettings>({
    sound: false,
    reducedMotion: osReducedMotion(),
    flairOptIn: false,
    highContrast: false,
    tutorialSeen: false,
  });

  const [showHelp, setShowHelp] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [statsData, setStatsData] = useState<UserStatsSummary | null>(null);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [leaderboardTab, setLeaderboardTab] = useState<LeaderboardBoard>('today');
  const [leaderboardEntries, setLeaderboardEntries] = useState<readonly LeaderboardEntry[]>([]);
  const [leaderboardPuzzleNumber, setLeaderboardPuzzleNumber] = useState<number | undefined>(
    undefined,
  );
  const [leaderboardError, setLeaderboardError] = useState<string | null>(null);
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [sharePosting, setSharePosting] = useState(false);
  const [shareNote, setShareNote] = useState('');
  const [sharePermalink, setSharePermalink] = useState<string | null>(null);
  const [shareError, setShareError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [retryingSubmit, setRetryingSubmit] = useState(false);
  const [confirmAction, setConfirmAction] = useState<'reset' | 'giveUp' | null>(null);

  const officialStarted = useRef(false);
  const startPromiseRef = useRef<Promise<void> | null>(null);
  const submittingRef = useRef(false);
  const pendingSubmitRef = useRef<{
    kind: 'official' | 'unlimited' | 'practice';
    moves: readonly Fold[];
    totalCount: number;
    unlimitedLevel?: number;
  } | null>(null);
  const replayTimersRef = useRef<number[]>([]);

  const clearReplayTimers = useCallback(() => {
    for (const id of replayTimersRef.current) {
      window.clearTimeout(id);
    }
    replayTimersRef.current = [];
  }, []);

  const loadGame = useCallback(async () => {
    setLoadState('loading');
    officialStarted.current = false;
    startPromiseRef.current = null;
    submittingRef.current = false;
    try {
      const data = await api<FoldInitData>('/api/init');
      setInit(data);
      setCommunity(data.community);
      setStreakCount(data.user.streak.current);
      setFreezeUsed(data.user.streak.freezeUsed);
      setSettings({
        ...data.user.settings,
        reducedMotion: data.user.settings.reducedMotion || osReducedMotion(),
      });

      const initialPaper = createPaper(
        data.puzzle.W,
        data.puzzle.H,
        data.puzzle.front,
        data.puzzle.back,
      );
      let nextSession = createSession(initialPaper);

      if (data.user.loggedIn && data.isToday && !data.user.todayResult && data.user.inProgress) {
        try {
          const prog = await api<{ folds: Fold[] }>('/api/official/progress');
          if (prog.folds.length > 0) {
            const restoredPaper = replayFolds(initialPaper, prog.folds);
            nextSession = {
              initial: initialPaper,
              current: restoredPaper,
              past: prog.folds.reduce<FoldSession['past'][number][]>(
                (acc, fold) => {
                  const prev = acc.at(-1) ?? initialPaper;
                  acc.push(replayFolds(prev, [fold]));
                  return acc;
                },
                [],
              ).slice(0, -1),
              moves: prog.folds,
            };
            officialStarted.current = true;
          }
        } catch {
          // Safe fallback to clean paper
        }
      }

      setSession(nextSession);
      setUnlimitedMode(false);
      setUnlimitedPuzzle(null);
      setUnlimitedResult(null);
      setUnlimitedRank({ rank: null, total: 0 });
      setTotalCareerStars(data.user.stats?.totalStars);
      setUnlimitedSolvedCount(data.user.stats?.unlimitedSolved ?? 0);
      setOfficialResult(data.user.todayResult ?? null);
      setPracticeResult(null);
      setPracticeMode(!data.isToday || data.isArchive);
      setSubmitError(null);
      pendingSubmitRef.current = null;
      setAnnouncement('');

      const hasPlayedBefore = (data.user.stats?.played ?? 0) > 0;
      const isFreshVisitor = data.user.loggedIn
        ? !data.user.todayResult &&
          !data.user.inProgress &&
          !data.user.settings.tutorialSeen &&
          !hasPlayedBefore
        : !data.user.todayResult &&
          window.localStorage.getItem(TUTORIAL_STORAGE_KEY) !== 'true';
      setShowSwipeCoach(isFreshVisitor);
      setShowTutorial(false);

      if (data.user.todayResult && data.user.loggedIn) {
        try {
          const lb = await api<{ entries: LeaderboardEntry[] }>('/api/leaderboard?board=today');
          const me = lb.entries.find((e) => e.isCurrent);
          if (me) {
            setRankInfo({ rank: me.rank, total: Math.max(lb.entries.length, data.community.playersToday) });
          }
        } catch {
          // Non-fatal
        }
      }

      setLoadState('ready');
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : STRINGS.offlineError);
      setLoadState('error');
    }
  }, []);

  useEffect(() => {
    void loadGame();
    return () => clearReplayTimers();
  }, [loadGame, clearReplayTimers]);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.reducedMotion = settings.reducedMotion ? 'true' : 'false';
    root.dataset.highContrast = settings.highContrast ? 'true' : 'false';
  }, [settings.reducedMotion, settings.highContrast]);

  const handleSettingsChange = useCallback(
    async (patch: Partial<UserSettings>) => {
      const next = { ...settings, ...patch };
      setSettings(next);
      if (init?.user.loggedIn) {
        try {
          await api('/api/settings', { method: 'POST', body: JSON.stringify(patch) });
        } catch {
          // Keep optimistic UI state
        }
      }
    },
    [settings, init],
  );

  const dismissSwipeCoach = useCallback(() => {
    if (!showSwipeCoach) return;
    setShowSwipeCoach(false);
    window.localStorage.setItem(TUTORIAL_STORAGE_KEY, 'true');
    if (init?.user.loggedIn && !settings.tutorialSeen) {
      void handleSettingsChange({ tutorialSeen: true });
    }
  }, [showSwipeCoach, init, settings.tutorialSeen, handleSettingsChange]);

  const ensureOfficialStarted = useCallback(async () => {
    if (
      !init ||
      !init.isToday ||
      !init.user.loggedIn ||
      Boolean(officialResult) ||
      practiceMode ||
      unlimitedMode
    ) {
      return;
    }
    if (startPromiseRef.current) {
      await startPromiseRef.current;
      return;
    }
    if (officialStarted.current) return;
    officialStarted.current = true;
    const req = (async () => {
      try {
        await api('/api/official/start', { method: 'POST', body: '{}' });
      } catch {
        officialStarted.current = false;
      } finally {
        startPromiseRef.current = null;
      }
    })();
    startPromiseRef.current = req;
    await req;
  }, [init, officialResult, practiceMode, unlimitedMode]);

  const saveOfficialProgress = useCallback(
    async (moves: readonly Fold[]) => {
      if (
        !init ||
        !init.isToday ||
        !init.user.loggedIn ||
        Boolean(officialResult) ||
        practiceMode ||
        unlimitedMode
      ) {
        return;
      }
      try {
        await ensureOfficialStarted();
        await api('/api/official/progress', {
          method: 'POST',
          body: JSON.stringify({ folds: moves }),
        });
      } catch {
        // Non-fatal
      }
    },
    [init, officialResult, practiceMode, unlimitedMode, ensureOfficialStarted],
  );

  const submitRunToServer = useCallback(
    async (payload: {
      kind: 'official' | 'unlimited' | 'practice';
      moves: readonly Fold[];
      totalCount: number;
      unlimitedLevel?: number;
    }): Promise<number | undefined> => {
      if (!init) return undefined;
      if (payload.kind === 'unlimited' && payload.unlimitedLevel !== undefined) {
        const submitUnlimited = () =>
          api<UnlimitedSubmitPayload>('/api/unlimited/submit', {
            method: 'POST',
            body: JSON.stringify({
              level: payload.unlimitedLevel,
              folds: payload.moves,
            }),
          });

        let data: UnlimitedSubmitPayload;
        try {
          data = await submitUnlimited();
        } catch {
          await new Promise((resolve) => window.setTimeout(resolve, 1100));
          data = await submitUnlimited();
        }
        setUnlimitedResult(data.result);
        setUnlimitedRank({ rank: data.rank, total: data.totalPlayers });
        setTotalCareerStars(data.totalStars);
        setUnlimitedSolvedCount(data.unlimitedSolved);
        pendingSubmitRef.current = null;
        setSubmitError(null);
        return data.unlimitedSolved;
      }

      if (payload.kind === 'official') {
        await ensureOfficialStarted();
        const submitOfficial = () =>
          api<{
            result: FoldResultSummary;
            rank: number | null;
            totalPlayers: number;
            community: CommunityStats;
            streak: { current: number; max: number; freezes: number; freezeUsed: boolean };
          }>('/api/official/submit', {
            method: 'POST',
            body: JSON.stringify({
              folds: payload.moves,
              totalFoldsIncludingUndone: payload.totalCount,
            }),
          });

        let data: Awaited<ReturnType<typeof submitOfficial>>;
        try {
          data = await submitOfficial();
        } catch {
          await new Promise((resolve) => window.setTimeout(resolve, 1100));
          await ensureOfficialStarted();
          data = await submitOfficial();
        }
        setOfficialResult(data.result);
        setCommunity(data.community);
        setStreakCount(data.streak.current);
        setFreezeUsed(data.streak.freezeUsed);
        setRankInfo({ rank: data.rank, total: data.totalPlayers });
        setTotalCareerStars((prev) => (prev ?? 0) + data.result.stars);
        pendingSubmitRef.current = null;
        setSubmitError(null);
        return undefined;
      }

      const submitPractice = () =>
        api<{
          result: { folds: number; par: number; stars: 0 | 1 | 2 | 3; starString: string };
          rank: number;
          totalPlayers?: number;
        }>('/api/practice/submit', {
          method: 'POST',
          body: JSON.stringify({ folds: payload.moves }),
        });

      let data: Awaited<ReturnType<typeof submitPractice>>;
      try {
        data = await submitPractice();
      } catch {
        await new Promise((resolve) => window.setTimeout(resolve, 1100));
        data = await submitPractice();
      }
      const summary: FoldResultSummary = {
        puzzleNumber: init.puzzleNumber,
        folds: data.result.folds,
        par: data.result.par,
        elapsedMs: 0,
        gaveUp: false,
        stars: data.result.stars,
        starString: data.result.starString,
      };
      if (practiceMode) {
        setPracticeResult(summary);
      } else {
        setOfficialResult(summary);
      }
      setRankInfo({ rank: data.rank || null, total: data.totalPlayers ?? 0 });
      pendingSubmitRef.current = null;
      setSubmitError(null);
      return undefined;
    },
    [init, ensureOfficialStarted, practiceMode],
  );

  const handleRetrySubmit = useCallback(async () => {
    const pending = pendingSubmitRef.current;
    if (!pending || retryingSubmit) return;
    setRetryingSubmit(true);
    try {
      await submitRunToServer(pending);
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Unable to reach leaderboard server');
    } finally {
      setRetryingSubmit(false);
    }
  }, [retryingSubmit, submitRunToServer]);

  const finalizeWin = useCallback(
    async (finalSession: FoldSession, totalCount: number) => {
      if (!init || submittingRef.current) return;
      submittingRef.current = true;
      const isUnlimitedRun = unlimitedMode && Boolean(unlimitedPuzzle) && !practiceMode;
      const isOfficialRun =
        !unlimitedMode && init.isToday && init.user.loggedIn && !officialResult && !practiceMode;
      const pendingPayload =
        isUnlimitedRun && unlimitedPuzzle
          ? {
              kind: 'unlimited' as const,
              moves: finalSession.moves,
              totalCount,
              unlimitedLevel: unlimitedPuzzle.level,
            }
          : isOfficialRun
            ? {
                kind: 'official' as const,
                moves: finalSession.moves,
                totalCount,
              }
            : {
                kind: 'practice' as const,
                moves: finalSession.moves,
                totalCount,
              };

      const makeLocalSummary = (): FoldResultSummary => {
        const targetPar = unlimitedMode && unlimitedPuzzle ? unlimitedPuzzle.par : init.par;
        const targetNum = unlimitedMode && unlimitedPuzzle ? unlimitedPuzzle.level : init.puzzleNumber;
        const stars = foldStars(finalSession.moves.length, targetPar);
        return {
          puzzleNumber: targetNum,
          folds: finalSession.moves.length,
          par: targetPar,
          elapsedMs: 0,
          gaveUp: false,
          stars,
          starString: starGlyphs(stars),
          ...(unlimitedMode && unlimitedPuzzle ? { sizeLabel: unlimitedPuzzle.sizeLabel } : {}),
        };
      };

      try {
        playWinSound(settings.sound);
        vibrateWin(settings.reducedMotion);
        setShowConfetti(true);
        setSubmitError(null);

        if (!init.user.loggedIn) {
          pendingSubmitRef.current = null;
          const localSummary = makeLocalSummary();
          if (practiceMode) {
            setPracticeResult(localSummary);
          } else if (unlimitedMode) {
            setUnlimitedResult(localSummary);
          } else {
            setOfficialResult(localSummary);
          }
          return;
        }

        pendingSubmitRef.current = pendingPayload;
        await submitRunToServer(pendingPayload);
      } catch (error) {
        // Fallback: show completion summary + visible sync warning with retry action
        const fallback = makeLocalSummary();
        if (practiceMode) {
          setPracticeResult(fallback);
        } else if (unlimitedMode) {
          setUnlimitedResult(fallback);
        } else {
          setOfficialResult(fallback);
        }
        const msg = error instanceof Error ? error.message : 'Unable to save score online';
        setSubmitError(msg);
        setAnnouncement(msg);
      } finally {
        submittingRef.current = false;
      }
    },
    [
      init,
      officialResult,
      practiceMode,
      unlimitedMode,
      unlimitedPuzzle,
      settings.sound,
      settings.reducedMotion,
      submitRunToServer,
    ],
  );

  const handleChooseFold = useCallback(
    (fold: Fold) => {
      if (!session || !init || Boolean(animatingFold) || replayingMoves) return;
      if (!unlimitedMode && officialResult && !practiceMode) return;
      if (unlimitedMode && unlimitedResult && !practiceMode) return;
      if (practiceResult) return;

      void ensureOfficialStarted();
      dismissSwipeCoach();
      const currentTarget = unlimitedMode && unlimitedPuzzle ? unlimitedPuzzle.puzzle.target : init.puzzle.target;
      const nextSession = foldSession(session, fold);
      const nextTotal = totalFoldsWithUndone + 1;

      setSelectedCrease(null);
      setPreviewFold(null);
      setAnimatingFold(fold);
      setTotalFoldsWithUndone(nextTotal);

      playFoldSound(settings.sound);
      vibrateFold(settings.reducedMotion);

      const sideWord =
        fold.side === 'L'
          ? 'left'
          : fold.side === 'R'
            ? 'right'
            : fold.side === 'T'
              ? 'top'
              : 'bottom';
      setAnnouncement(
        `Folded ${sideWord} ${fold.mode}. Folds ${nextSession.moves.length}.`,
      );

      const duration = settings.reducedMotion ? 150 : 420;
      window.setTimeout(() => {
        setAnimatingFold(null);
        setSession(nextSession);

        if (isSolved(nextSession.current, currentTarget)) {
          void finalizeWin(nextSession, nextTotal);
        } else {
          void saveOfficialProgress(nextSession.moves);
        }
      }, duration);
    },
    [
      session,
      init,
      animatingFold,
      replayingMoves,
      officialResult,
      unlimitedMode,
      unlimitedPuzzle,
      unlimitedResult,
      practiceMode,
      practiceResult,
      totalFoldsWithUndone,
      settings.sound,
      settings.reducedMotion,
      ensureOfficialStarted,
      dismissSwipeCoach,
      saveOfficialProgress,
      finalizeWin,
    ],
  );

  const handleUndo = useCallback(() => {
    if (!session || session.moves.length === 0 || Boolean(animatingFold) || replayingMoves) return;
    const next = undoFold(session);
    setSession(next);
    setSelectedCrease(null);
    setPreviewFold(null);
    playUndoSound(settings.sound);
    setAnnouncement(`Undid fold. Folds ${next.moves.length}.`);
    void saveOfficialProgress(next.moves);
  }, [session, animatingFold, replayingMoves, settings.sound, saveOfficialProgress]);

  const executeReset = useCallback(() => {
    if (!session || Boolean(animatingFold) || replayingMoves) return;
    const next = resetSession(session);
    setSession(next);
    setSelectedCrease(null);
    setPreviewFold(null);
    setFlippedView(false);
    playUndoSound(settings.sound);
    setAnnouncement('Paper reset to start.');
    void saveOfficialProgress([]);
  }, [session, animatingFold, replayingMoves, settings.sound, saveOfficialProgress]);

  const handleResetRequest = useCallback(() => {
    if (!session || session.moves.length === 0 || Boolean(animatingFold) || replayingMoves) return;
    const isOfficialActive = Boolean(
      init?.isToday && init.user.loggedIn && !officialResult && !practiceMode && !unlimitedMode,
    );
    if (isOfficialActive) {
      setConfirmAction('reset');
    } else {
      executeReset();
    }
  }, [session, animatingFold, replayingMoves, init, officialResult, practiceMode, unlimitedMode, executeReset]);

  const handleGiveUpConfirm = useCallback(async () => {
    if (!init || !session || submittingRef.current) return;
    setConfirmAction(null);
    submittingRef.current = true;
    try {
      await ensureOfficialStarted();
      const data = await api<{
        result: FoldResultSummary;
        community: CommunityStats;
        streak: { current: number; max: number; freezes: number; freezeUsed: boolean };
        replayMoves?: readonly Fold[];
      }>('/api/official/submit', {
        method: 'POST',
        body: JSON.stringify({
          folds: session.moves,
          giveUp: true,
          totalFoldsIncludingUndone: totalFoldsWithUndone,
        }),
      });

      setCommunity(data.community);
      setStreakCount(data.streak.current);
      setFreezeUsed(false);

      const sequenceMoves = data.replayMoves ?? [];
      if (sequenceMoves.length === 0) {
        setOfficialResult(data.result);
        return;
      }

      setReplayingMoves(true);
      setFlippedView(false);
      setSelectedCrease(null);
      const initialPaper = createPaper(
        init.puzzle.W,
        init.puzzle.H,
        init.puzzle.front,
        init.puzzle.back,
      );
      let currentSess = createSession(initialPaper);
      setSession(currentSess);

      const stepMs = settings.reducedMotion ? 350 : 750;
      sequenceMoves.forEach((fold, index) => {
        const startTimer = window.setTimeout(() => {
          setAnimatingFold(fold);
          playFoldSound(settings.sound);
          const finishTimer = window.setTimeout(() => {
            currentSess = foldSession(currentSess, fold);
            setAnimatingFold(null);
            setSession(currentSess);
            if (index === sequenceMoves.length - 1) {
              const doneTimer = window.setTimeout(() => {
                setReplayingMoves(false);
                setOfficialResult(data.result);
              }, 600);
              replayTimersRef.current.push(doneTimer);
            }
          }, settings.reducedMotion ? 150 : 420);
          replayTimersRef.current.push(finishTimer);
        }, (index + 1) * stepMs);
        replayTimersRef.current.push(startTimer);
      });
    } catch (error) {
      setAnnouncement(error instanceof Error ? error.message : 'Failed to give up');
      setReplayingMoves(false);
    } finally {
      submittingRef.current = false;
    }
  }, [init, session, totalFoldsWithUndone, ensureOfficialStarted, settings.reducedMotion, settings.sound]);

  const validForSelectedCrease = useMemo(() => {
    if (!session || !selectedCrease) return [];
    return listValidFolds(session.current).filter(
      (f) => f.axis === selectedCrease.axis && f.k === selectedCrease.k,
    );
  }, [session, selectedCrease]);

  // Global keyboard shortcuts (1-4 choose fold, U undo, R reset, F flip view, Esc close)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') {
        setSelectedCrease(null);
        setPreviewFold(null);
        setShowHelp(false);
        setShowStats(false);
        setShowLeaderboard(false);
        setShowSettings(false);
        setConfirmAction(null);
        return;
      }

      if (showHelp || showStats || showLeaderboard || showSettings || confirmAction) {
        return;
      }

      if (selectedCrease && ['1', '2', '3', '4'].includes(e.key)) {
        const idx = Number(e.key) - 1;
        const opt = validForSelectedCrease[idx];
        if (opt) {
          e.preventDefault();
          handleChooseFold(opt);
        }
        return;
      }

      const lower = e.key.toLowerCase();
      if (lower === 'u') {
        e.preventDefault();
        handleUndo();
      } else if (lower === 'r') {
        e.preventDefault();
        handleResetRequest();
      } else if (lower === 'f') {
        e.preventDefault();
        setFlippedView((v) => !v);
        setSelectedCrease(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    showHelp,
    showStats,
    showLeaderboard,
    showSettings,
    confirmAction,
    selectedCrease,
    validForSelectedCrease,
    handleChooseFold,
    handleUndo,
    handleResetRequest,
  ]);

  const openStats = useCallback(async () => {
    setShowStats(true);
    if (!init?.user.loggedIn) return;
    try {
      const data = await api<UserStatsSummary>('/api/stats');
      setStatsData(data);
    } catch {
      // Keep existing
    }
  }, [init]);

  const loadLeaderboard = useCallback(
    async (board: LeaderboardBoard) => {
      setLeaderboardTab(board);
      setLeaderboardLoading(true);
      setLeaderboardError(null);
      try {
        const puzzleQuery = init ? `&n=${init.puzzleNumber}` : '';
        const data = await api<{
          puzzleNumber?: number;
          entries: LeaderboardEntry[];
        }>(`/api/leaderboard?board=${board}${puzzleQuery}`);
        setLeaderboardEntries(data.entries);
        setLeaderboardPuzzleNumber(data.puzzleNumber ?? init?.puzzleNumber);
        if (board === 'today') {
          const me = data.entries.find((entry) => entry.isCurrent);
          if (me) {
            setRankInfo((prev) => ({
              rank: me.rank,
              total: Math.max(prev.total, data.entries.length, community.playersToday),
            }));
          }
        }
      } catch (error) {
        setLeaderboardEntries([]);
        setLeaderboardError(error instanceof Error ? error.message : 'Unable to load leaderboard');
      } finally {
        setLeaderboardLoading(false);
      }
    },
    [init, community.playersToday],
  );

  const openLeaderboard = useCallback(
    (preferredBoard?: LeaderboardBoard) => {
      setShowLeaderboard(true);
      const defaultBoard: LeaderboardBoard = unlimitedMode
        ? 'unlimited'
        : practiceMode
          ? 'practice'
          : 'today';
      void loadLeaderboard(preferredBoard ?? defaultBoard);
    },
    [loadLeaderboard, unlimitedMode, practiceMode],
  );

  const loadUnlimitedPuzzle = useCallback(
    async (explicitLevel?: number) => {
      if (loadingNextPuzzle) return;
      setLoadingNextPuzzle(true);
      try {
        const query = explicitLevel !== undefined ? `?level=${explicitLevel}` : '';
        const data = await api<UnlimitedPuzzlePayload>(`/api/unlimited/next${query}`);
        const initialPaper = createPaper(
          data.puzzle.W,
          data.puzzle.H,
          data.puzzle.front,
          data.puzzle.back,
        );
        setUnlimitedPuzzle(data);
        setUnlimitedMode(true);
        setShowSwipeCoach(false);
        setPracticeMode(false);
        setUnlimitedResult(null);
        setPracticeResult(null);
        setSubmitError(null);
        pendingSubmitRef.current = null;
        setShowConfetti(false);
        setSelectedCrease(null);
        setPreviewFold(null);
        setFlippedView(false);
        setTotalFoldsWithUndone(0);
        setTotalCareerStars(data.totalStars);
        setUnlimitedSolvedCount(data.unlimitedSolved);
        setSession(createSession(initialPaper));
        setAnnouncement(`Unlimited #${data.level} · ${data.sizeLabel}`);
      } catch (error) {
        setAnnouncement(error instanceof Error ? error.message : 'Unable to load unlimited puzzle');
      } finally {
        setLoadingNextPuzzle(false);
      }
    },
    [loadingNextPuzzle],
  );

  const handleNextUnlimited = useCallback(() => {
    if (unlimitedMode && unlimitedPuzzle) {
      if (init?.user.loggedIn && pendingSubmitRef.current?.kind === 'unlimited') {
        void (async () => {
          try {
            setRetryingSubmit(true);
            const savedSolved = await submitRunToServer(pendingSubmitRef.current!);
            const resolvedSolved = savedSolved ?? unlimitedSolvedCount;
            const targetLevel = Math.min(unlimitedPuzzle.level + 1, resolvedSolved + 1);
            void loadUnlimitedPuzzle(targetLevel);
          } catch (error) {
            setSubmitError(
              error instanceof Error ? error.message : 'Unable to save unlimited score yet',
            );
          } finally {
            setRetryingSubmit(false);
          }
        })();
        return;
      }
      const nextLvl = init?.user.loggedIn
        ? Math.min(unlimitedPuzzle.level + 1, unlimitedSolvedCount + 1)
        : unlimitedPuzzle.level + 1;
      void loadUnlimitedPuzzle(nextLvl);
    } else {
      void loadUnlimitedPuzzle();
    }
  }, [unlimitedMode, unlimitedPuzzle, init, unlimitedSolvedCount, loadUnlimitedPuzzle, submitRunToServer]);

  const handleDeleteData = useCallback(async () => {
    await api('/api/delete-my-data', { method: 'POST', body: '{}' });
    window.localStorage.removeItem(TUTORIAL_STORAGE_KEY);
    setShowSettings(false);
    await loadGame();
  }, [loadGame]);

  const handleTutorialFinish = useCallback(() => {
    window.localStorage.setItem(TUTORIAL_STORAGE_KEY, 'true');
    setShowTutorial(false);
    setShowSwipeCoach(false);
    void handleSettingsChange({ tutorialSeen: true });
  }, [handleSettingsChange]);

  const handleShareConfirm = useCallback(async () => {
    setSharePosting(true);
    setShareError(null);
    try {
      const data = await api<{ text: string; permalink: string }>('/api/share', {
        method: 'POST',
        body: JSON.stringify(shareNote.trim().length > 0 ? { note: shareNote } : {}),
      });
      setSharePermalink(data.permalink);
    } catch (error) {
      setShareError(error instanceof Error ? error.message : 'Unable to post comment.');
    } finally {
      setSharePosting(false);
    }
  }, [shareNote]);

  const handlePracticeAgain = useCallback(() => {
    if (!init) return;
    const currentBoard = unlimitedMode && unlimitedPuzzle ? unlimitedPuzzle.puzzle : init.puzzle;
    const initialPaper = createPaper(
      currentBoard.W,
      currentBoard.H,
      currentBoard.front,
      currentBoard.back,
    );
    setPracticeMode(true);
    setPracticeResult(null);
    setShowConfetti(false);
    setSession(createSession(initialPaper));
    setSelectedCrease(null);
    setPreviewFold(null);
    setFlippedView(false);
    setAnnouncement('');
  }, [init, unlimitedMode, unlimitedPuzzle]);

  if (loadState === 'loading') {
    return (
      <main className="game-shell">
        <div className="skeleton-card" role="status" aria-busy="true" aria-label={STRINGS.loading}>
          <div className="skeleton-bar wide" />
          <div className="skeleton-square" />
          <div className="skeleton-bar" />
        </div>
      </main>
    );
  }

  if (loadState === 'error' || !init || !session) {
    return (
      <main className="game-shell error-shell">
        <section className="error-card">
          <FoldWordmark />
          <p className="error-text">{loadError.length > 0 ? loadError : STRINGS.offlineError}</p>
          <button type="button" className="primary-btn" onClick={() => void loadGame()}>
            {STRINGS.retry}
          </button>
        </section>
      </main>
    );
  }

  if (showTutorial) {
    return (
      <TutorialView
        tutorials={init.tutorials}
        highContrast={settings.highContrast}
        reducedMotion={settings.reducedMotion}
        onFinish={handleTutorialFinish}
        onPlayFoldAudio={() => {
          playFoldSound(settings.sound);
          vibrateFold(settings.reducedMotion);
        }}
      />
    );
  }

  const activePuzzle = unlimitedMode && unlimitedPuzzle ? unlimitedPuzzle.puzzle : init.puzzle;
  const activePar = unlimitedMode && unlimitedPuzzle ? unlimitedPuzzle.par : init.par;
  const activeSizeLabel =
    unlimitedMode && unlimitedPuzzle
      ? unlimitedPuzzle.sizeLabel
      : `${init.puzzle.W}×${init.puzzle.H}`;
  const activeResult = practiceMode
    ? practiceResult
    : unlimitedMode
      ? unlimitedResult
      : officialResult;
  const activeRankInfo = unlimitedMode ? unlimitedRank : rankInfo;
  const solved = isSolved(session.current, activePuzzle.target);
  const canGiveUpOfficial = Boolean(
    init.isToday && init.user.loggedIn && !officialResult && !practiceMode && !unlimitedMode,
  );
  const shareText = activeResult
    ? buildFoldShare({
        puzzleNumber: activeResult.puzzleNumber,
        par: activeResult.par,
        folds: activeResult.folds,
        streak: streakCount,
        gaveUp: activeResult.gaveUp,
        note: shareNote,
      })
    : '';

  return (
    <main className="game-shell">
      <header className="top-bar">
        <div className="top-bar-left">
          <FoldWordmark compact />
          <span className="puzzle-num">
            {unlimitedMode && unlimitedPuzzle ? `∞ #${unlimitedPuzzle.level}` : `#${init.puzzleNumber}`}
          </span>
          {!unlimitedMode && init.isArchive && (
            <span className="mode-badge">{STRINGS.archiveBadge}</span>
          )}
          {!unlimitedMode && !init.isArchive && practiceMode && (
            <span className="mode-badge">{STRINGS.practiceModeTag}</span>
          )}
        </div>
        <div className="top-bar-actions">
          <span className="tip-wrap" data-tip={unlimitedMode ? 'Daily' : 'Unlimited'}>
            <button
              type="button"
              className={`icon-btn ${unlimitedMode ? 'is-active-mode' : ''}`}
              aria-label={unlimitedMode ? 'Back to Daily' : 'Play Unlimited'}
              aria-pressed={unlimitedMode}
              title={unlimitedMode ? 'Daily' : 'Unlimited'}
              disabled={loadingNextPuzzle}
              onClick={() => {
                if (unlimitedMode) {
                  void loadGame();
                } else {
                  void loadUnlimitedPuzzle();
                }
              }}
            >
              <InfinityIcon />
            </button>
          </span>
          <span className="tip-wrap" data-tip="Leaderboard">
            <button
              type="button"
              className="icon-btn"
              aria-label="Rankings"
              title="Leaderboard"
              onClick={() => openLeaderboard()}
            >
              <TrophyIcon />
            </button>
          </span>
          <span className="tip-wrap tip-right" data-tip="Help">
            <button
              type="button"
              className="icon-btn"
              aria-label="How to play"
              title="Help"
              onClick={() => setShowHelp(true)}
            >
              <HelpIcon />
            </button>
          </span>
          <span className="tip-wrap tip-right" data-tip="Settings">
            <button
              type="button"
              className="icon-btn"
              aria-label="Settings"
              title="Settings"
              onClick={() => setShowSettings(true)}
            >
              <SettingsIcon />
            </button>
          </span>
        </div>
      </header>

      {!init.user.loggedIn && (
        <div className="logged-out-banner" role="status">
          {STRINGS.loggedOutBanner}
        </div>
      )}

      {activeResult ? (
        <ResultCard
          result={activeResult}
          streak={streakCount}
          freezeUsed={freezeUsed}
          rank={activeRankInfo.rank}
          totalPlayers={activeRankInfo.total}
          community={community}
          loggedIn={init.user.loggedIn}
          isArchive={init.isArchive}
          isUnlimited={unlimitedMode}
          boardSizeLabel={activeSizeLabel}
          subredditName={init.subredditName}
          totalCareerStars={totalCareerStars}
          unlimitedSolvedCount={unlimitedSolvedCount}
          loadingNext={loadingNextPuzzle}
          reducedMotion={settings.reducedMotion}
          showConfetti={showConfetti}
          solvedMoves={session.moves}
          shareText={shareText}
          shareNote={shareNote}
          onShareNoteChange={setShareNote}
          username={init.user.username ?? 'player'}
          sharePosting={sharePosting}
          sharePermalink={sharePermalink}
          shareError={shareError}
          submitError={submitError}
          retryingSubmit={retryingSubmit}
          onRetrySubmit={() => void handleRetrySubmit()}
          onPostComment={() => void handleShareConfirm()}
          onNextPuzzle={handleNextUnlimited}
          onPractice={handlePracticeAgain}
          onLeaderboard={() => openLeaderboard()}
          onStats={() => void openStats()}
        />
      ) : (
        <>
          <div className="status-strip">
            <span className="status-counter">
              {STRINGS.foldsLabel} <strong>{session.moves.length}</strong> · {STRINGS.parLabel}{' '}
              <strong>{activePar}</strong>
            </span>
            <span className="status-hint" role="status" aria-live="polite">
              {replayingMoves
                ? STRINGS.watchingSequence
                : announcement.length > 0
                  ? announcement
                  : showSwipeCoach
                    ? STRINGS.swipeCoachHint
                    : STRINGS.tapCreaseHint}
            </span>
          </div>

          <PaperBoard
            state={session.current}
            target={activePuzzle.target}
            flippedView={flippedView}
            highContrast={settings.highContrast}
            reducedMotion={settings.reducedMotion}
            selectedCrease={selectedCrease}
            previewFold={previewFold}
            animatingFold={animatingFold}
            solved={solved}
            interactive={!replayingMoves}
            showSwipeCoach={showSwipeCoach && !unlimitedMode && !practiceMode && session.moves.length === 0}
            onSwipeFold={handleChooseFold}
            onClearSelection={() => {
              setSelectedCrease(null);
              setPreviewFold(null);
            }}
            onSelectCrease={(crease) => {
              dismissSwipeCoach();
              setPreviewFold(null);
              setSelectedCrease((prev) =>
                prev && prev.axis === crease.axis && prev.k === crease.k ? null : crease,
              );
            }}
          />

          <div className="bottom-zone">
            {selectedCrease ? (
              <FoldSheet
                crease={selectedCrease}
                options={validForSelectedCrease}
                onChoose={handleChooseFold}
                onPreview={setPreviewFold}
                onClose={() => {
                  setSelectedCrease(null);
                  setPreviewFold(null);
                }}
              />
            ) : (
              <>
                <div className="action-bar" role="toolbar" aria-label="Paper actions">
                  <button
                    type="button"
                    className="secondary-btn with-icon"
                    title="Undo (U)"
                    onClick={handleUndo}
                    disabled={session.moves.length === 0 || Boolean(animatingFold) || replayingMoves}
                  >
                    <UndoIcon />
                    <span>{STRINGS.undo}</span>
                  </button>
                  <button
                    type="button"
                    className="secondary-btn with-icon"
                    title="Reset (R)"
                    onClick={handleResetRequest}
                    disabled={session.moves.length === 0 || Boolean(animatingFold) || replayingMoves}
                  >
                    <ResetIcon />
                    <span>{STRINGS.reset}</span>
                  </button>
                  <button
                    type="button"
                    className={`secondary-btn with-icon ${flippedView ? 'is-toggled' : ''}`}
                    title={flippedView ? 'Front view (F)' : 'Flip view (F)'}
                    aria-pressed={flippedView}
                    onClick={() => {
                      dismissSwipeCoach();
                      setFlippedView((v) => !v);
                      setSelectedCrease(null);
                    }}
                    disabled={Boolean(animatingFold) || replayingMoves}
                  >
                    <FlipViewIcon />
                    <span>{flippedView ? STRINGS.exitFlip : STRINGS.flipView}</span>
                  </button>
                </div>
                <p className="desktop-kbd-legend" aria-hidden="true">
                  [U] UNDO · [R] RESET · [F] FLIP · [SHIFT] TUCK · [1–4] CREASE
                </p>
              </>
            )}
          </div>
        </>
      )}

      {showHelp && (
        <HelpModal
          highContrast={settings.highContrast}
          canGiveUp={canGiveUpOfficial}
          onGiveUp={() => {
            setShowHelp(false);
            setConfirmAction('giveUp');
          }}
          onClose={() => setShowHelp(false)}
          onReplayTutorial={() => {
            setShowHelp(false);
            setShowTutorial(true);
          }}
        />
      )}

      {showStats && (
        <StatsModal
          stats={statsData}
          loggedIn={init.user.loggedIn}
          onClose={() => setShowStats(false)}
        />
      )}

      {showLeaderboard && (
        <LeaderboardModal
          board={leaderboardTab}
          puzzleNumber={leaderboardPuzzleNumber ?? init.puzzleNumber}
          entries={leaderboardEntries}
          loading={leaderboardLoading}
          error={leaderboardError}
          loggedIn={init.user.loggedIn}
          onSelectBoard={(b) => void loadLeaderboard(b)}
          onRefresh={() => void loadLeaderboard(leaderboardTab)}
          onClose={() => setShowLeaderboard(false)}
        />
      )}

      {showSettings && (
        <SettingsModal
          settings={settings}
          loggedIn={init.user.loggedIn}
          onChange={(patch) => void handleSettingsChange(patch)}
          onDeleteData={handleDeleteData}
          onClose={() => setShowSettings(false)}
        />
      )}

      {confirmAction === 'reset' && (
        <ConfirmModal
          title={STRINGS.confirmResetTitle}
          body={STRINGS.confirmResetBody}
          confirmLabel={STRINGS.reset}
          onConfirm={() => {
            setConfirmAction(null);
            executeReset();
          }}
          onCancel={() => setConfirmAction(null)}
        />
      )}

      {confirmAction === 'giveUp' && (
        <ConfirmModal
          title={STRINGS.confirmGiveUpTitle}
          body={STRINGS.confirmGiveUpBody}
          confirmLabel={STRINGS.giveUp}
          onConfirm={() => void handleGiveUpConfirm()}
          onCancel={() => setConfirmAction(null)}
        />
      )}
    </main>
  );
}

createRoot(document.getElementById('root')!).render(<Game />);
