import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { dateISOForPuzzle, puzzleNumberForDate } from '../src/shared/date';
import {
  deleteDataHandler,
  initHandler,
  leaderboardHandler,
  officialGetProgressHandler,
  officialProgressHandler,
  officialStartHandler,
  officialSubmitHandler,
  practiceSubmitHandler,
  settingsHandler,
  shareHandler,
  statsHandler,
  unlimitedNextHandler,
  unlimitedSubmitHandler,
  type ApiRequestContext,
  type RedditApiAdapter,
} from '../src/server/routes/api';
import { MemoryFoldStore } from '../src/server/store/memory';

const port = 3001;
const clientRoot = join(process.cwd(), 'dist', 'client');
const harnessHtmlPath = join(process.cwd(), 'harness', 'index.html');

const mime: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
};

interface HarnessState {
  nowMs: number;
  anchorRealMs: number;
  loggedIn: boolean;
  userId: string;
  username: string;
  puzzleNumber: number | null;
  isArchive: boolean;
  forceError: boolean;
  flairText: string | null;
  comments: { id: string; text: string }[];
}

let state: HarnessState = {
  nowMs: Date.parse('2026-12-01T12:00:00.000Z'),
  anchorRealMs: Date.now(),
  loggedIn: true,
  userId: 't2_localplayer',
  username: 'paperfolder',
  puzzleNumber: null,
  isArchive: false,
  forceError: false,
  flairText: null,
  comments: [],
};

let store = new MemoryFoldStore(
  () => state.nowMs + Math.max(0, Date.now() - state.anchorRealMs),
);
const seedPostId = 't3_localpost';

async function seedPostDefaults(): Promise<void> {
  const activeN =
    state.puzzleNumber ?? Math.max(1, puzzleNumberForDate(new Date(state.nowMs)));
  await store.setPostPuzzle(seedPostId, activeN);
  await store.setDaySticky(activeN, 't1_localsticky');
}

const mockReddit: RedditApiAdapter = {
  submitComment: (opts) => {
    const id = `t1_comment_${state.comments.length + 1}`;
    state.comments.push({ id, text: opts.text });
    return Promise.resolve({ id, permalink: `/r/fold_daily_dev/comments/local/${id}/` });
  },
  submitCustomPost: () => Promise.resolve({ id: seedPostId }),
  setUserFlair: (opts) => {
    state.flairText = opts.text;
    return Promise.resolve();
  },
  removeUserFlair: () => {
    state.flairText = null;
    return Promise.resolve();
  },
  getCurrentUsername: () => Promise.resolve(state.username),
};

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload));
}

async function readBody(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : (chunk as Buffer));
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  return JSON.parse(raw) as unknown;
}

function buildContext(url: URL, body: unknown): ApiRequestContext {
  const query: Record<string, string | undefined> = {};
  url.searchParams.forEach((value, key) => {
    query[key] = value;
  });
  const activeN =
    state.puzzleNumber ?? Math.max(1, puzzleNumberForDate(new Date(state.nowMs)));

  return {
    userId: state.loggedIn ? state.userId : undefined,
    username: state.loggedIn ? state.username : undefined,
    postId: seedPostId,
    subredditName: 'fold_daily_dev',
    postData: {
      puzzleNumber: activeN,
      dateISO: dateISOForPuzzle(activeN),
      isArchive: state.isArchive,
    },
    body,
    query,
    store,
    reddit: mockReddit,
  };
}

void seedPostDefaults();

async function handleRequest(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const method = req.method ?? 'GET';
  const url = new URL(req.url ?? '/', 'http://127.0.0.1');

  try {
    if (url.pathname === '/__harness/state' && method === 'GET') {
      sendJson(res, 200, { ok: true, state });
      return;
    }

    if (url.pathname === '/__harness/config' && method === 'POST') {
      const cfg = (await readBody(req)) as Partial<{
        dateISO: string;
        loggedIn: boolean;
        username: string;
        userId: string;
        puzzleNumber: number | null;
        isArchive: boolean;
        forceError: boolean;
      }>;
      if (typeof cfg.dateISO === 'string') {
        state.nowMs = Date.parse(`${cfg.dateISO}T12:00:00.000Z`);
        state.anchorRealMs = Date.now();
      }
      if (typeof cfg.loggedIn === 'boolean') state.loggedIn = cfg.loggedIn;
      if (typeof cfg.username === 'string') state.username = cfg.username;
      if (typeof cfg.userId === 'string') state.userId = cfg.userId;
      if (cfg.puzzleNumber !== undefined) state.puzzleNumber = cfg.puzzleNumber;
      if (typeof cfg.isArchive === 'boolean') state.isArchive = cfg.isArchive;
      if (typeof cfg.forceError === 'boolean') state.forceError = cfg.forceError;
      await seedPostDefaults();
      sendJson(res, 200, { ok: true, state });
      return;
    }

    if (url.pathname === '/__harness/reset' && method === 'POST') {
      state = {
        nowMs: Date.parse('2026-12-01T12:00:00.000Z'),
        anchorRealMs: Date.now(),
        loggedIn: true,
        userId: 't2_localplayer',
        username: 'paperfolder',
        puzzleNumber: null,
        isArchive: false,
        forceError: false,
        flairText: null,
        comments: [],
      };
      store = new MemoryFoldStore(
        () => state.nowMs + Math.max(0, Date.now() - state.anchorRealMs),
      );
      await seedPostDefaults();
      sendJson(res, 200, { ok: true });
      return;
    }

    if (url.pathname.startsWith('/api/')) {
      if (state.forceError) {
        sendJson(res, 500, { ok: false, error: { code: 'FORCED_ERROR', message: 'Simulated error' } });
        return;
      }
      await seedPostDefaults();

      if (url.pathname === '/api/init' && method === 'GET') {
        sendJson(res, 200, await initHandler(buildContext(url, undefined)));
        return;
      }
      if (url.pathname === '/api/leaderboard' && method === 'GET') {
        sendJson(res, 200, await leaderboardHandler(buildContext(url, undefined)));
        return;
      }
      if (url.pathname === '/api/stats' && method === 'GET') {
        sendJson(res, 200, await statsHandler(buildContext(url, undefined)));
        return;
      }
      if (url.pathname === '/api/official/progress' && method === 'GET') {
        sendJson(res, 200, await officialGetProgressHandler(buildContext(url, undefined)));
        return;
      }
      if (url.pathname === '/api/unlimited/next' && method === 'GET') {
        sendJson(res, 200, await unlimitedNextHandler(buildContext(url, undefined)));
        return;
      }

      if (method === 'POST') {
        const body = await readBody(req);
        const ctx = buildContext(url, body);
        if (url.pathname === '/api/official/start') {
          sendJson(res, 200, await officialStartHandler(ctx));
          return;
        }
        if (url.pathname === '/api/official/progress') {
          sendJson(res, 200, await officialProgressHandler(ctx));
          return;
        }
        if (url.pathname === '/api/official/submit') {
          sendJson(res, 200, await officialSubmitHandler(ctx));
          return;
        }
        if (url.pathname === '/api/practice/submit') {
          sendJson(res, 200, await practiceSubmitHandler(ctx));
          return;
        }
        if (url.pathname === '/api/unlimited/submit') {
          sendJson(res, 200, await unlimitedSubmitHandler(ctx));
          return;
        }
        if (url.pathname === '/api/settings') {
          sendJson(res, 200, await settingsHandler(ctx));
          return;
        }
        if (url.pathname === '/api/share') {
          sendJson(res, 200, await shareHandler(ctx));
          return;
        }
        if (url.pathname === '/api/delete-my-data') {
          sendJson(res, 200, await deleteDataHandler(ctx));
          return;
        }
      }
    }

    if (url.pathname === '/harness') {
      const html = await readFile(harnessHtmlPath);
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(html);
      return;
    }

    let requested = url.pathname;
    if (requested === '/' || requested === '/src/client/game.html') requested = '/game.html';
    if (requested === '/src/client/preview.html') requested = '/preview.html';

    const resolved = normalize(join(clientRoot, requested));
    if (!resolved.startsWith(clientRoot)) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }

    const file = await readFile(resolved);
    res.writeHead(200, {
      'Content-Type': mime[extname(resolved)] ?? 'application/octet-stream',
    });
    res.end(file);
  } catch (error) {
    sendJson(res, 404, {
      ok: false,
      error: {
        code: 'NOT_FOUND',
        message: error instanceof Error ? error.message : 'Not found',
      },
    });
  }
}

createServer((req, res) => {
  void handleRequest(req, res);
}).listen(port, '127.0.0.1', () => {
  console.log(`Fold local harness: http://127.0.0.1:${port}/game.html (and /harness, /preview.html)`);
});
