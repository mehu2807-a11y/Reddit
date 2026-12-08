import { requestExpandedMode } from '@devvit/web/client';
import { formatShortDate } from '../shared/date';
import { origamiTitleForSheet } from '../shared/scoring';
import type { FoldInitData, PaperGrid } from '../shared/types';
import './preview.css';

const PALETTE = ['#C9422B', '#137A6E', '#DF9A14', '#22346E'];

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderGridSvg(grid: PaperGrid, prefix: string): string {
  const rows = grid.length;
  const cols = grid[0]?.length ?? 1;
  const maxDim = Math.max(rows, cols);
  const cell = Math.floor((80 - (maxDim - 1) * 3) / maxDim);
  const totalW = cols * cell + (cols - 1) * 3;
  const totalH = rows * cell + (rows - 1) * 3;
  const ox = Math.floor((84 - totalW) / 2);
  const oy = Math.floor((84 - totalH) / 2);

  const rects: string[] = [];
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      const color = grid[y][x] ?? 0;
      const fill = PALETTE[color] ?? PALETTE[0];
      const rx = ox + x * (cell + 3);
      const ry = oy + y * (cell + 3);
      const cx = rx + cell / 2;
      const cy = ry + cell / 2;
      rects.push(
        `<rect x="${rx}" y="${ry}" width="${cell}" height="${cell}" rx="1.5" fill="${fill}" stroke="rgba(27,25,23,0.28)" stroke-width="1"/>`,
      );
      if (color === 0) {
        // Sanganeri Sindoor paisley/teardrop
        const r = cell * 0.23;
        rects.push(
          `<path d="M${cx} ${cy - r} C${cx + r * 1.1} ${cy - r * 0.2}, ${cx + r} ${cy + r}, ${cx} ${cy + r} C${cx - r * 0.9} ${cy + r * 0.8}, ${cx - r * 0.5} ${cy}, ${cx} ${cy - r} Z" fill="#FFF3E0" fill-opacity="0.9"/>`,
        );
        rects.push(`<circle cx="${cx}" cy="${cy + r * 0.2}" r="${Math.max(1.2, cell * 0.08)}" fill="#F5B82E"/>`);
      } else if (color === 1) {
        // Bagru Peacock trellis diamond
        const d = cell * 0.34;
        rects.push(
          `<polygon points="${cx},${cy - d} ${cx + d},${cy} ${cx},${cy + d} ${cx - d},${cy}" fill="none" stroke="#F7F1DC" stroke-width="1.4" stroke-opacity="0.9"/>`,
        );
        rects.push(`<circle cx="${cx}" cy="${cy}" r="${Math.max(1.3, cell * 0.09)}" fill="#E8A91E"/>`);
      } else if (color === 2) {
        // Haldi Bandhani tie-dye cluster
        const off = cell * 0.22;
        rects.push(`<circle cx="${cx}" cy="${cy}" r="${Math.max(1.8, cell * 0.12)}" fill="#FFF8DC" stroke="#924600" stroke-width="0.7"/>`);
        rects.push(`<circle cx="${cx - off}" cy="${cy - off}" r="${Math.max(1.1, cell * 0.08)}" fill="#FFF8DC"/>`);
        rects.push(`<circle cx="${cx + off}" cy="${cy - off}" r="${Math.max(1.1, cell * 0.08)}" fill="#FFF8DC"/>`);
        rects.push(`<circle cx="${cx - off}" cy="${cy + off}" r="${Math.max(1.1, cell * 0.08)}" fill="#FFF8DC"/>`);
        rects.push(`<circle cx="${cx + off}" cy="${cy + off}" r="${Math.max(1.1, cell * 0.08)}" fill="#FFF8DC"/>`);
      } else if (color === 3) {
        // Kutch Ajrakh 8-point star
        const outer = cell * 0.34;
        const inner = cell * 0.16;
        rects.push(
          `<polygon points="${cx},${cy - outer} ${cx + inner},${cy - inner} ${cx + outer},${cy} ${cx + inner},${cy + inner} ${cx},${cy + outer} ${cx - inner},${cy + inner} ${cx - outer},${cy} ${cx - inner},${cy - inner}" fill="#EEF3FF" fill-opacity="0.9"/>`,
        );
        rects.push(`<circle cx="${cx}" cy="${cy}" r="${Math.max(1.3, cell * 0.09)}" fill="#E36647"/>`);
      }
    }
  }

  return `<svg class="mini-svg" viewBox="0 0 84 84" role="img" aria-label="${escapeHtml(prefix)}">${rects.join('')}</svg>`;
}

function renderLoading(root: HTMLElement): void {
  root.innerHTML = `
    <main class="preview-card">
      <div class="preview-top"><span class="meta-pill">Fold</span></div>
      <div class="skeleton" aria-hidden="true"></div>
      <button type="button" class="play-btn" disabled>Loading…</button>
    </main>
  `;
}

function renderError(root: HTMLElement, onRetry: () => void): void {
  root.innerHTML = `
    <main class="preview-card">
      <p class="preview-copy">Can't reach the game server. Check your connection.</p>
      <button type="button" class="play-btn" id="fold-retry-btn">Retry</button>
    </main>
  `;
  root.querySelector('#fold-retry-btn')?.addEventListener('click', onRetry);
}

function renderCard(root: HTMLElement, data: FoldInitData): void {
  const shortDate = formatShortDate(data.dateISO);
  const res = data.user.todayResult;
  const inProg = data.user.inProgress;

  let buttonText = 'Play';
  if (data.isArchive) buttonText = 'Play archive';
  else if (res) buttonText = 'See results';
  else if (inProg && inProg.folds > 0) buttonText = 'Continue';

  let description = 'Fold the sheet to match the pattern.';
  if (res) {
    const scorePart =
      res.gaveUp || res.folds === null
        ? 'DNF'
        : `${res.folds} ${res.folds === 1 ? 'fold' : 'folds'} (par ${res.par})`;
    description = `${scorePart} ${res.starString} · Streak ${data.user.streak.current}`;
  }

  const sheetTitle = origamiTitleForSheet(data.puzzleNumber);
  const parts: string[] = [sheetTitle, `${data.puzzle.W}×${data.puzzle.H} · par ${data.par}`];
  if (data.user.loggedIn && data.user.streak.current > 0 && !res) {
    parts.push(`🔥 ${data.user.streak.current}d streak`);
  }
  if (data.user.loggedIn && (data.user.stats?.totalStars ?? 0) > 0) {
    parts.push(`${data.user.stats!.totalStars}★`);
  }
  if (data.community.playersToday >= 10) {
    parts.push(`${data.community.playersToday.toLocaleString()} played`);
  }
  const statsLine = parts.join(' · ');
  const attribution = data.subredditName ? `r/${data.subredditName}` : 'Daily Puzzle';

  root.innerHTML = `
    <main class="preview-card">
      <div class="preview-top">
        <div class="preview-brand">
          <svg class="wordmark" viewBox="0 0 116 36" role="img" aria-label="Fold">
            <text x="2" y="28" font-family="Fraunces, Georgia, serif" font-weight="600" font-size="30" fill="currentColor" letter-spacing="-0.6">Fol</text>
            <g transform="translate(49, 3)">
              <path d="M14 2 V25 H6 C2.5 25 0 22.5 0 19 C0 15.5 2.5 13 6 13 H14" fill="none" stroke="currentColor" stroke-width="3.1" stroke-linecap="square" stroke-linejoin="miter"/>
              <polygon points="14,2 22,9 14,9" fill="var(--accent)"/>
              <polyline points="14,2 14,9 22,9" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="miter"/>
            </g>
          </svg>
        </div>
        <div class="preview-meta-group">
          <span class="meta-pill">#${data.puzzleNumber} · ${escapeHtml(shortDate)} · ${escapeHtml(attribution)}</span>
          ${data.isArchive ? '<span class="archive-badge">Archive</span>' : ''}
        </div>
      </div>

      <div class="preview-boards" role="group" aria-label="Puzzle preview">
        <div class="mini-wrap">
          <span class="mini-label">Target</span>
          ${renderGridSvg(data.puzzle.target, `Target ${data.puzzle.target[0]?.length ?? 1} by ${data.puzzle.target.length}`)}
        </div>
        <div class="preview-fold-divider" aria-hidden="true">
          <svg class="arrow-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" stroke-linejoin="miter">
            <path d="M19 12H5.5"/>
            <polyline points="11,6.5 5.5,12 11,17.5"/>
          </svg>
        </div>
        <div class="mini-wrap">
          <span class="mini-label">Sheet ${data.puzzle.W}×${data.puzzle.H}</span>
          ${renderGridSvg(data.puzzle.front, `Unfolded paper ${data.puzzle.W} by ${data.puzzle.H}`)}
        </div>
      </div>

      <div class="preview-caption">
        <p class="preview-copy">${escapeHtml(description)}</p>
        <p class="preview-stats">${escapeHtml(statsLine)}</p>
      </div>
      <button type="button" class="play-btn" id="fold-play-btn">${escapeHtml(buttonText)}</button>
    </main>
  `;

  root.querySelector('#fold-play-btn')?.addEventListener('click', (event) => {
    try {
      requestExpandedMode(event as MouseEvent, 'game');
    } catch {
      window.location.href = './game.html';
    }
  });
}

const rootEl = document.getElementById('root')!;

async function loadPreview(): Promise<void> {
  renderLoading(rootEl);
  try {
    const response = await fetch('/api/init');
    const payload = (await response.json()) as { ok: boolean; data?: FoldInitData };
    if (!response.ok || !payload.ok || !payload.data) {
      throw new Error('Failed to load preview');
    }
    renderCard(rootEl, payload.data);
  } catch {
    renderError(rootEl, () => {
      void loadPreview();
    });
  }
}

void loadPreview();
window.addEventListener('focus', () => {
  void loadPreview();
});
