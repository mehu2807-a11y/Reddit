import React from 'react';
import type { Fold } from '../../shared/types';

export function FoldWordmark({ compact = false }: { compact?: boolean }): React.JSX.Element {
  return (
    <svg
      className={compact ? 'wordmark-svg compact' : 'wordmark-svg'}
      viewBox="0 0 116 36"
      role="img"
      aria-label="Fold"
    >
      <text
        x="2"
        y="28"
        fontFamily="Fraunces, Georgia, serif"
        fontWeight="600"
        fontSize="30"
        fill="currentColor"
        letterSpacing="-0.6"
      >
        Fol
      </text>
      {/* Bespoke 'd' with crisply folded origami corner */}
      <g transform="translate(49, 3)">
        <path
          d="M14 2 V25 H6 C2.5 25 0 22.5 0 19 C0 15.5 2.5 13 6 13 H14"
          fill="none"
          stroke="currentColor"
          strokeWidth="3.1"
          strokeLinecap="square"
          strokeLinejoin="miter"
        />
        <polygon points="14,2 22,9 14,9" fill="var(--accent)" />
        <polyline points="14,2 14,9 22,9" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="miter" />
      </g>
    </svg>
  );
}

export function HelpIcon(): React.JSX.Element {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden="true"
    >
      <polygon points="4,4 15.5,4 20,8.5 20,20 4,20" />
      <polyline points="15.5,4 15.5,8.5 20,8.5" strokeWidth="1.4" />
      <path d="M9.7 10a2.3 2.3 0 0 1 4.5.7c0 1.4-2.2 1.8-2.2 3.1" />
      <rect x="11.2" y="16.2" width="1.6" height="1.6" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function StatsIcon(): React.JSX.Element {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden="true"
    >
      <path d="M3 19.5h18" />
      <rect x="4.5" y="12.5" width="3.5" height="7" />
      <rect x="10.25" y="5" width="3.5" height="14.5" />
      <rect x="16" y="9" width="3.5" height="10.5" />
    </svg>
  );
}

export function SettingsIcon(): React.JSX.Element {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden="true"
    >
      <line x1="4" y1="6.5" x2="20" y2="6.5" />
      <rect x="7" y="4.2" width="3.5" height="4.6" fill="var(--surface)" />
      <line x1="4" y1="12" x2="20" y2="12" />
      <rect x="13.5" y="9.7" width="3.5" height="4.6" fill="var(--accent)" />
      <line x1="4" y1="17.5" x2="20" y2="17.5" />
      <rect x="8.5" y="15.2" width="3.5" height="4.6" fill="var(--surface)" />
    </svg>
  );
}

export function TrophyIcon(): React.JSX.Element {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden="true"
    >
      <polygon points="6.5,4.5 17.5,4.5 15.5,13 12,15.5 8.5,13" />
      <path d="M6.5 6.5H4v3.5l2.8 1.5" />
      <path d="M17.5 6.5H20v3.5l-2.8 1.5" />
      <line x1="12" y1="15.5" x2="12" y2="19.5" />
      <line x1="8" y1="19.5" x2="16" y2="19.5" />
    </svg>
  );
}

export function InfinityIcon(): React.JSX.Element {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden="true"
    >
      <polygon points="3.5,8.5 7.5,7 12,12 7.5,17 3.5,15.5" />
      <polygon points="20.5,8.5 16.5,7 12,12 16.5,17 20.5,15.5" />
    </svg>
  );
}

export function UndoIcon(): React.JSX.Element {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden="true"
    >
      <polyline points="8.5,13.5 4,9 8.5,4.5" />
      <path d="M4.5 9H15.5V19H11" />
    </svg>
  );
}

export function ResetIcon(): React.JSX.Element {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden="true"
    >
      <polyline points="4.5,4.5 4.5,9.5 9.5,9.5" />
      <path d="M5.5 9.5L9.5 5H18.5V19H5.5V14.5" />
    </svg>
  );
}

export function FlipViewIcon(): React.JSX.Element {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden="true"
    >
      <line x1="12" y1="3" x2="12" y2="21" strokeDasharray="2.5 2.5" />
      <polygon points="4.5,7 9.5,7 9.5,17 4.5,17" />
      <polygon points="14.5,7 19.5,7 19.5,17 14.5,17" fill="var(--surface-2)" />
      <polyline points="17.5,4.5 20,7 17.5,9.5" />
    </svg>
  );
}

export function FlameIcon(): React.JSX.Element {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <polygon points="12,2.5 18.5,11 16,19.5 8,19.5 5.5,11" fill="var(--accent)" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="miter" />
      <polygon points="12,9.5 14.8,14 12,18 9.2,14" fill="var(--accent-text)" opacity="0.85" />
    </svg>
  );
}

export function StarIcon({ filled }: { filled: boolean }): React.JSX.Element {
  return (
    <svg
      width="30"
      height="30"
      viewBox="0 0 24 24"
      fill={filled ? '#E2A619' : 'none'}
      stroke={filled ? 'var(--ink-border)' : 'var(--crease)'}
      strokeWidth="1.5"
      strokeLinejoin="miter"
      aria-hidden="true"
    >
      <polygon points="12,2.5 14.7,8.7 21.3,9.5 16.4,14 17.7,20.5 12,17.2 6.3,20.5 7.6,14 2.7,9.5 9.3,8.7" />
      {filled && (
        <path
          d="M12 2.5V17.2M12 12L21.3 9.5M12 12L2.7 9.5M12 12L17.7 20.5M12 12L6.3 20.5"
          stroke="#9A6900"
          strokeWidth="0.9"
          strokeOpacity="0.6"
        />
      )}
    </svg>
  );
}

export function FoldMotionIcon({ fold }: { fold: Fold }): React.JSX.Element {
  const isOver = fold.mode === 'over';
  if (fold.axis === 'V') {
    const fromLeft = fold.side === 'L';
    return (
      <svg width="28" height="24" viewBox="0 0 28 24" fill="none" aria-hidden="true">
        <rect x="3" y="4" width="10" height="16" rx="1" fill={fromLeft ? 'var(--accent)' : 'var(--surface-2)'} stroke="currentColor" strokeWidth="1.5" opacity={fromLeft ? (isOver ? 0.95 : 0.45) : 1} />
        <rect x="15" y="4" width="10" height="16" rx="1" fill={!fromLeft ? 'var(--accent)' : 'var(--surface-2)'} stroke="currentColor" strokeWidth="1.5" opacity={!fromLeft ? (isOver ? 0.95 : 0.45) : 1} />
        <line x1="14" y1="2" x2="14" y2="22" stroke="var(--crease)" strokeWidth="1.5" strokeDasharray="2 2" />
        {fromLeft ? (
          <path d={isOver ? 'M7 9 C11 3, 17 3, 21 9' : 'M7 15 C11 21, 17 21, 21 15'} stroke="currentColor" strokeWidth="1.8" strokeLinecap="square" />
        ) : (
          <path d={isOver ? 'M21 9 C17 3, 11 3, 7 9' : 'M21 15 C17 21, 11 21, 7 15'} stroke="currentColor" strokeWidth="1.8" strokeLinecap="square" />
        )}
        <rect x={(fromLeft ? 21 : 7) - 1.8} y={(isOver ? 9 : 15) - 1.8} width="3.6" height="3.6" fill="currentColor" />
      </svg>
    );
  }
  const fromTop = fold.side === 'T';
  return (
    <svg width="28" height="24" viewBox="0 0 28 24" fill="none" aria-hidden="true">
      <rect x="6" y="3" width="16" height="8" rx="1" fill={fromTop ? 'var(--accent)' : 'var(--surface-2)'} stroke="currentColor" strokeWidth="1.5" opacity={fromTop ? (isOver ? 0.95 : 0.45) : 1} />
      <rect x="6" y="13" width="16" height="8" rx="1" fill={!fromTop ? 'var(--accent)' : 'var(--surface-2)'} stroke="currentColor" strokeWidth="1.5" opacity={!fromTop ? (isOver ? 0.95 : 0.45) : 1} />
      <line x1="3" y1="12" x2="25" y2="12" stroke="var(--crease)" strokeWidth="1.5" strokeDasharray="2 2" />
      {fromTop ? (
        <path d={isOver ? 'M14 6 C21 9, 21 15, 14 18' : 'M14 6 C7 9, 7 15, 14 18'} stroke="currentColor" strokeWidth="1.8" strokeLinecap="square" />
      ) : (
        <path d={isOver ? 'M14 18 C21 15, 21 9, 14 6' : 'M14 18 C7 15, 7 9, 14 6'} stroke="currentColor" strokeWidth="1.8" strokeLinecap="square" />
      )}
      <rect x={14 - 1.8} y={(fromTop ? 18 : 6) - 1.8} width="3.6" height="3.6" fill="currentColor" />
    </svg>
  );
}
