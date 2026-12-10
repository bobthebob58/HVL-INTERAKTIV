/**
 * deepLinkRoutes — the Deep Linking picker (`GET /lti/deeplink`), its list route (`GET /lti/deeplink/list`, D-201)
 * and the API that signs the answer for Canvas (`POST /lti/deeplink/response`).
 *
 * Why: LTI-005 and PROD-005: after a Deep Linking launch the teacher picks own or co-authored activities, and the
 *      tool returns a signed `LtiDeepLinkingResponse` to `deep_link_return_url`. ltijs signs it with the platform's
 *      key (`createDeepLinkingMessage`); this module decides what may be signed (D-061). Where Feide linking makes it
 *      work, the picker also offers «Lag ny aktivitet» (Create a new activity) in a new tab of the portal
 *      (D-201).
 * Spec: LTI-005, PROD-005, LTI-003, LTI-004, PROD-012, LTI-013, PROD-001
 * Invariants:
 *   - SPEC-DEVIATION: D-101 — the picker offers no content bank (./deepLinkActivities.ts); «Lag ny aktivitet» is a
 *     new tab of the portal's making route, not a view in the picker (D-201).
 *   - Every route needs the ltik of a Deep Linking launch by an author (./deepLinkRequest.ts); any other ltik is 403
 *     `hvl:deep-link-not-allowed`. The page takes it from the query (D-058), the APIs only as a Bearer token.
 *   - Only own or co-authored published activities are signed. An ID the author may not place now is 404
 *     `hvl:deep-link-choice-gone`, the same answer whether the activity exists or not (D-210); no ID or a malformed
 *     one is 404 `hvl:activity-unavailable`; a draft is 409 `hvl:deep-link-draft` (./deepLinkActivities.ts).
 *   - The return URL must be absolute http(s); the page's CSP lets forms go only to it and to us.
 *   - Responses are `no-store` with `Referrer-Policy: no-referrer`, framed only by `CANVAS_ORIGINS`.
 *   - Graded items say their points are formative as `AGS_LABEL_MODE` chooses (D-105, `suffix` unless the app
 *     passes another mode); in `preserve` mode the description is in the launch's language.
 *   - On a graded placement the picker says which activities can never send Canvas a score (D-115).
 *   - The «Lag ny aktivitet» box shows only where the platform links Feide accounts and the web app runs
 *     (./deepLinkCreateOffer.ts).
 * Collaborators: ./deepLinkActivities.ts, ./deepLinkItems.ts, ./deepLinkRequest.ts, ./deepLinkListRoute.ts,
 *   ./deepLinkCreateOffer.ts, ./formativeLabel.ts, ../pages/deepLinkPickerPage.ts, ../ltikPrincipal.ts,
 *   ../http/ltiPageHeaders.ts, ../ltiRoutes.ts.
 * Tests: apps/server/test/lti/deepLinking/deepLinking.int.test.ts, apps/server/test/lti/deepLinking/labelMode.int.test.ts,
 *   apps/server/test/lti/deepLinking/noScoreNotice.int.test.ts, apps/server/test/lti/deepLinking/deepLinkList.int.test.ts,
 *   apps/server/test/lti/deepLinking/deepLinkCreateOffer.int.test.ts
 */
import { NOTICE_VERSIONS } from '@hvl-interaktiv/api-contract';
import express, { Router } from 'express';
import { authError } from '../../http/authErrors.js';
import { HttpError } from '../../http/HttpError.js';
import type { Database } from '../../infra/prismaClient.js';
import { setLtiPageLocale } from '../http/ltiErrorPages.js';
import { ltiPageCsp, setLtiPageHeaders } from '../http/ltiPageHeaders.js';
import { landingLtik } from '../landingLtik.js';
import { LTI_DEEP_LINK_PATH } from '../launch/onDeepLinking.js';
import type { ResolvedLtik } from '../ltikPrincipal.js';
import { DEEP_LINK_RESPONSE_PATH, deepLinkPickerPage } from '../pages/deepLinkPickerPage.js';
import { helpLinkFor } from '../../http/pages/helpLink.js';
import { t, type Locale } from '../../i18n/translate.js';
import { chosenActivities, listPickerActivities, PICKER_LIMIT } from './deepLinkActivities.js';
import { createOfferFor } from './deepLinkCreateOffer.js';
import { buildDeepLinkItems, DeepLinkItemsError } from './deepLinkItems.js';
import { deepLinkListRoute } from './deepLinkListRoute.js';
import { bearerOf, deepLinkRequestOf, isObject } from './deepLinkRequest.js';
import { DEFAULT_AGS_LABEL_MODE, type AgsLabelMode, type LineItemLabelling } from './formativeLabel.js';

/** What the Deep Linking routes need. */
export interface DeepLinkRouteDeps {
  readonly db: Database;
  /** Resolves the request's ltik into its launch (../ltikPrincipal.ts). */
  readonly resolveLtik: (ltik: string) => Promise<ResolvedLtik>;
  readonly canvasOrigins: readonly string[];
  /** `PUBLIC_BASE_URL`, for the launch URL of each item. */
  readonly publicBaseUrl: string;
  /** `AGS_LABEL_MODE` (D-105); `suffix` when left out. */
  readonly labelMode?: AgsLabelMode;
  /** Whether a platform links Feide accounts (../linkingPlatforms.ts), for the «Lag ny aktivitet» box (D-201). */
  readonly linksFeide: (issuer: string, clientId: string) => boolean;
}

/** The formative-use notice's current version, unless this teacher dismissed it (PROD-011, D-075). */
async function formativeNoticeVersion(db: Database, userId: string): Promise<number | undefined> {
  const current = NOTICE_VERSIONS['formative-use'];
  const dismissal = await db.noticeDismissal.findUnique({
    where: { userId_noticeId: { userId, noticeId: 'formative-use' } },
    select: { noticeVersion: true },
  });
  return dismissal && dismissal.noticeVersion >= current ? undefined : current;
}

/** How graded items are labelled formative in this mode and language (D-105). */
const labellingFor = (mode: AgsLabelMode, locale: Locale): LineItemLabelling =>
  mode === 'preserve'
    ? { mode, description: t('deepLinkGrading.formativeDescription', {}, locale) }
    : { mode };

function contentIdsOf(body: unknown): string[] {
  const ids = isObject(body) ? body.contentIds : undefined;
  if (!Array.isArray(ids) || ids.length > PICKER_LIMIT || !ids.every((id) => typeof id === 'string')) {
    throw new HttpError(400, 'error.badRequest');
  }
  return ids as string[];
}

/**
 * Builds the picker page and the response API.
 * @param deps - Database, ltik resolver, Canvas origins, `PUBLIC_BASE_URL` and the Feide linking check.
 * @returns A router to mount at `/`.
 */
export function deepLinkRoutes(deps: DeepLinkRouteDeps): Router {
  const router = Router();
  router.get(LTI_DEEP_LINK_PATH, async (req, res) => {
    // SECURITY: an address with the ltik counts only from our own pages, or just after the launch (D-130).
    const resolved = await landingLtik(req, deps.resolveLtik);
    setLtiPageLocale(res, resolved.principal.locale);
    const request = deepLinkRequestOf(resolved);
    const graded = request.placement === 'assignment_selection';
    const activities = await listPickerActivities(deps.db, resolved.principal.userId, { graded });
    const noticeVersion = await formativeNoticeVersion(deps.db, resolved.principal.userId);
    const help = helpLinkFor(res, 'canvas');
    const create = await createOfferFor(
      { db: deps.db, linksFeide: deps.linksFeide, webAppRuns: !!help },
      resolved,
    );
    // SECURITY: the page's forms may go only to us and to the platform's return URL (D-061).
    const formAction = `form-action 'self' ${new URL(request.returnUrl).origin}`;
    setLtiPageHeaders(res, ltiPageCsp(deps.canvasOrigins, [formAction]));
    res.type('html').send(
      deepLinkPickerPage({
        locale: resolved.principal.locale,
        activities,
        multiple: request.settings.accept_multiple === true,
        graded,
        help,
        create,
        ...(noticeVersion === undefined ? {} : { noticeVersion }),
      }),
    );
  });
  router.use(deepLinkListRoute(deps));
  router.post(DEEP_LINK_RESPONSE_PATH, express.json({ limit: '16kb' }), async (req, res) => {
    // SECURITY: the API takes the ltik only as a header (LTI-003 step 3); a query copy would end up in logs.
    if (req.query.ltik !== undefined) throw authError('hvl:ltik-invalid');
    const ltik = bearerOf(req);
    if (ltik === undefined) throw authError('hvl:ltik-invalid');
    const resolved = await deps.resolveLtik(ltik);
    setLtiPageLocale(res, resolved.principal.locale);
    const request = deepLinkRequestOf(resolved);
    const activities = await chosenActivities(deps.db, resolved.principal.userId, contentIdsOf(req.body));
    let items;
    try {
      items = buildDeepLinkItems({
        activities,
        placement: request.placement,
        publicBaseUrl: deps.publicBaseUrl,
        settings: request.settings,
        labelling: labellingFor(deps.labelMode ?? DEFAULT_AGS_LABEL_MODE, resolved.principal.locale),
      });
    } catch (error) {
      if (error instanceof DeepLinkItemsError) throw authError('hvl:deep-link-choice-invalid');
      throw error;
    }
    const jwt = await resolved.context.deepLinking.createDeepLinkingMessage([...items]);
    setLtiPageHeaders(res, ltiPageCsp(deps.canvasOrigins));
    res.json({ returnUrl: request.returnUrl, jwt });
  });
  return router;
}
