import React, { useMemo, useState } from 'react';
import {
  createPaper,
  createSession,
  foldSession,
  isSolved,
  listValidFolds,
} from '../../shared/engine';
import type { ClientFoldPuzzle, Fold, FoldMode, FoldSession } from '../../shared/types';
import { STRINGS } from '../strings';
import { FoldSheet, type CreaseSelection } from './FoldSheet';
import { PaperBoard } from './PaperBoard';

interface TutorialViewProps {
  readonly tutorials: readonly ClientFoldPuzzle[];
  readonly highContrast: boolean;
  readonly reducedMotion: boolean;
  readonly onFinish: () => void;
  readonly onPlayFoldAudio: () => void;
}

const FALLBACK_TUTORIALS: readonly ClientFoldPuzzle[] = [
  { W: 2, H: 1, front: [[0, 1]], back: [[0, 1]], target: [[1]], par: 1 },
  { W: 2, H: 1, front: [[0, 1]], back: [[2, 3]], target: [[2]], par: 1 },
  { W: 3, H: 1, front: [[0, 1, 2]], back: [[0, 1, 2]], target: [[1, 2]], par: 1 },
];

export function TutorialView({
  tutorials,
  highContrast,
  reducedMotion,
  onFinish,
  onPlayFoldAudio,
}: TutorialViewProps): React.JSX.Element {
  const steps = tutorials.length >= 3 ? tutorials.slice(0, 3) : FALLBACK_TUTORIALS;
  const [stepIdx, setStepIdx] = useState(0);
  const [doneAll, setDoneAll] = useState(false);
  const [selectedCrease, setSelectedCrease] = useState<CreaseSelection | null>(null);
  const [swipeMode, setSwipeMode] = useState<FoldMode>('over');
  const [previewFold, setPreviewFold] = useState<Fold | null>(null);
  const [animatingFold, setAnimatingFold] = useState<Fold | null>(null);
  const [nudge, setNudge] = useState<string | null>(null);

  const currentPuzzle = steps[stepIdx];
  const [session, setSession] = useState<FoldSession>(() =>
    createSession(createPaper(currentPuzzle.W, currentPuzzle.H, currentPuzzle.front, currentPuzzle.back)),
  );

  const validForCrease = useMemo(() => {
    if (!selectedCrease) return [];
    return listValidFolds(session.current).filter(
      (f) => f.axis === selectedCrease.axis && f.k === selectedCrease.k,
    );
  }, [selectedCrease, session.current]);

  const advanceTo = (nextIdx: number): void => {
    if (nextIdx >= steps.length) {
      setDoneAll(true);
      return;
    }
    const nextPuzzle = steps[nextIdx];
    setStepIdx(nextIdx);
    setSession(createSession(createPaper(nextPuzzle.W, nextPuzzle.H, nextPuzzle.front, nextPuzzle.back)));
    setSelectedCrease(null);
    setSwipeMode('over');
    setPreviewFold(null);
    setAnimatingFold(null);
    setNudge(null);
  };

  const handleChooseFold = (fold: Fold): void => {
    if (animatingFold) return;
    const nextSession = foldSession(session, fold);
    onPlayFoldAudio();
    setSelectedCrease(null);
    setPreviewFold(null);
    setAnimatingFold(fold);

    const delay = reducedMotion ? 150 : 420;
    window.setTimeout(() => {
      setAnimatingFold(null);
      if (isSolved(nextSession.current, currentPuzzle.target)) {
        setSession(nextSession);
        setNudge(null);
        window.setTimeout(() => {
          advanceTo(stepIdx + 1);
        }, 380);
      } else {
        setNudge(STRINGS.tutorialSteps[stepIdx]?.hint ?? 'Try a different fold to match the target.');
      }
    }, delay);
  };

  if (doneAll) {
    return (
      <main className="game-shell tutorial-done-shell">
        <section className="tutorial-done-card">
          <p className="tutorial-kicker">Tutorial complete</p>
          <h1>{STRINGS.tutorialComplete}</h1>
          <p className="modal-muted">
            Match the target pattern in as few folds as you can.
          </p>
          <button type="button" className="primary-btn" onClick={onFinish}>
            {STRINGS.tutorialComplete} →
          </button>
        </section>
      </main>
    );
  }

  return (
    <main className="game-shell tutorial-shell">
      <header className="tutorial-header">
        <span className="tutorial-progress">Welcome · Step {stepIdx + 1} of {steps.length}</span>
        <button type="button" className="skip-btn" onClick={onFinish}>
          {STRINGS.skip}
        </button>
      </header>

      <p className="tutorial-instruction" role="status" aria-live="polite">
        {STRINGS.tutorialSteps[stepIdx]?.instruction}
      </p>

      <PaperBoard
        state={session.current}
        target={currentPuzzle.target}
        flippedView={false}
        highContrast={highContrast}
        reducedMotion={reducedMotion}
        selectedCrease={selectedCrease}
        previewFold={previewFold}
        animatingFold={animatingFold}
        solved={isSolved(session.current, currentPuzzle.target)}
        interactive={!animatingFold}
        swipeMode={swipeMode}
        onChangeSwipeMode={setSwipeMode}
        onSwipeFold={handleChooseFold}
        onClearSelection={() => {
          setSelectedCrease(null);
          setPreviewFold(null);
        }}
        onSelectCrease={(crease) => {
          setNudge(null);
          setSelectedCrease((prev) =>
            prev && prev.axis === crease.axis && prev.k === crease.k ? null : crease,
          );
        }}
      />

      {nudge && (
        <p className="tutorial-nudge" role="status">
          {nudge}
        </p>
      )}

      <div className="bottom-zone">
        <FoldSheet
          crease={selectedCrease}
          options={validForCrease}
          onChoose={handleChooseFold}
          onPreview={setPreviewFold}
          onClose={() => {
            setSelectedCrease(null);
            setPreviewFold(null);
          }}
        />
      </div>
    </main>
  );
}
