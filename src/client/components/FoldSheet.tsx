import React from 'react';
import type { Fold } from '../../shared/types';
import { FoldMotionIcon } from './PaperIcons';

export interface CreaseSelection {
  readonly axis: 'V' | 'H';
  readonly k: number;
  readonly label: string;
}

interface FoldSheetProps {
  readonly crease: CreaseSelection | null;
  readonly options: readonly Fold[];
  readonly onChoose: (fold: Fold) => void;
  readonly onPreview: (fold: Fold | null) => void;
  readonly onClose: () => void;
}

function formatOptionLabel(fold: Fold): string {
  const verb = fold.mode === 'over' ? 'Fold' : 'Tuck';
  const side =
    fold.side === 'L'
      ? 'left'
      : fold.side === 'R'
        ? 'right'
        : fold.side === 'T'
          ? 'top'
          : 'bottom';
  return `${verb} ${side} ${fold.mode}`;
}

export function FoldSheet({
  crease,
  options,
  onChoose,
  onPreview,
  onClose,
}: FoldSheetProps): React.JSX.Element | null {
  if (!crease) return null;

  return (
    <div className="fold-sheet" role="dialog" aria-label={`Fold options for ${crease.label}`}>
      <div className="fold-sheet-header">
        <span className="fold-sheet-title">{crease.label}</span>
        <button
          type="button"
          className="fold-sheet-close"
          onClick={onClose}
          aria-label="Cancel fold selection"
        >
          Cancel
        </button>
      </div>
      <div className="fold-sheet-options">
        {options.map((fold, idx) => (
          <button
            key={`${fold.axis}-${fold.k}-${fold.side}-${fold.mode}`}
            type="button"
            className={`fold-option-btn ${fold.mode === 'over' ? 'is-over' : 'is-under'}`}
            onClick={() => onChoose(fold)}
            onMouseEnter={() => onPreview(fold)}
            onMouseLeave={() => onPreview(null)}
            onPointerDown={() => onPreview(fold)}
            onPointerUp={() => onPreview(null)}
            onPointerCancel={() => onPreview(null)}
            onFocus={() => onPreview(fold)}
            onBlur={() => onPreview(null)}
          >
            <FoldMotionIcon fold={fold} />
            <span className="fold-option-text">{formatOptionLabel(fold)}</span>
            <span className="fold-option-key" aria-hidden="true">
              {idx + 1}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
