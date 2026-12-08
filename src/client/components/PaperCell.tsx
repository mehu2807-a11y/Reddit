import React from 'react';
import type { Face } from '../../shared/types';

export interface PaperCellProps {
  readonly color: number;
  readonly up?: Face;
  readonly layers?: number;
  readonly compact?: boolean;
  readonly highContrast?: boolean;
  readonly isGhostTarget?: boolean;
  readonly isGhostSource?: boolean;
  readonly title?: string;
}

const COLOR_NAMES: Readonly<Record<number, string>> = {
  0: 'Sindoor',
  1: 'Peacock',
  2: 'Haldi',
  3: 'Ajrakh',
};

export function PaperCell({
  color,
  up = 'F',
  layers = 1,
  compact = false,
  highContrast = false,
  isGhostTarget = false,
  isGhostSource = false,
  title,
}: PaperCellProps): React.JSX.Element {
  const colorIdx = color >= 0 && color <= 3 ? color : 0;
  const stackExtras = Math.min(Math.max(0, layers - 1), 3);

  return (
    <div
      className={[
        'paper-cell',
        `paper-color-${colorIdx}`,
        up === 'B' ? 'paper-face-back' : 'paper-face-front',
        compact ? 'compact' : '',
        highContrast ? 'high-contrast' : '',
        isGhostTarget ? 'ghost-target' : '',
        isGhostSource ? 'ghost-source' : '',
        stackExtras > 0 ? `stack-${stackExtras}` : '',
      ]
        .filter(Boolean)
        .join(' ')}
      title={title ?? `${COLOR_NAMES[colorIdx] ?? 'Cloth'} (${up === 'F' ? 'Front' : 'Back'})`}
      aria-hidden="true"
    >
      {up === 'B' && !compact && <span className="back-corner-mark" aria-hidden="true" />}

      {layers > 1 && !compact && (
        <span className="layer-pill">×{layers}</span>
      )}
    </div>
  );
}
