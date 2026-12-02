/**
 * pageHandoff — hands a page request to the web app the way the server's web routes do (D-184): without the cookie,
 * the token or any client-sent `x-hvli-*` header, with a fresh nonce policy and the chosen language, and, for the
 * Canvas page, with the launch its token names.
 *
 * Why: NFR-008 previews the real web app, so it must receive exactly what the server gives it (D-068, D-070). The
 *      preview reuses the server's own pieces for this (apps/server/src/web) instead of copies of them.
 * Spec: NFR-008
 * Invariants:
 *   - Every request to Next.js goes through the server's `prepareWebRequest`: credentials, forged decisions and the
 *     `ltik` query are removed first; the policy and the locale are set after.
 *   - A portal page cannot be framed (`frame-ancestors 'none'`, `X-Frame-Options: DENY`); the Canvas page only by this
 *     address, `no-store`, with no `X-Frame-Options`, as for a launch.
 *   - The launch carries the sample activity's facts only (./personas.mjs), never a token.
 *   - A development server's live reload reaches Next.js only under `/_next/`, stripped the same way; only one from
 *     the codespace's own forwarded address is told to Next.js as `localhost` (./devOrigins.mjs).
 * Collaborators: ./previewServer.mjs, apps/server/src/web/webRequestContract.ts, apps/server/src/web/webPageCsp.ts,
 *   apps/server/src/web/appLaunch.ts.
 * Tests: tools/web-preview/test/previewPages.test.mjs
 */
import { LAUNCH_HEADER, launchHeaderValue } from '../../apps/server/src/web/appLaunch.ts';
import { createNonce, webPageCsp } from '../../apps/server/src/web/webPageCsp.ts';
import { prepareWebRequest, stripForWebApp } from '../../apps/server/src/web/webRequestContract.ts';
import { LOCALES, canvasChoiceOf, launchOf } from './personas.mjs';

/**
 * The Canvas choice an `/app/*` address's `ltik` names, in any spelling of the name.
 * @param {URL} url - The address.
 * @returns {{ persona: string, locale: string } | undefined} The Canvas choice, or none.
 */
export function launchChoiceOf(url) {
  if (!url.pathname.startsWith('/app/')) return undefined;
  const key = [...url.searchParams.keys()].find((name) => name.toLowerCase() === 'ltik');
  return key === undefined ? undefined : canvasChoiceOf(url.searchParams.get(key));
}

/**
 * Hands a GET or HEAD page request to the web app.
 * @param {{ dev: boolean, handle: Function }} pages - The web app.
 * @param {import('node:http').IncomingMessage} req - The request.
 * @param {import('node:http').ServerResponse} res - The response.
 * @param {{ url: URL, choice?: { locale: string } }} context - The address and the portal choice, if any.
 * @returns {Promise<void>} When the web app has answered.
 */
export async function handToWebApp(pages, req, res, { url, choice }) {
  const launchChoice = launchChoiceOf(url);
  const launch = launchChoice ? launchOf(launchChoice) : undefined;
  const csp = webPageCsp({
    nonce: createNonce(),
    dev: pages.dev,
    frameAncestors: launch ? ["'self'"] : [],
    formActionOrigins: [],
  });
  const lang = url.searchParams.get('lang');
  const locale = launch?.locale ?? (LOCALES.includes(lang) ? lang : undefined) ?? choice?.locale ?? 'nn';
  res.setHeader('Content-Security-Policy', csp);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (launch) {
    res.setHeader('Cache-Control', 'no-store');
  } else {
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  }
  prepareWebRequest(req, { csp, locale });
  if (launch) {
    // SECURITY: set after `prepareWebRequest`, which removed any client-sent copy (D-068).
    const value = launchHeaderValue(launch);
    req.headers[LAUNCH_HEADER] = value;
    req.rawHeaders.push(LAUNCH_HEADER, value);
  }
  await pages.handle(req, res);
}

/**
 * Builds the HTTP server's `upgrade` listener for the development server's live reload.
 * @param {{ upgrade: Function }} pages - The web app.
 * @param {() => readonly string[]} ownHosts - The forwarded host names that are this preview's own address
 *   (./devOrigins.mjs); asked per request, since the port is known only once the server listens.
 * @returns {(req: import('node:http').IncomingMessage, socket: import('node:stream').Duplex, head: Buffer) => void}
 *   Hands `/_next/` upgrades to Next.js without credentials and closes any other.
 */
export const webAppUpgrades = (pages, ownHosts) => (req, socket, head) => {
  if (!req.url?.startsWith('/_next/')) {
    socket.destroy();
    return;
  }
  stripForWebApp(req);
  asOwnOrigin(req, ownHosts());
  Promise.resolve(pages.upgrade(req, socket, head)).catch(() => socket.destroy());
};

/**
 * Tells Next.js that a live-reload request from the codespace's own forwarded address comes from `localhost`.
 * WHY: Next.js 16 refuses its live reload from any address but `localhost` and its config's `allowedDevOrigins`, and a
 * custom server cannot hand it that setting: `next()` reads apps/web/next.config.mjs from disk, which the preview does
 * not change (D-184). SECURITY: only the exact host names given are rewritten; any other origin reaches Next.js's own
 * check unchanged and is refused there.
 * @param {import('node:http').IncomingMessage} req - A `/_next/` upgrade request, after `stripForWebApp`.
 * @param {readonly string[]} hosts - The preview's own forwarded host names.
 */
function asOwnOrigin(req, hosts) {
  const origin = req.headers.origin;
  let host;
  try {
    host = typeof origin === 'string' ? new URL(origin).hostname.toLowerCase() : undefined;
  } catch {
    return;
  }
  if (!host || !hosts.includes(host)) return;
  req.headers.origin = 'http://localhost';
  for (let i = 0; i + 1 < req.rawHeaders.length; i += 2) {
    if (req.rawHeaders[i]?.toLowerCase() === 'origin') req.rawHeaders[i + 1] = 'http://localhost';
  }
}
