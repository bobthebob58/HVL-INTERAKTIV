/**
 * Test helpers for the frontend preview: starts it on a free local port with a stand-in for the web app that records
 * what each page request looked like when it reached Next.js, and lets the web app's own client code
 * (apps/web/src/api) talk to it as a browser would, with the preview's choice cookie.
 *
 * Why: the tests check what the preview hands the web app without loading Next.js, and run the web app's own client
 *      code against it, so a test fails when the preview and the pages stop agreeing.
 * Spec: NFR-008
 * Tests: tools/web-preview/test/routeTable.test.mjs, tools/web-preview/test/webClient.test.mjs,
 *   tools/web-preview/test/previewPages.test.mjs, tools/web-preview/test/previewSafety.test.mjs
 */
import { request } from 'node:http';
import { startPreview } from '../previewServer.mjs';
import { PREVIEW_COOKIE } from '../personas.mjs';

/**
 * Starts the preview with a recording stand-in for the web app.
 * @param {Record<string, string | undefined>} [env] - The environment the preview reads a codespace from.
 * @returns {Promise<{ url: string, port: number, pages: { requests: Array<{ url: string, headers: object }>,
 *   upgrades: Array<{ url: string, headers: object }> }, close: () => Promise<void> }>} The running preview and what
 *   the stand-in saw.
 */
export async function startRecordingPreview(env = {}) {
  const pages = {
    dev: false,
    requests: [],
    upgrades: [],
    async handle(req, res) {
      pages.requests.push({ url: req.url ?? '', headers: { ...req.headers } });
      res.statusCode = 200;
      res.setHeader('content-type', 'text/html; charset=utf-8');
      res.end('<!doctype html><title>stand-in</title>');
    },
    async upgrade(req, socket) {
      pages.upgrades.push({ url: req.url ?? '', headers: { ...req.headers } });
      socket.destroy();
    },
  };
  const preview = await startPreview({ port: 0, pages, env });
  return { url: preview.url, port: preview.port, pages, close: preview.close, address: preview.address };
}

/**
 * The cookie that says who the reviewer is and which language they chose.
 * @param {string} persona - A persona's ID, e.g. `author`.
 * @param {string} [locale] - `nn`, `nb` or `en`.
 * @returns {string} A `Cookie` header value.
 */
export const choiceCookie = (persona, locale = 'nn') => `${PREVIEW_COOKIE}=${persona}.${locale}`;

/**
 * Runs `fn` with `fetch` sending relative paths to the preview, as the web app's code does in a browser, with a cookie
 * on same-origin requests that carry no `Authorization` (a Canvas page sends none, `credentials: 'omit'`).
 * @template T
 * @param {string} base - The preview's origin.
 * @param {string | undefined} cookie - The choice cookie, or none (signed out).
 * @param {() => Promise<T>} fn - The code to run.
 * @returns {Promise<T>} What `fn` returns.
 */
export async function withBrowserFetch(base, cookie, fn) {
  const realFetch = globalThis.fetch;
  globalThis.fetch = (input, init = {}) => {
    const headers = new Headers(init.headers);
    if (cookie && init.credentials !== 'omit') headers.set('cookie', cookie);
    return realFetch(new URL(String(input), base), { ...init, headers });
  };
  try {
    return await fn();
  } finally {
    globalThis.fetch = realFetch;
  }
}

/** The header every request of the web app's own pages to `/api` carries (apps/web/src/api/apiRequest.ts). */
export const OWN_PAGE = { 'x-hvli-request': 'fetch' };

/**
 * Sends one plain request to the preview; an `/api` request carries the own-page header, as the pages' do.
 * @param {string} base - The preview's origin.
 * @param {string} path - Path and query.
 * @param {{ method?: string, cookie?: string, headers?: Record<string, string> }} [options] - What to send.
 * @returns {Promise<Response>} The answer, redirects not followed.
 */
export const send = (base, path, { method = 'GET', cookie, headers = {} } = {}) =>
  fetch(new URL(path, base), {
    method,
    redirect: 'manual',
    headers: { ...(path.startsWith('/api/') ? OWN_PAGE : {}), ...(cookie ? { cookie } : {}), ...headers },
  });

/**
 * Asks the preview for a live-reload connection, as the browser of a development page does.
 * @param {{ port: number, pages: { upgrades: Array<object> } }} preview - The recording preview.
 * @param {string} origin - The page's origin, which the browser sends with the request.
 * @returns {Promise<{ url: string, headers: object } | undefined>} What the stand-in for Next.js received, if anything.
 */
export async function liveReloadWith(preview, origin) {
  const before = preview.pages.upgrades.length;
  await new Promise((resolve) => {
    const req = request({
      host: '127.0.0.1',
      port: preview.port,
      path: '/_next/webpack-hmr',
      headers: {
        connection: 'Upgrade',
        upgrade: 'websocket',
        origin,
        'sec-websocket-key': 'dGhlIHNhbXBsZSBub25jZQ==',
        'sec-websocket-version': '13',
      },
    });
    req.on('upgrade', (_res, socket) => socket.destroy());
    req.on('error', () => resolve());
    req.on('close', () => resolve());
    req.end();
  });
  return preview.pages.upgrades[before];
}
