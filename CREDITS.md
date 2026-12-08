# Credits & Assets (`fold-daily`)

All runtime assets are bundled locally inside the repository with zero external CDN or runtime font requests.

## Fonts (SIL Open Font License 1.1)

- **Fraunces** (`fraunces-latin-600.woff2`) — Bundled from `@fontsource/fraunces` (`dist/client/fonts/fraunces-latin-600.woff2` and `assets/fonts/fraunces-latin-600.woff2`), licensed under the SIL Open Font License 1.1.
- **Inter** (`inter-latin-400.woff2`, `inter-latin-600.woff2`) — Bundled from `@fontsource/inter` (`dist/client/fonts/inter-latin-*.woff2` and `assets/fonts/inter-latin-*.woff2`), licensed under the SIL Open Font License 1.1.

## Artwork, Icons & Audio

- **App Icon (`assets/icon.svg`, `assets/icon-1024.png`)**: Original origami square artwork (`1024×1024` RGBA PNG rendered via `sharp` from custom SVG).
- **UI & Wordmark SVGs (`src/client/components/PaperIcons.tsx`, `src/client/preview.ts`)**: Original inline SVG vector paths (custom Fold wordmark with folded terracotta corner `d`, paper pattern motifs, crease direction diagrams, toolbar icons).
- **Audio (`src/client/audio/sound.ts`)**: Procedural Web Audio API sound synthesis (filtered paper crease noise burst + celebratory harmonic chime); no external audio files.

## Open Source Libraries

- **React & React DOM 19**, **@devvit/web**, **Zod**, **Vite**, **Vitest**, **fast-check**, **Playwright**, **@axe-core/playwright**, **ESLint / @typescript-eslint**, **sharp**.
