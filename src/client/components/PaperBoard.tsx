import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  getBounds,
  getStackCounts,
  getVisibleCells,
  getVisibleGrid,
  listValidFolds,
  resolveSwipeFold,
} from '../../shared/engine';
import type { Face, Fold, FoldMode, PaperGrid, PaperState, Piece, VisibleCell } from '../../shared/types';
import { CLOTH_NAMES, PaperCell } from './PaperCell';
import type { CreaseSelection } from './FoldSheet';
import { STRINGS } from '../strings';

interface PaperBoardProps {
  readonly state: PaperState;
  readonly target: PaperGrid;
  readonly flippedView: boolean;
  readonly highContrast: boolean;
  readonly reducedMotion: boolean;
  readonly selectedCrease: CreaseSelection | null;
  readonly previewFold: Fold | null;
  readonly animatingFold: Fold | null;
  readonly solved: boolean;
  readonly interactive: boolean;
  readonly showSwipeCoach?: boolean;
  readonly swipeMode?: FoldMode;
  readonly onChangeSwipeMode?: (mode: FoldMode) => void;
  readonly onSelectCrease: (crease: CreaseSelection) => void;
  readonly onSwipeFold?: (fold: Fold) => void;
  readonly onClearSelection?: () => void;
}

interface DragGestureState {
  readonly fold: Fold;
  readonly progress: number;
}

interface PointerStartState {
  readonly pointerId: number;
  readonly startX: number;
  readonly startY: number;
  readonly startNx: number;
  readonly startNy: number;
  readonly invertMode: boolean;
  readonly rect: DOMRect;
  captured: boolean;
}

function formatSwipeLabel(fold: Fold): string {
  const verb = fold.mode === 'over' ? 'Fold' : 'Tuck';
  const side =
    fold.side === 'L'
      ? 'left'
      : fold.side === 'R'
        ? 'right'
        : fold.side === 'T'
          ? 'top'
          : 'bottom';
  const arrow =
    fold.side === 'L'
      ? '→'
      : fold.side === 'R'
        ? '←'
        : fold.side === 'T'
          ? '↓'
          : '↑';
  return `${verb} ${side} ${fold.mode} ${arrow}`;
}

interface UndersideCell {
  readonly color: number;
  readonly up: Face;
  readonly layers: number;
}

function getUndersideView(state: PaperState): UndersideCell[][] {
  const bounds = getBounds(state);
  const bottom = new Map<string, Piece>();
  const counts = new Map<string, number>();

  for (const piece of state.pieces) {
    const key = `${piece.x},${piece.y}`;
    counts.set(key, (counts.get(key) ?? 0) + 1);
    const existing = bottom.get(key);
    if (!existing || piece.z < existing.z) {
      bottom.set(key, piece);
    }
  }

  const rows: UndersideCell[][] = [];
  for (let y = bounds.y0; y <= bounds.y1; y += 1) {
    const row: UndersideCell[] = [];
    // Looking from underneath mirrors horizontally (rightmost x appears on left)
    for (let x = bounds.x1; x >= bounds.x0; x -= 1) {
      const key = `${x},${y}`;
      const piece = bottom.get(key)!;
      const flippedFace: Face = piece.up === 'F' ? 'B' : 'F';
      row.push({
        color: flippedFace === 'F' ? piece.front : piece.back,
        up: flippedFace,
        layers: counts.get(key) ?? 1,
      });
    }
    rows.push(row);
  }
  return rows;
}

function computePreviewRegions(
  bounds: ReturnType<typeof getBounds>,
  previewFold: Fold | null,
): { moving: Set<string>; target: Set<string> } {
  const moving = new Set<string>();
  const target = new Set<string>();
  if (!previewFold) return { moving, target };

  for (let y = bounds.y0; y <= bounds.y1; y += 1) {
    for (let x = bounds.x0; x <= bounds.x1; x += 1) {
      const isMoving =
        previewFold.axis === 'V'
          ? previewFold.side === 'L'
            ? x < previewFold.k
            : x >= previewFold.k
          : previewFold.side === 'T'
            ? y < previewFold.k
            : y >= previewFold.k;
      if (isMoving) {
        moving.add(`${x},${y}`);
        const tx = previewFold.axis === 'V' ? 2 * previewFold.k - 1 - x : x;
        const ty = previewFold.axis === 'H' ? 2 * previewFold.k - 1 - y : y;
        target.add(`${tx},${ty}`);
      }
    }
  }
  return { moving, target };
}

function getFlapBackGrid(
  state: PaperState,
  fold: Fold,
): {
  readonly frontCells: readonly (readonly VisibleCell[])[];
  readonly backCells: readonly (readonly VisibleCell[])[];
  readonly flapWidth: number;
  readonly flapHeight: number;
  readonly leftPct: number;
  readonly topPct: number;
  readonly widthPct: number;
  readonly heightPct: number;
  readonly origin: string;
  readonly animClass: string;
} {
  const bounds = getBounds(state);
  const visible = getVisibleCells(state);
  const bottomPiece = new Map<string, Piece>();
  for (const piece of state.pieces) {
    const key = `${piece.x},${piece.y}`;
    const prev = bottomPiece.get(key);
    if (!prev || piece.z < prev.z) bottomPiece.set(key, piece);
  }

  const xStart =
    fold.axis === 'V'
      ? fold.side === 'L'
        ? bounds.x0
        : fold.k
      : bounds.x0;
  const xEnd =
    fold.axis === 'V'
      ? fold.side === 'L'
        ? fold.k - 1
        : bounds.x1
      : bounds.x1;
  const yStart =
    fold.axis === 'H'
      ? fold.side === 'T'
        ? bounds.y0
        : fold.k
      : bounds.y0;
  const yEnd =
    fold.axis === 'H'
      ? fold.side === 'T'
        ? fold.k - 1
        : bounds.y1
      : bounds.y1;

  const frontCells: VisibleCell[][] = [];
  const backCells: VisibleCell[][] = [];
  const flapWidth = xEnd - xStart + 1;
  const flapHeight = yEnd - yStart + 1;
  for (let ry = 0; ry < flapHeight; ry += 1) {
    const fRow: VisibleCell[] = [];
    const bRow: VisibleCell[] = [];
    const yFront = yStart + ry;
    // Reverse rows for horizontal folds because .fold-flap-back pre-rotates rotateX(180deg)
    const yBack = fold.axis === 'H' ? yEnd - ry : yFront;
    for (let rx = 0; rx < flapWidth; rx += 1) {
      const xFront = xStart + rx;
      // Reverse cols for vertical folds because .fold-flap-back pre-rotates rotateY(180deg)
      const xBack = fold.axis === 'V' ? xEnd - rx : xFront;
      fRow.push(visible[yFront - bounds.y0][xFront - bounds.x0]);
      const low = bottomPiece.get(`${xBack},${yBack}`)!;
      const flippedUp: Face = low.up === 'F' ? 'B' : 'F';
      bRow.push({
        color: flippedUp === 'F' ? low.front : low.back,
        up: flippedUp,
        z: low.z,
      });
    }
    frontCells.push(fRow);
    backCells.push(bRow);
  }

  const leftPct = ((xStart - bounds.x0) / bounds.width) * 100;
  const topPct = ((yStart - bounds.y0) / bounds.height) * 100;
  const widthPct = (flapWidth / bounds.width) * 100;
  const heightPct = (flapHeight / bounds.height) * 100;

  let origin = 'center center';
  let animClass = '';
  if (fold.axis === 'V') {
    origin = fold.side === 'L' ? 'right center' : 'left center';
    if (fold.side === 'L') {
      animClass = fold.mode === 'over' ? 'anim-v-l-over' : 'anim-v-l-under';
    } else {
      animClass = fold.mode === 'over' ? 'anim-v-r-over' : 'anim-v-r-under';
    }
  } else {
    origin = fold.side === 'T' ? 'center bottom' : 'center top';
    if (fold.side === 'T') {
      animClass = fold.mode === 'over' ? 'anim-h-t-over' : 'anim-h-t-under';
    } else {
      animClass = fold.mode === 'over' ? 'anim-h-b-over' : 'anim-h-b-under';
    }
  }

  return {
    frontCells,
    backCells,
    flapWidth,
    flapHeight,
    leftPct,
    topPct,
    widthPct,
    heightPct,
    origin,
    animClass,
  };
}

export function TargetPanel({
  state,
  target,
  highContrast,
  solved,
}: {
  readonly state: PaperState;
  readonly target: PaperGrid;
  readonly highContrast: boolean;
  readonly solved: boolean;
}): React.JSX.Element {
  const currentGrid = useMemo(() => getVisibleGrid(state), [state]);
  const targetW = target[0]?.length ?? 1;
  const targetH = target.length;

  let matchedCells = 0;
  const totalCells = targetW * targetH;
  if (currentGrid.length === targetH && (currentGrid[0]?.length ?? 0) === targetW) {
    for (let y = 0; y < targetH; y += 1) {
      for (let x = 0; x < targetW; x += 1) {
        if (currentGrid[y][x] === target[y][x]) matchedCells += 1;
      }
    }
  }

  return (
    <section className={`target-panel ${solved ? 'is-solved' : ''}`} aria-label="Target pattern">
      <div className="target-meta">
        <span className="target-heading">{STRINGS.makeThis}</span>
        <span className="target-dims">
          {targetW}×{targetH}
        </span>
        {!solved && matchedCells > 0 && currentGrid.length === targetH && (currentGrid[0]?.length ?? 0) === targetW && (
          <span className="target-match">
            {matchedCells}/{totalCells}
          </span>
        )}
      </div>
      <div
        className="target-mini-grid"
        role="img"
        aria-label={`Target pattern ${targetW} by ${targetH}`}
        style={{
          gridTemplateColumns: `repeat(${targetW}, 1fr)`,
          aspectRatio: `${targetW} / ${targetH}`,
        }}
      >
        {target.map((row, y) =>
          row.map((color, x) => (
            <PaperCell
              key={`t-${x}-${y}`}
              color={color}
              compact
              highContrast={highContrast}
            />
          )),
        )}
      </div>
    </section>
  );
}

export function PaperBoard({
  state,
  target,
  flippedView,
  highContrast,
  reducedMotion,
  selectedCrease,
  previewFold,
  animatingFold,
  solved,
  interactive,
  showSwipeCoach = false,
  swipeMode: controlledSwipeMode,
  onChangeSwipeMode,
  onSelectCrease,
  onSwipeFold,
  onClearSelection,
}: PaperBoardProps): React.JSX.Element {
  const [hoveredCrease, setHoveredCrease] = useState<string | null>(null);
  const [internalSwipeMode, setInternalSwipeMode] = useState<FoldMode>('over');
  const [dragState, setDragState] = useState<DragGestureState | null>(null);
  const boardFrameRef = useRef<HTMLDivElement | null>(null);
  const dragStartRef = useRef<PointerStartState | null>(null);
  const suppressClickRef = useRef(false);

  const activeSwipeMode = controlledSwipeMode ?? internalSwipeMode;
  const setActiveSwipeMode = (mode: FoldMode): void => {
    if (onChangeSwipeMode) {
      onChangeSwipeMode(mode);
    } else {
      setInternalSwipeMode(mode);
    }
  };

  const canSwipe = interactive && !flippedView && !animatingFold && Boolean(onSwipeFold);

  useEffect(() => {
    if (!canSwipe) {
      dragStartRef.current = null;
      setDragState(null);
    }
  }, [canSwipe]);

  const effectivePreviewFold = flippedView ? null : dragState?.fold ?? previewFold;
  const bounds = useMemo(() => getBounds(state), [state]);
  const visibleCells = useMemo(() => getVisibleCells(state), [state]);
  const stackCounts = useMemo(() => getStackCounts(state), [state]);
  const undersideRows = useMemo(() => getUndersideView(state), [state]);
  const { moving, target: targetSet } = useMemo(
    () => computePreviewRegions(bounds, effectivePreviewFold),
    [bounds, effectivePreviewFold],
  );
  const animData = useMemo(
    () => (animatingFold && !reducedMotion && !flippedView ? getFlapBackGrid(state, animatingFold) : null),
    [animatingFold, reducedMotion, flippedView, state],
  );

  const verticalCreases = useMemo(() => {
    const items: CreaseSelection[] = [];
    for (let k = bounds.x0 + 1; k <= bounds.x1; k += 1) {
      const colLeft = k - bounds.x0;
      items.push({
        axis: 'V',
        k,
        label: `Vertical crease between columns ${colLeft} and ${colLeft + 1}`,
      });
    }
    return items;
  }, [bounds]);

  const horizontalCreases = useMemo(() => {
    const items: CreaseSelection[] = [];
    for (let k = bounds.y0 + 1; k <= bounds.y1; k += 1) {
      const rowTop = k - bounds.y0;
      items.push({
        axis: 'H',
        k,
        label: `Horizontal crease between rows ${rowTop} and ${rowTop + 1}`,
      });
    }
    return items;
  }, [bounds]);

  const coachArrowStyle = useMemo<React.CSSProperties | null>(() => {
    if (!showSwipeCoach) return null;
    const valid = listValidFolds(state);
    const chosen =
      valid.find((f) => f.axis === 'V' && f.side === 'L') ??
      valid.find((f) => f.axis === 'H' && f.side === 'B') ??
      valid[0];
    if (!chosen) return null;
    if (chosen.axis === 'V') {
      const pct = ((chosen.k - bounds.x0) / bounds.width) * 100;
      const rot = chosen.side === 'R' ? ' rotate(180deg)' : '';
      return { left: `${pct}%`, top: '50%', transform: `translate(-50%, -50%)${rot}` };
    }
    const pct = ((chosen.k - bounds.y0) / bounds.height) * 100;
    const rot = chosen.side === 'B' ? ' rotate(-90deg)' : ' rotate(90deg)';
    return { left: '50%', top: `${pct}%`, transform: `translate(-50%, -50%)${rot}` };
  }, [showSwipeCoach, state, bounds]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>): void => {
    if (!canSwipe) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const rect = boardFrameRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) return;
    dragStartRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startNx: (e.clientX - rect.left) / rect.width,
      startNy: (e.clientY - rect.top) / rect.height,
      invertMode: e.shiftKey || e.altKey,
      rect,
      captured: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>): void => {
    const start = dragStartRef.current;
    if (!start || start.pointerId !== e.pointerId || !canSwipe) return;
    const dx = e.clientX - start.startX;
    const dy = e.clientY - start.startY;
    const dist = Math.hypot(dx, dy);

    if (dist < 14) {
      if (dragState) setDragState(null);
      return;
    }

    if (!start.captured) {
      start.captured = true;
      suppressClickRef.current = true;
      onClearSelection?.();
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Synthetic test pointer events may skip pointer capture
      }
    }

    const mode: FoldMode =
      e.shiftKey || e.altKey || start.invertMode
        ? activeSwipeMode === 'over'
          ? 'under'
          : 'over'
        : activeSwipeMode;

    const currentNx = (e.clientX - start.rect.left) / start.rect.width;
    const currentNy = (e.clientY - start.rect.top) / start.rect.height;
    const candidate = resolveSwipeFold(state, {
      startNx: start.startNx,
      startNy: start.startNy,
      currentNx,
      currentNy,
      dx,
      dy,
      mode,
      minMovePx: 14,
    });
    if (!candidate) {
      setDragState(null);
      return;
    }
    setDragState({
      fold: candidate,
      progress: Math.min(1, (dist - 14) / 72),
    });
  };

  const finishSwipe = (e: React.PointerEvent<HTMLDivElement>, cancelled: boolean): void => {
    const start = dragStartRef.current;
    if (!start || start.pointerId !== e.pointerId) return;

    if (start.captured) {
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore release errors for synthetic pointer streams
      }
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 120);
    }

    if (!cancelled && canSwipe) {
      const dx = e.clientX - start.startX;
      const dy = e.clientY - start.startY;
      if (Math.hypot(dx, dy) >= 24) {
        const mode: FoldMode =
          e.shiftKey || e.altKey || start.invertMode
            ? activeSwipeMode === 'over'
              ? 'under'
              : 'over'
            : activeSwipeMode;
        const currentNx = (e.clientX - start.rect.left) / start.rect.width;
        const currentNy = (e.clientY - start.rect.top) / start.rect.height;
        const finalFold = resolveSwipeFold(state, {
          startNx: start.startNx,
          startNy: start.startNy,
          currentNx,
          currentNy,
          dx,
          dy,
          mode,
          minMovePx: 24,
        });
        if (finalFold && onSwipeFold) {
          onSwipeFold(finalFold);
        }
      }
    }

    dragStartRef.current = null;
    setDragState(null);
  };

  return (
    <div className="paper-stage">
      <TargetPanel state={state} target={target} highContrast={highContrast} solved={solved} />

      <div className="paper-desk-area">
        <div className="paper-status-pill-slot">
          {flippedView ? (
            <div className="underside-pill" role="status">
              {STRINGS.undersideActive}
            </div>
          ) : dragState ? (
            <div className="swipe-live-pill" role="status">
              {formatSwipeLabel(dragState.fold)}
            </div>
          ) : showSwipeCoach && !selectedCrease ? (
            <div className="swipe-live-pill is-coach" role="status">
              {STRINGS.swipeCoachPill}
            </div>
          ) : null}
        </div>

        <div
          className={[
            'paper-board-frame',
            flippedView ? 'is-flipped-view' : '',
            solved ? 'is-solved' : '',
            reducedMotion && animatingFold ? 'is-crossfading' : '',
          ]
            .filter(Boolean)
            .join(' ')}
          style={{
            ['--cols' as string]: String(bounds.width),
            ['--rows' as string]: String(bounds.height),
          }}
        >
          <div className={`paper-card-3d ${flippedView ? 'is-flipped' : ''}`}>
            {/* Front Face */}
            <div
              className="paper-card-face is-front"
              aria-hidden={flippedView}
              style={{ pointerEvents: flippedView ? 'none' : undefined }}
            >
              <div className="paper-edge-markers">
                <span className="paper-edge-tag is-origin tip-wrap" data-tip="Left" title="Left edge" aria-hidden="true">◂ L</span>
                <span className="paper-edge-face-tag tip-wrap" data-tip="Front" title="Front side" aria-hidden="true">FRONT</span>
                <span className="paper-edge-tag tip-wrap tip-right" data-tip="Right" title="Right edge" aria-hidden="true">R ▸</span>
              </div>

              <div
                ref={boardFrameRef}
                className={[
                  'paper-face-stage',
                  canSwipe ? 'is-swipeable' : '',
                  dragState ? 'is-dragging' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                style={{ aspectRatio: `${bounds.width} / ${bounds.height}` }}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={(e) => finishSwipe(e, false)}
                onPointerCancel={(e) => finishSwipe(e, true)}
                onClickCapture={(e) => {
                  if (suppressClickRef.current) {
                    e.stopPropagation();
                    e.preventDefault();
                  }
                }}
              >
                <div
                  className="paper-grid-surface"
                  role="grid"
                  aria-label={`Your paper, ${bounds.width} by ${bounds.height}`}
                  style={{
                    gridTemplateRows: `repeat(${bounds.height}, minmax(0, 1fr))`,
                  }}
                >
                  {visibleCells.map((row, rIdx) => (
                    <div
                      key={`row-${rIdx}`}
                      className="paper-grid-row"
                      role="row"
                      style={{
                        gridTemplateColumns: `repeat(${bounds.width}, minmax(0, 1fr))`,
                      }}
                    >
                      {row.map((cell, cIdx) => {
                        const absX = bounds.x0 + cIdx;
                        const absY = bounds.y0 + rIdx;
                        const key = `${absX},${absY}`;
                        const isHiddenDuringAnim = animData !== null && (
                          animatingFold?.axis === 'V'
                            ? animatingFold.side === 'L'
                              ? absX < animatingFold.k
                              : absX >= animatingFold.k
                            : animatingFold?.side === 'T'
                              ? absY < animatingFold.k
                              : absY >= animatingFold!.k
                        );

                        const isMovingInDrag = Boolean(dragState && moving.has(key));
                        let dragCellStyle: React.CSSProperties | undefined;
                        if (dragState && !reducedMotion && isMovingInDrag) {
                          const p = dragState.progress;
                          const shift = p * 5;
                          const tx =
                            dragState.fold.axis === 'V'
                              ? dragState.fold.side === 'L'
                                ? shift
                                : -shift
                              : 0;
                          const ty =
                            dragState.fold.axis === 'H'
                              ? dragState.fold.side === 'T'
                                ? shift
                                : -shift
                              : 0;
                          const isOverDrag = dragState.fold.mode === 'over';
                          const liftY = isOverDrag ? -3 * p : 2 * p;
                          const scale = 1 + (isOverDrag ? 0.03 : -0.02) * p;
                          dragCellStyle = {
                            transform: `translate3d(${tx.toFixed(1)}px, ${(ty + liftY).toFixed(1)}px, 0) scale(${scale.toFixed(3)})`,
                            zIndex: isOverDrag ? 4 : 1,
                            boxShadow: isOverDrag
                              ? `0 ${Math.round(4 + 6 * p)}px ${Math.round(8 + 8 * p)}px rgba(0, 0, 0, 0.24)`
                              : undefined,
                            borderRadius: '6px',
                          };
                        }

                        return (
                          <div
                            key={key}
                            className={`paper-cell-slot ${isHiddenDuringAnim ? 'anim-source-hidden' : ''}`}
                            role="gridcell"
                            style={dragCellStyle}
                            aria-label={`Row ${rIdx + 1} column ${cIdx + 1}, ${CLOTH_NAMES[cell.color] ?? 'cloth'}, ${cell.up === 'F' ? 'front' : 'back'} face, ${stackCounts[rIdx]?.[cIdx] ?? 1} layers`}
                          >
                            <PaperCell
                              color={cell.color}
                              up={cell.up}
                              layers={stackCounts[rIdx]?.[cIdx] ?? 1}
                              highContrast={highContrast}
                              isGhostSource={moving.has(key)}
                              isGhostTarget={targetSet.has(key)}
                            />
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>

                {/* 3D Animated Folding Flap */}
                {animData && animatingFold && (
                  <>
                    <div
                      className={`fold-sweep-shadow ${animatingFold.mode === 'under' ? 'is-under' : 'is-over'}`}
                      aria-hidden="true"
                    />
                    <div
                      className={`fold-flap-3d ${animData.animClass}`}
                      style={{
                        left: `${animData.leftPct}%`,
                        top: `${animData.topPct}%`,
                        width: `${animData.widthPct}%`,
                        height: `${animData.heightPct}%`,
                        transformOrigin: animData.origin,
                      }}
                      aria-hidden="true"
                    >
                      <div
                        className="fold-flap-face fold-flap-front"
                        style={{
                          gridTemplateColumns: `repeat(${animData.flapWidth}, 1fr)`,
                          gridTemplateRows: `repeat(${animData.flapHeight}, 1fr)`,
                        }}
                      >
                        {animData.frontCells.map((row, ry) =>
                          row.map((cell, rx) => (
                            <PaperCell
                              key={`af-${rx}-${ry}`}
                              color={cell.color}
                              up={cell.up}
                              highContrast={highContrast}
                            />
                          )),
                        )}
                      </div>
                      <div
                        className={`fold-flap-face fold-flap-back ${animatingFold.axis === 'H' ? 'flip-h' : 'flip-v'}`}
                        style={{
                          gridTemplateColumns: `repeat(${animData.flapWidth}, 1fr)`,
                          gridTemplateRows: `repeat(${animData.flapHeight}, 1fr)`,
                        }}
                      >
                        {animData.backCells.map((row, ry) =>
                          row.map((cell, rx) => (
                            <PaperCell
                              key={`ab-${rx}-${ry}`}
                              color={cell.color}
                              up={cell.up}
                              highContrast={highContrast}
                            />
                          )),
                        )}
                      </div>
                    </div>
                  </>
                )}

                {/* Visual Crease Lines & Non-Overlapping Interactive Handles */}
                {interactive && !flippedView && !animatingFold && (
                  <>
                    <div className="crease-visual-layer" aria-hidden="true">
                      {verticalCreases.map((crease) => {
                        const pct = ((crease.k - bounds.x0) / bounds.width) * 100;
                        const id = `V-${crease.k}`;
                        const active =
                          hoveredCrease === id ||
                          (selectedCrease?.axis === 'V' && selectedCrease.k === crease.k) ||
                          (dragState?.fold.axis === 'V' && dragState.fold.k === crease.k);
                        return (
                          <span
                            key={id}
                            className={`crease-visual-line is-v ${active ? 'is-active' : ''}`}
                            style={{ left: `${pct}%` }}
                          />
                        );
                      })}
                      {horizontalCreases.map((crease) => {
                        const pct = ((crease.k - bounds.y0) / bounds.height) * 100;
                        const id = `H-${crease.k}`;
                        const active =
                          hoveredCrease === id ||
                          (selectedCrease?.axis === 'H' && selectedCrease.k === crease.k) ||
                          (dragState?.fold.axis === 'H' && dragState.fold.k === crease.k);
                        return (
                          <span
                            key={id}
                            className={`crease-visual-line is-h ${active ? 'is-active' : ''}`}
                            style={{ top: `${pct}%` }}
                          />
                        );
                      })}
                    </div>

                    <div className="crease-layer">
                      {verticalCreases.map((crease) => {
                        const pct = ((crease.k - bounds.x0) / bounds.width) * 100;
                        const handleTopPct = (0.5 / bounds.height) * 100;
                        const id = `V-${crease.k}`;
                        const active =
                          selectedCrease?.axis === 'V' && selectedCrease.k === crease.k;
                        return (
                          <React.Fragment key={id}>
                            <div
                              className="crease-hit-strip is-v"
                              style={{ left: `${pct}%` }}
                              aria-hidden="true"
                              onClick={() => onSelectCrease(crease)}
                              onMouseEnter={() => setHoveredCrease(id)}
                              onMouseLeave={() => setHoveredCrease(null)}
                            />
                            <button
                              type="button"
                              className={`crease-btn crease-v ${active ? 'is-active' : ''}`}
                              style={{ left: `${pct}%`, top: `${handleTopPct}%` }}
                              aria-label={crease.label}
                              title="Crease"
                              aria-pressed={active}
                              onClick={() => onSelectCrease(crease)}
                              onMouseEnter={() => setHoveredCrease(id)}
                              onMouseLeave={() => setHoveredCrease(null)}
                            >
                              <span className="crease-grip" aria-hidden="true" />
                            </button>
                          </React.Fragment>
                        );
                      })}
                      {horizontalCreases.map((crease) => {
                        const pct = ((crease.k - bounds.y0) / bounds.height) * 100;
                        const handleLeftPct = (0.5 / bounds.width) * 100;
                        const id = `H-${crease.k}`;
                        const active =
                          selectedCrease?.axis === 'H' && selectedCrease.k === crease.k;
                        return (
                          <React.Fragment key={id}>
                            <div
                              className="crease-hit-strip is-h"
                              style={{ top: `${pct}%` }}
                              aria-hidden="true"
                              onClick={() => onSelectCrease(crease)}
                              onMouseEnter={() => setHoveredCrease(id)}
                              onMouseLeave={() => setHoveredCrease(null)}
                            />
                            <button
                              type="button"
                              className={`crease-btn crease-h ${active ? 'is-active' : ''}`}
                              style={{ top: `${pct}%`, left: `${handleLeftPct}%` }}
                              aria-label={crease.label}
                              title="Crease"
                              aria-pressed={active}
                              onClick={() => onSelectCrease(crease)}
                              onMouseEnter={() => setHoveredCrease(id)}
                              onMouseLeave={() => setHoveredCrease(null)}
                            >
                              <span className="crease-grip" aria-hidden="true" />
                            </button>
                          </React.Fragment>
                        );
                      })}
                    </div>
                  </>
                )}

                {coachArrowStyle && interactive && !flippedView && !dragState && !animatingFold && !selectedCrease && (
                  <div className="swipe-coach-overlay" aria-hidden="true">
                    <div className="swipe-coach-anchor" style={coachArrowStyle}>
                      <svg className="swipe-coach-arrow" viewBox="0 0 120 40" fill="none">
                        <path
                          d="M20 20 H95"
                          stroke="var(--surface)"
                          strokeWidth="6.5"
                          strokeLinecap="square"
                        />
                        <polyline
                          points="83,10 97,20 83,30"
                          stroke="var(--surface)"
                          strokeWidth="6.5"
                          strokeLinecap="square"
                          strokeLinejoin="miter"
                        />
                        <path
                          d="M20 20 H94"
                          stroke="currentColor"
                          strokeWidth="2.8"
                          strokeDasharray="6 5"
                          strokeLinecap="square"
                        />
                        <polyline
                          points="84,11 96,20 84,29"
                          stroke="currentColor"
                          strokeWidth="2.8"
                          strokeLinecap="square"
                          strokeLinejoin="miter"
                        />
                        <rect
                          className="swipe-coach-dot"
                          x="18"
                          y="14"
                          width="12"
                          height="12"
                          rx="2"
                          fill="var(--accent)"
                          stroke="var(--surface)"
                          strokeWidth="2"
                        />
                      </svg>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Underside / Back Face (pre-rotated 180deg so 3D card flip aligns physically) */}
            <div
              className="paper-card-face is-back"
              aria-hidden={!flippedView}
              style={{ pointerEvents: flippedView ? undefined : 'none' }}
            >
              <div className="paper-edge-markers">
                <span className="paper-edge-tag tip-wrap" data-tip="Left" title="Left edge" aria-hidden="true">◂ R</span>
                <span className="paper-edge-face-tag is-back tip-wrap" data-tip="Underside" title="Back side" aria-hidden="true">BACK</span>
                <span className="paper-edge-tag is-origin tip-wrap tip-right" data-tip="Right" title="Right edge" aria-hidden="true">L ▸</span>
              </div>

              <div
                className="paper-face-stage"
                style={{ aspectRatio: `${bounds.width} / ${bounds.height}` }}
              >
                <div
                  className="paper-grid-surface"
                  role="grid"
                  aria-label={`Underside of paper, ${bounds.width} by ${bounds.height}`}
                  style={{
                    gridTemplateRows: `repeat(${bounds.height}, minmax(0, 1fr))`,
                  }}
                >
                  {undersideRows.map((row, rIdx) => (
                    <div
                      key={`u-row-${rIdx}`}
                      className="paper-grid-row"
                      role="row"
                      style={{
                        gridTemplateColumns: `repeat(${bounds.width}, minmax(0, 1fr))`,
                      }}
                    >
                      {row.map((cell, cIdx) => (
                        <div
                          key={`u-${cIdx}-${rIdx}`}
                          className="paper-cell-slot"
                          role="gridcell"
                          aria-label={`Underside row ${rIdx + 1} column ${cIdx + 1}, ${CLOTH_NAMES[cell.color] ?? 'cloth'}, ${cell.up === 'F' ? 'front' : 'back'} face, ${cell.layers} layers`}
                        >
                          <PaperCell
                            color={cell.color}
                            up={cell.up}
                            layers={cell.layers}
                            highContrast={highContrast}
                          />
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {onSwipeFold && (
          <div
            className={`swipe-mode-bar ${!canSwipe ? 'is-disabled' : ''}`}
            role="group"
            aria-label="Swipe fold mode"
          >
            <button
              type="button"
              className={`swipe-mode-btn ${activeSwipeMode === 'over' ? 'is-active' : ''}`}
              aria-pressed={activeSwipeMode === 'over'}
              title="On top"
              disabled={!canSwipe}
              onClick={() => setActiveSwipeMode('over')}
            >
              <span className="swipe-mode-icon is-over" aria-hidden="true" />
              <span>{STRINGS.swipeOver}</span>
            </button>
            <button
              type="button"
              className={`swipe-mode-btn ${activeSwipeMode === 'under' ? 'is-active' : ''}`}
              aria-pressed={activeSwipeMode === 'under'}
              title="Behind"
              disabled={!canSwipe}
              onClick={() => setActiveSwipeMode('under')}
            >
              <span className="swipe-mode-icon is-under" aria-hidden="true" />
              <span>{STRINGS.swipeUnder}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
