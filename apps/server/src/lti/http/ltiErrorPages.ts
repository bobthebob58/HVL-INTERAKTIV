/**
 * ltiErrorPages — the error handler for every `/lti/*` route: a friendly page (or JSON for API calls) instead of
 * ltijs's JSON errors or a stack trace.
 *
 * Why: LTI-001 rejects launches with a wrong signature, audience, nonce or deployment and LTI-003 answers an
 *      invalid ltik with "please reopen from Canvas"; the person in the Canvas iframe must read a sentence in their
 *      language, while the log keeps only a fixed code (D-050, D-066). Failed launches are audited (D-064).
 * Spec: LTI-001, LTI-003, LTI-006, PROD-004, PROD-012, UD-013, NFR-006, DATA-009
 * Invariants:
 *   - Each failure class has one status and message; our other 4xx errors keep theirs; an unknown error is a 500.
 *   - Nothing from the error (message, claims, token) reaches the page. The log line names the route pattern, the
 *     status and a fixed code, never the request path; a client's 4xx error by its status only; only an unexpected
 *     error goes in as the error's summary (./ltiErrorLog.ts, NFR-006, DATA-009).
 *   - Pages carry the LTI headers (no-store, no-referrer, frame-ancestors = Canvas origins). The error pages of
 *     `/lti/play` and `/lti/edit`, which our own `/app/play` chrome frames, also allow `'self'`, like their pages;
 *     launch, login and Deep Linking errors stay Canvas-only (LTI-003, D-067).
 *   - Pages have the Hjelp (Help) header, opening a new tab, whenever the web app runs, except inside
 *     `/app/play`'s frame, whose header already has it (../../http/pages/helpLink.ts, UD-013, UD-007).
 *   - A page loads the script that takes an ltik out of its address, as a landing page does (D-141).
 *   - Pages and JSON are in the launch's language once a route has resolved the ltik (`setLtiPageLocale`) or a
 *     launch handler has tagged its error (`withLaunchLocale`), else in Nynorsk (PROD-012).
 * Collaborators: ./ltiPageHeaders.ts, ./ltiErrorLog.ts, ../../http/authErrors.ts, ../../http/pages/messagePage.ts,
 *   ../../http/pages/helpLink.ts, ../../auth/audit/AuthAuditRecorder.ts.
 * Tests: apps/server/test/lti/http/ltiErrorPages.test.ts, ltiErrorLog.test.ts and ltiLibraryMissingPage.test.ts there
 */
import type { NextFunction, Request, Response } from 'express';
import type { Logger } from 'pino';
import type { AuthAuditReason, AuthAuditRecorder } from '../../auth/audit/AuthAuditRecorder.js';
import { toErrorResponse } from '../../http/h5pErrorResponse.js';
import { HttpError } from '../../http/HttpError.js';
import { helpLinkFor } from '../../http/pages/helpLink.js';
import { messagePage } from '../../http/pages/messagePage.js';
import { DEFAULT_LOCALE, type Locale, type MessageKey } from '../../i18n/translate.js';
import { LTIK_LANDING_SCRIPT } from '../pages/ltiStaticScripts.js';
import { ltiErrorLogFields } from './ltiErrorLog.js';
import { ltiPageAncestors, ltiPageCsp, setLtiPageHeaders } from './ltiPageHeaders.js';

const LTI_LOCALE = 'hvliLtiLocale';
/** Errors thrown by a launch handler, with the language of their launch (no ltik exists yet at that point). */
const LAUNCH_LOCALE = new WeakMap<object, Locale>();

/**
 * Records the language of the launch an LTI route has resolved, so its error pages use it.
 * @param res - The response.
 * @param locale - The principal's locale (from the launch, ../ltiLocale.ts).
 */
export function setLtiPageLocale(res: Response, locale: Locale): void {
  res.locals[LTI_LOCALE] = locale;
}

/**
 * Tags an error thrown by a launch handler with the launch's language, so its page uses it.
 * @param error - What the handler threw (a non-object cannot be tagged and is returned as it is).
 * @param locale - The launch's locale (../ltiLocale.ts `localeFromLaunch`).
 * @returns The same error, for `throw withLaunchLocale(error, locale)`.
 */
export function withLaunchLocale(error: unknown, locale: Locale): unknown {
  if (typeof error === 'object' && error !== null) LAUNCH_LOCALE.set(error, locale);
  return error;
}

const launchLocaleOf = (error: unknown): Locale | undefined =>
  typeof error === 'object' && error !== null ? LAUNCH_LOCALE.get(error) : undefined;

/** How one class of failure is answered. */
export interface LtiFailure {
  /** The HTTP status. */
  readonly status: number;
  /** The page title. */
  readonly titleKey: MessageKey;
  /** The page text. */
  readonly bodyKey: MessageKey;
  /** The reason a failed launch is audited with, if it is audited. */
  readonly reason: AuthAuditReason | undefined;
}

const failure = (
  status: number,
  titleKey: MessageKey,
  bodyKey: MessageKey,
  reason?: AuthAuditReason,
): LtiFailure => ({ status, titleKey, bodyKey, reason });

const REOPEN = failure(401, 'page.reopen.title', 'page.reopen.body');
const LAUNCH_FAILED = (reason: AuthAuditReason) =>
  failure(400, 'page.error.title', 'error.launchFailed', reason);

/** ltijs error codes (the error message is the code), by what they mean for the user. */
const BY_LTIJS_CODE: Record<string, LtiFailure> = {
  PLATFORM_NOT_FOUND: failure(400, 'page.error.title', 'error.platformNotRegistered', 'platform-unknown'),
  UNREGISTERED_PLATFORM: failure(400, 'page.error.title', 'error.platformNotRegistered', 'platform-unknown'),
  PLATFORM_NOT_ACTIVATED: failure(
    403,
    'page.error.title',
    'error.platformNotRegistered',
    'platform-inactive',
  ),
  INVALID_LTIK: REOPEN,
  SESSION_NOT_FOUND: REOPEN,
  INVALID_STATE: LAUNCH_FAILED('state-invalid'),
  INVALID_NONCE_RECEIVED: LAUNCH_FAILED('nonce-invalid'),
  TOKEN_TOO_OLD: LAUNCH_FAILED('token-invalid'),
  INVALID_ALG: LAUNCH_FAILED('token-invalid'),
  AZP_DOES_NOT_MATCH_CLIENTID: LAUNCH_FAILED('token-invalid'),
  AUTHCONFIG_NOT_FOUND: LAUNCH_FAILED('token-invalid'),
  INVALID_MESSAGE_TYPE: LAUNCH_FAILED('launch-invalid'),
  MISSING_OR_INVALID_RESOURCE_LINK_ID: LAUNCH_FAILED('launch-invalid'),
};

/** Our own refusals, by their stable code. */
const BY_AUTH_CODE: Record<string, LtiFailure> = {
  'hvl:deployment-not-allowed': failure(
    403,
    'page.error.title',
    'error.deploymentNotAllowed',
    'deployment-not-allowed',
  ),
  'hvl:ltik-invalid': REOPEN,
  'hvl:launch-malformed': LAUNCH_FAILED('launch-invalid'),
  'hvl:activity-unavailable': failure(404, 'page.notAvailable.title', 'page.notAvailable.body'),
  'hvl:activity-libraries-missing': failure(409, 'page.librariesMissing.title', 'page.librariesMissing.body'),
  'hvl:deep-link-not-allowed': failure(403, 'page.error.title', 'error.deepLinkNotAllowed'),
  'hvl:deep-link-draft': failure(409, 'page.error.title', 'error.deepLinkDraft'),
  'hvl:deep-link-choice-invalid': failure(400, 'page.error.title', 'error.deepLinkChoiceInvalid'),
  'hvl:deep-link-choice-gone': failure(404, 'page.error.title', 'error.deepLinkChoiceGone'),
};

/** The 4xx status a body parser, serve-static or other middleware set on its error (not ours, not an ltijs code). */
const clientStatusOf = (error: unknown): number | undefined => {
  if (!(error instanceof Error) || error instanceof HttpError || error.message in BY_LTIJS_CODE) return;
  const { status } = error as { status?: unknown };
  return typeof status === 'number' && status >= 400 && status < 500 ? status : undefined;
};

/** jsonwebtoken's error names (signature, audience, expiry), which ltijs lets through. */
const JWT_ERRORS = new Set(['JsonWebTokenError', 'TokenExpiredError', 'NotBeforeError', 'ValidationError']);

/**
 * Classifies an error thrown on an LTI route.
 * @param error - Anything a route or ltijs threw.
 * @returns How to answer it, or undefined for an unexpected error.
 */
export function classifyLtiError(error: unknown): LtiFailure | undefined {
  if (error instanceof HttpError) {
    const own = BY_AUTH_CODE[error.errorCode];
    if (own || error.status >= 500) return own;
    return failure(error.status, 'page.error.title', error.messageKey);
  }
  if (!(error instanceof Error)) return undefined;
  const clientStatus = clientStatusOf(error);
  // WHY: a malformed JSON body on an LTI API call is the request's fault, like in the H5P routes.
  if (clientStatus !== undefined) return failure(clientStatus, 'page.error.title', 'error.badRequest');
  return (
    BY_LTIJS_CODE[error.message] ?? (JWT_ERRORS.has(error.name) ? LAUNCH_FAILED('token-invalid') : undefined)
  );
}

/**
 * Builds the error handler for `/lti/*`.
 * @param deps - Canvas origins, logger and the audit recorder.
 * @returns An Express error middleware.
 */
export function ltiErrorPages(deps: {
  canvasOrigins: readonly string[];
  logger: Logger;
  audit: Pick<AuthAuditRecorder, 'record'>;
}) {
  return async (error: unknown, req: Request, res: Response, next: NextFunction): Promise<void> => {
    if (res.headersSent) return next(error);
    const locale = (res.locals[LTI_LOCALE] as Locale | undefined) ?? launchLocaleOf(error) ?? DEFAULT_LOCALE;
    const known = classifyLtiError(error);
    const answer = known ?? failure(500, 'page.error.title', 'error.generic');
    const kind = !known ? 'unexpected' : clientStatusOf(error) !== undefined ? 'client' : 'known';
    // PRIVACY: the route pattern and a fixed code, never the path or a client error's text (NFR-006, DATA-009).
    const fields = ltiErrorLogFields(error, kind, req, res, answer.status);
    deps.logger[known ? 'warn' : 'error'](fields, 'LTI request refused');
    if (req.path === '/lti/launch' && answer.reason) {
      await deps.audit.record({ event: 'launch.lti.failed', reason: answer.reason, ip: req.ip });
    }
    // WHY: browsers check frame-ancestors against every ancestor; without 'self' the /app/play frame shows nothing.
    setLtiPageHeaders(res, ltiPageCsp(ltiPageAncestors(req.path, deps.canvasOrigins)));
    if (req.accepts(['html', 'json']) === 'json') {
      const ours = error instanceof HttpError || clientStatusOf(error) !== undefined;
      const body = known && ours ? toErrorResponse(error, locale).body : undefined;
      res.status(answer.status).json(body ?? { success: false, httpStatusCode: answer.status });
      return;
    }
    // WHY: before the launch is verified the person's language is unknown; Nynorsk is the default (PROD-012).
    const { titleKey, bodyKey } = answer;
    // SECURITY: an error page for `/lti/play?ltik=…` must not keep the token in the address bar or the history.
    const page = {
      locale,
      titleKey,
      bodyKey,
      help: helpLinkFor(res, 'canvas'),
      scripts: [LTIK_LANDING_SCRIPT],
    };
    res.status(answer.status).type('html').send(messagePage(page));
  };
}
