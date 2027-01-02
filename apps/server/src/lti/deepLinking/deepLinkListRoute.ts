/**
 * deepLinkListRoute — `GET /lti/deeplink/list`: the picker's list region, rendered again, for the update script
 * after the teacher made an activity in another tab (D-201).
 *
 * Why: the «Lag ny aktivitet» (Create a new activity) box sends the teacher to the portal in a new tab; when
 *      they come back, the picker must show what they made without reloading the page (a reload would need
 *      the ltik in the address again, LTI-003). The region comes from the same function as the page, so
 *      nothing about drafts, no-score notes or choices is written twice.
 * Spec: LTI-005, LTI-003, LTI-004, LTI-012
 * Invariants:
 *   - The ltik comes only as a Bearer token; a query ltik is 401 `hvl:ltik-invalid` before anything is resolved.
 *   - The launch must be an author's Deep Linking launch with an http(s) return URL, as for the page
 *     (./deepLinkRequest.ts); anything else is 403.
 *   - The list is read as the page reads it (own and co-authored, archived left out, no-score reasons on a graded
 *     placement) and answered as `{ "html": "<div id=\"deep-link-list\">…</div>" }`.
 *   - An empty list asks whether the accounts are joined, as the page does, so both give the same text (D-244).
 *   - The answer is `no-store` with `Referrer-Policy: no-referrer`, like every LTI page and API answer.
 * Collaborators: ./deepLinkRequest.ts, ./deepLinkActivities.ts, ./deepLinkCreateOffer.ts,
 *   ../pages/deepLinkPickerList.ts, ../http/ltiPageHeaders.ts, ./deepLinkRoutes.ts (mounts it), ../pages/client/deepLinkRefresh.js (asks for it).
 * Tests: apps/server/test/lti/deepLinking/deepLinkList.int.test.ts,
 *   apps/server/test/lti/deepLinking/deepLinkCreateOffer.int.test.ts
 */
import { Router } from 'express';
import { authError } from '../../http/authErrors.js';
import { helpLinkFor } from '../../http/pages/helpLink.js';
import { setLtiPageLocale } from '../http/ltiErrorPages.js';
import { ltiPageCsp, setLtiPageHeaders } from '../http/ltiPageHeaders.js';
import type { ResolvedLtik } from '../ltikPrincipal.js';
import { pickerListRegion } from '../pages/deepLinkPickerList.js';
import { DEEP_LINK_LIST_PATH } from '../pages/deepLinkPickerPage.js';
import type { Database } from '../../infra/prismaClient.js';
import { listPickerActivities } from './deepLinkActivities.js';
import { createOfferFor } from './deepLinkCreateOffer.js';
import { bearerOf, deepLinkRequestOf } from './deepLinkRequest.js';

/** What the list route needs. */
export interface DeepLinkListRouteDeps {
  readonly db: Database;
  /** Resolves the request's ltik into its launch (../ltikPrincipal.ts). */
  readonly resolveLtik: (ltik: string) => Promise<ResolvedLtik>;
  readonly canvasOrigins: readonly string[];
  /** Whether a platform links Feide accounts (../linkingPlatforms.ts), for the text of an empty list. */
  readonly linksFeide: (issuer: string, clientId: string) => boolean;
}

/**
 * Builds the list route.
 * @param deps - Database, ltik resolver, Canvas origins and the Feide linking check.
 * @returns A router to mount at `/`.
 */
export function deepLinkListRoute(deps: DeepLinkListRouteDeps): Router {
  const router = Router();
  router.get(DEEP_LINK_LIST_PATH, async (req, res) => {
    // SECURITY: an API takes the ltik only as a header (LTI-003 step 3); a query copy would end up in logs.
    if (req.query.ltik !== undefined) throw authError('hvl:ltik-invalid');
    const ltik = bearerOf(req);
    if (ltik === undefined) throw authError('hvl:ltik-invalid');
    const resolved = await deps.resolveLtik(ltik);
    const { locale, userId } = resolved.principal;
    setLtiPageLocale(res, locale);
    const request = deepLinkRequestOf(resolved);
    const graded = request.placement === 'assignment_selection';
    const activities = await listPickerActivities(deps.db, userId, { graded });
    const multiple = request.settings.accept_multiple === true;
    // WHY: only the text of an empty list depends on it, so a list with activities costs no extra database read.
    const offer =
      activities.length === 0
        ? await createOfferFor({ ...deps, webAppRuns: !!helpLinkFor(res, 'canvas') }, resolved)
        : undefined;
    setLtiPageHeaders(res, ltiPageCsp(deps.canvasOrigins));
    res.json({ html: pickerListRegion({ locale, activities, multiple, joined: offer?.joined }).value });
  });
  return router;
}
