/**
 * previewServer — the preview's local web server (D-184): the chooser, the API from samples, sign-in and sign-out
 * that lead to the chooser, a placeholder in H5P's place, and every other page from the real web app.
 *
 * Why: NFR-008 lets a reviewer click through the web app without the database, H5P, Feide or Canvas, for example in
 *      the browser version of GitHub Codespaces. It is a development tool and never part of a production build.
 * Spec: NFR-008
 * Invariants:
 *   - Refuses to start with `NODE_ENV=production`; listens on 127.0.0.1 only (a codespace forwards the port).
 *   - Reads no request body and logs nothing about a request itself (Next.js's development server prints each page's
 *     path and status, which hold only sample data).
 *   - A page opened without a choice leads to the chooser, which then returns to it; the web app's own files
 *     (`/_next/`, files with an extension) and the H5P placeholder need no choice.
 *   - `/auth/session` answers for the portal persona with every field the server's answer has; sign-in, sign-out
 *     and every other `/auth/*` path change nothing on a server and lead to the chooser or 404.
 * Collaborators: ./apiAnswers.mjs, ./chooserPage.mjs, ./pageHandoff.mjs, ./previewPages.mjs, ./studioAnswers.mjs,
 *   ./webApp.mjs, ./cli.mjs.
 * Tests: tools/web-preview/test/previewPages.test.mjs, tools/web-preview/test/previewSafety.test.mjs,
 *   tools/web-preview/test/webClient.test.mjs, tools/web-preview/test/webPreview.browser.int.test.mjs
 */
import { createServer } from 'node:http';
import { t } from '../../apps/server/src/i18n/translate.ts';
import { createApiAnswers } from './apiAnswers.mjs';
import { CHOOSER_PATH, chooserHtml, chooserOutcome, choiceSetCookie, safeNext } from './chooserPage.mjs';
import { allowedDevOrigins } from './devOrigins.mjs';
import { handToWebApp, launchChoiceOf, webAppUpgrades } from './pageHandoff.mjs';
import { canvasChoiceOf, choiceOf, sessionOf } from './personas.mjs';
import { PREVIEW_STYLE, PREVIEW_STYLE_PATH, placeholderHtml, sendHtml } from './previewPages.mjs';
import { loadPreviewStudio } from './studioAnswers.mjs';

/** The only address the preview listens on. */
export const PREVIEW_HOST = '127.0.0.1';

/** Paths that are the H5P player's or editor's frames in the real system. */
const H5P_FRAME = /^\/(h5p\/|lti\/(play|edit)(\/|$))/;

/** Paths of the web app's own files, which need no choice. */
const isWebAppFile = (path) =>
  path.startsWith('/_next/') || path.startsWith('/__nextjs') || /\.[a-z0-9]+$/i.test(path);

/** Writes a redirect. */
function redirect(res, location, setCookie) {
  res.statusCode = 303;
  res.setHeader('Location', location);
  res.setHeader('Cache-Control', 'no-store');
  if (setCookie) res.setHeader('Set-Cookie', setCookie);
  res.end();
}

/** Writes an empty answer with a status. */
function sendStatus(res, status) {
  res.statusCode = status;
  res.setHeader('Cache-Control', 'no-store');
  res.end();
}

/** The chooser's address for a page to open afterwards. */
const chooserFor = (next) => `${CHOOSER_PATH}?next=${encodeURIComponent(next)}`;

/** Answers `/auth/*` like the server would for the persona, without a sign-in. */
function answerAuth(req, res, url) {
  const choice = choiceOf(req.headers.cookie);
  if (url.pathname === '/auth/session' && req.method === 'GET') {
    res.setHeader('Cache-Control', 'no-store');
    if (choice && choice.persona !== 'signedOut') {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      return res.end(JSON.stringify(sessionOf(choice)));
    }
    res.statusCode = 401;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    const message = t('error.unauthenticated', {}, choice?.locale ?? 'nn');
    return res.end(
      JSON.stringify({ success: false, errorCode: 'hvl:unauthenticated', httpStatusCode: 401, message }),
    );
  }
  if (url.pathname === '/auth/feide/login' && req.method === 'GET') {
    return redirect(res, chooserFor(safeNext(url.searchParams.get('returnTo'))));
  }
  if (url.pathname === '/auth/logout' && req.method === 'POST') {
    return redirect(res, CHOOSER_PATH, choiceSetCookie('signedOut', choice?.locale ?? 'nn'));
  }
  return sendStatus(res, 404);
}

/** Routes one request. */
async function answer({ api, pages, studio }, req, res) {
  const url = new URL(req.url ?? '/', 'http://preview.invalid');
  const path = url.pathname;
  const reading = req.method === 'GET' || req.method === 'HEAD';
  if (path.startsWith('/api/')) return api(req, res);
  if (path.startsWith('/auth/')) return answerAuth(req, res, url);
  if (!reading) return sendStatus(res, 404);
  if (path === PREVIEW_STYLE_PATH) {
    res.setHeader('Content-Type', 'text/css; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    return res.end(PREVIEW_STYLE);
  }
  if (path === CHOOSER_PATH) {
    const outcome = chooserOutcome(url, req.headers.cookie);
    if ('location' in outcome) return redirect(res, outcome.location, outcome.setCookie);
    return sendHtml(res, chooserHtml({ ...outcome, problems: studio.problems }), "'none'");
  }
  if (H5P_FRAME.test(path)) {
    const ltik = url.searchParams.get('ltik');
    const locale = canvasChoiceOf(ltik)?.locale ?? choiceOf(req.headers.cookie)?.locale ?? 'nn';
    return sendHtml(res, placeholderHtml(locale), "'self'");
  }
  const choice = choiceOf(req.headers.cookie);
  if (path.startsWith('/app/') && !isWebAppFile(path) && !launchChoiceOf(url)) {
    // WHY: the server answers a Canvas page without its token with «open it again from Canvas»; here, the chooser.
    return redirect(res, CHOOSER_PATH);
  }
  if (!isWebAppFile(path) && !path.startsWith('/app/') && !choice) {
    return redirect(res, chooserFor(`${path}${url.search}`));
  }
  return handToWebApp(pages, req, res, { url, choice });
}

/**
 * Starts the preview.
 * @param {{ port?: number, pages: { dev: boolean, handle: Function, upgrade?: Function }, contentRoot?: string,
 *   env?: Record<string, string | undefined>, nodeEnv?: string }} options - The port (0 for a free one), the web app
 *   (./webApp.mjs), the studio content folder, the environment that names a codespace (`process.env` by default), and
 *   the `NODE_ENV` the command was started with (by default the value now; Next.js sets `production` itself when it
 *   loads a build, which is no production start, D-192).
 * @returns {Promise<{ url: string, address: string, port: number, studioProblems: string[], close: () => Promise<void> }>}
 *   The running preview.
 * @throws Error when the command was started with `NODE_ENV=production`, or the port cannot be listened on.
 */
export async function startPreview({
  port = 3000,
  pages,
  contentRoot,
  env = process.env,
  nodeEnv = process.env.NODE_ENV,
}) {
  if (nodeEnv === 'production') {
    throw new Error('The web preview is a development tool and does not start with NODE_ENV=production.');
  }
  const studio = loadPreviewStudio(contentRoot);
  const context = { api: createApiAnswers(studio), pages, studio };
  const server = createServer((req, res) => {
    answer(context, req, res).catch(() => {
      // PRIVACY: nothing about the request is logged; the web app logs its own faults in development.
      if (!res.headersSent) res.statusCode = 500;
      res.end();
    });
  });
  // WHY: the codespace forwards the port the preview listens on, known only once it listens.
  const ownHosts = () => allowedDevOrigins(env, server.address()?.port);
  if (pages.upgrade) server.on('upgrade', webAppUpgrades(pages, ownHosts));
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, PREVIEW_HOST, resolve);
  });
  const bound = server.address();
  return {
    url: `http://${PREVIEW_HOST}:${bound.port}`,
    address: bound.address,
    port: bound.port,
    studioProblems: studio.problems,
    close: () =>
      new Promise((resolve) => {
        server.closeAllConnections();
        server.close(() => resolve());
      }),
  };
}
