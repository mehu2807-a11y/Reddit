import type { IncomingMessage, ServerResponse } from 'node:http';
import { context, createServer, getServerPort, reddit } from '@devvit/web/server';
import type { T1, T3 } from '@devvit/shared-types/tid.js';
import type { PostData } from '@devvit/shared-types/PostData.js';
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
} from './routes/api';
import {
  createArchivePost,
  createDailyPost,
  type InternalRedditAdapter,
} from './routes/internal';
import { RedisFoldStore } from './store/redis';

const store = new RedisFoldStore();

const redditApiAdapter: RedditApiAdapter = {
  submitComment: async (opts) => {
    const comment = await reddit.submitComment({
      id: opts.id as T1 | T3,
      text: opts.text,
      runAs: opts.runAs,
    });
    return { id: comment.id, permalink: comment.permalink };
  },
  submitCustomPost: async (opts) => {
    const post = await reddit.submitCustomPost({
      subredditName: opts.subredditName,
      title: opts.title,
      entry: opts.entry,
      postData: opts.postData as PostData | undefined,
    });
    return { id: post.id };
  },
  setUserFlair: async (opts) => {
    await reddit.setUserFlair(opts);
  },
  removeUserFlair: async (subredditName, username) => {
    await reddit.removeUserFlair(subredditName, username);
  },
  getCurrentUsername: async () => {
    const direct = await reddit.getCurrentUsername();
    if (direct) return direct;
    try {
      const currentUser = await reddit.getCurrentUser();
      return currentUser?.username;
    } catch {
      return undefined;
    }
  },
};

const internalRedditAdapter: InternalRedditAdapter = {
  submitCustomPost: async (opts) => {
    const post = await reddit.submitCustomPost({
      subredditName: opts.subredditName,
      title: opts.title,
      entry: opts.entry,
      postData: opts.postData as PostData | undefined,
    });
    return { id: post.id, permalink: post.permalink };
  },
  submitComment: async (opts) => {
    const comment = await reddit.submitComment({
      id: opts.id as T1 | T3,
      text: opts.text,
      runAs: opts.runAs,
    });
    return {
      id: comment.id,
      distinguish: (makeSticky?: boolean) => comment.distinguish(makeSticky),
    };
  },
};

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': String(Buffer.byteLength(body)),
  });
  res.end(body);
}

async function readJsonBody(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : (chunk as Buffer));
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  return JSON.parse(raw) as unknown;
}

function buildApiContext(
  url: URL,
  body: unknown,
): ApiRequestContext {
  const query: Record<string, string | undefined> = {};
  url.searchParams.forEach((value, key) => {
    query[key] = value;
  });
  return {
    userId: context.userId,
    username: context.username,
    postId: context.postId,
    subredditName: context.subredditName,
    postData: context.postData as Record<string, unknown> | undefined,
    body,
    query,
    store,
    reddit: redditApiAdapter,
  };
}

const server = createServer(async (req, res) => {
  const method = req.method ?? 'GET';
  const url = new URL(req.url ?? '/', 'http://localhost');

  try {
    if (url.pathname === '/api/init' && method === 'GET') {
      sendJson(res, 200, await initHandler(buildApiContext(url, undefined)));
      return;
    }
    if (url.pathname === '/api/leaderboard' && method === 'GET') {
      sendJson(res, 200, await leaderboardHandler(buildApiContext(url, undefined)));
      return;
    }
    if (url.pathname === '/api/stats' && method === 'GET') {
      sendJson(res, 200, await statsHandler(buildApiContext(url, undefined)));
      return;
    }
    if (url.pathname === '/api/official/progress' && method === 'GET') {
      sendJson(res, 200, await officialGetProgressHandler(buildApiContext(url, undefined)));
      return;
    }
    if (url.pathname === '/api/unlimited/next' && method === 'GET') {
      sendJson(res, 200, await unlimitedNextHandler(buildApiContext(url, undefined)));
      return;
    }

    if (method === 'POST') {
      const body = await readJsonBody(req);
      const apiCtx = buildApiContext(url, body);

      if (url.pathname === '/api/official/start') {
        sendJson(res, 200, await officialStartHandler(apiCtx));
        return;
      }
      if (url.pathname === '/api/official/progress') {
        sendJson(res, 200, await officialProgressHandler(apiCtx));
        return;
      }
      if (url.pathname === '/api/official/submit') {
        sendJson(res, 200, await officialSubmitHandler(apiCtx));
        return;
      }
      if (url.pathname === '/api/practice/submit') {
        sendJson(res, 200, await practiceSubmitHandler(apiCtx));
        return;
      }
      if (url.pathname === '/api/unlimited/submit') {
        sendJson(res, 200, await unlimitedSubmitHandler(apiCtx));
        return;
      }
      if (url.pathname === '/api/settings') {
        sendJson(res, 200, await settingsHandler(apiCtx));
        return;
      }
      if (url.pathname === '/api/share') {
        sendJson(res, 200, await shareHandler(apiCtx));
        return;
      }
      if (url.pathname === '/api/delete-my-data') {
        sendJson(res, 200, await deleteDataHandler(apiCtx));
        return;
      }

      if (url.pathname === '/internal/cron/daily-post' || url.pathname === '/internal/trigger/install') {
        const created = await createDailyPost({
          subredditName: context.subredditName,
          store,
          reddit: internalRedditAdapter,
        });
        sendJson(res, 200, { status: 'ok', postId: created.postId, puzzleNumber: created.puzzleNumber });
        return;
      }

      if (url.pathname === '/internal/menu/create-post') {
        const created = await createDailyPost({
          subredditName: context.subredditName,
          store,
          reddit: internalRedditAdapter,
        });
        sendJson(res, 200, {
          showToast: {
            text: created.created
              ? `Created Fold #${created.puzzleNumber} post`
              : `Fold #${created.puzzleNumber} already posted today`,
            appearance: 'success',
          },
        });
        return;
      }

      if (url.pathname === '/internal/menu/create-archive') {
        const archive = await createArchivePost({
          subredditName: context.subredditName,
          store,
          reddit: internalRedditAdapter,
        });
        if (archive.permalink) {
          sendJson(res, 200, {
            navigateTo: `https://reddit.com${archive.permalink}`,
            showToast: { text: `Created Fold Archive #${archive.puzzleNumber}`, appearance: 'success' },
          });
        } else {
          sendJson(res, 200, {
            showToast: { text: `Created Fold Archive #${archive.puzzleNumber}`, appearance: 'success' },
          });
        }
        return;
      }
    }

    sendJson(res, 404, { ok: false, error: { code: 'NOT_FOUND', message: 'Route not found' } });
  } catch (error) {
    console.error('Server error:', error);
    sendJson(res, 500, { ok: false, error: { code: 'SERVER_ERROR', message: 'Internal error' } });
  }
});

server.on('error', (error) => {
  console.error('Fold Devvit server error:', error);
});

server.listen(getServerPort());
