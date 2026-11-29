/**
 * webRoutes — hands every GET or HEAD request no Express route answered to the Next.js app.
 *
 * Why: Express owns sessions, tokens, APIs and the H5P pages; the web app is mounted last (D-068). Each page gets a
 *      fresh nonce policy (D-070) and Express's locale decision, and never sees the request's credentials. The LTI
 *      chrome page (`/app/play`) also gets the launch facts that ../lti/play/appLaunchRoutes.ts resolved.
 * Spec: DATA-011, LTI-003, LTI-006, PROD-012, UD-010, DATA-006, PROD-015
 * Invariants:
 *   - Only GET and HEAD reach Next.js; other methods fall through to the HTML 404 (no server actions, D-068).
 *   - The response's `Content-Security-Policy` and the request's copy carry the same nonce.
 *   - Portal pages are framed by nothing: `frame-ancestors 'none'` and `X-Frame-Options: DENY` (D-125). The web app
 *     frames the H5P player and editor, never the other way round, so no page of ours, the player included, can
 *     show a portal page inside itself. A page with a launch is framed by our origin and `CANVAS_ORIGINS`, never
 *     sends `X-Frame-Options`, and is `no-store` (LTI-003).
 *   - The locale is the launch's, else an allowlisted `lang` query (`nn`, `nb`, `en`; the web app's help and privacy
 *     links carry the page's locale, because they open in a new tab without the launch), else the portal session's,
 *     else Nynorsk. Any other `lang` value is ignored.
 *   - Every page gets the checked `SUPPORT_EMAIL` in `x-hvli-support` when it is set, and never otherwise (D-156).
 *   - WebSocket upgrades (the development server's hot reload) reach Next.js only under `/_next/`, stripped of
 *     credentials and the ltik like every request (D-068); any other upgrade is closed.
 * Collaborators: ./nextWebApp.ts, ./webPageCsp.ts, ./webRequestContract.ts, ./appLaunch.ts, ../server/createApp.ts,
 *   ../server/main.ts (mounts `webUpgrades`).
 * Tests: apps/server/test/web/webRoutes.int.test.ts, apps/server/test/web/webApp.browser.int.test.ts,
 *   apps/server/test/web/portalPageFraming.browser.int.test.ts, apps/server/test/web/webSupportAddress.int.test.ts
 */
import type { IncomingMessage } from 'node:http';
import type { Duplex } from 'node:stream';
import type { RequestHandler } from 'express';
import { portalSessionOf } from '../auth/session/portalSessionMiddleware.js';
import { isLocale, type Locale } from '../i18n/translate.js';
import { appLaunchOf, LAUNCH_HEADER, launchHeaderValue } from './appLaunch.js';
import type { WebApp } from './nextWebApp.js';
import { createNonce, webPageCsp } from './webPageCsp.js';
import { prepareWebRequest, stripForWebApp } from './webRequestContract.js';
import { OPENER_POLICY } from '../http/securityHeaders.js';

/** The query parameter that names the page language of a link (`/personvern?lang=en`; same name in apps/web). */
export const LANG_QUERY = 'lang';

/**
 * The page language a link asks for.
 * @param query - The request's parsed query.
 * @returns `nn`, `nb` or `en`, or undefined when the query names none of them.
 */
const linkLocale = (query: Record<string, unknown>): Locale | undefined => {
  const value = query[LANG_QUERY];
  return typeof value === 'string' && isLocale(value) ? value : undefined;
};

/** Options of the hand-over. */
export interface WebRouteOptions {
  /** `CANVAS_ORIGINS`, which may frame pages that serve a launch. */
  readonly canvasOrigins?: readonly string[];
  /** Origins the logout form's redirect may reach (Feide's issuer origin). */
  readonly formActionOrigins?: readonly string[];
  /** `SUPPORT_EMAIL`, checked at start-up: the address of the problem report (PROD-015). */
  readonly supportAddress?: string;
}

/** The request header that carries the support address to the web app (same name in apps/web, D-156). */
export const SUPPORT_HEADER = 'x-hvli-support';

/**
 * Builds the handler.
 * @param web - The loaded web app.
 * @param options - The Canvas origins for launch pages, the Feide origin for the logout form and the support address.
 * @returns Express middleware for the end of the chain.
 */
export function webRoutes(
  web: Pick<WebApp, 'dev' | 'handle'>,
  options: WebRouteOptions = {},
): RequestHandler {
  return (req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next();
    const launch = appLaunchOf(res);
    // SECURITY: the H5P player is a page of our own origin that shows authors' content; a portal page it could
    // frame would put the page's controls under an activity (D-125).
    const frameAncestors = launch ? ["'self'", ...(options.canvasOrigins ?? [])] : [];
    const csp = webPageCsp({
      nonce: createNonce(),
      dev: web.dev,
      frameAncestors,
      formActionOrigins: options.formActionOrigins ?? [],
    });
    // WHY: DATA-006: the privacy notice opened from a Canvas launch in a new tab has no launch, and portal sessions
    // are always Nynorsk; the link's `lang` keeps the notice in the language of the page it came from.
    const locale = launch?.locale ?? linkLocale(req.query) ?? portalSessionOf(res)?.session.locale ?? 'nn';
    res.setHeader('Content-Security-Policy', csp);
    if (launch) {
      // SECURITY: X-Frame-Options cannot list Canvas origins and would block the iframe (LTI-003).
      res.removeHeader('X-Frame-Options');
      res.setHeader('Cache-Control', 'no-store');
    } else {
      res.setHeader('X-Frame-Options', 'DENY');
      // SECURITY: a portal page gives no window of another site a handle on it; a Canvas page must (D-131).
      res.setHeader(OPENER_POLICY, 'same-origin');
    }
    prepareWebRequest(req, { csp, locale });
    if (launch) req.headers[LAUNCH_HEADER] = launchHeaderValue(launch);
    // SECURITY: a client's own `x-hvli-*` headers are gone (./webRequestContract.ts), so only Express sets this.
    if (options.supportAddress) {
      req.headers[SUPPORT_HEADER] = options.supportAddress;
      req.rawHeaders.push(SUPPORT_HEADER, options.supportAddress);
    }
    web.handle(req, res).catch(next);
  };
}

/** Where the development server's hot-reload socket lives. */
const NEXT_INTERNAL_PATH = '/_next/';

/**
 * Builds the HTTP server's `upgrade` listener for the development server's hot reload.
 * @param web - The loaded web app.
 * @returns A listener that hands `/_next/` upgrades to Next.js without credentials and closes any other.
 */
export function webUpgrades(
  web: Pick<WebApp, 'upgrade'>,
): (req: IncomingMessage, socket: Duplex, head: Buffer) => void {
  return (req, socket, head) => {
    if (!req.url?.startsWith(NEXT_INTERNAL_PATH)) {
      socket.destroy();
      return;
    }
    // SECURITY: the browser sends the session cookie with the hot-reload socket too; Next.js never sees it (D-068).
    stripForWebApp(req);
    web.upgrade(req, socket, head).catch(() => socket.destroy());
  };
}
