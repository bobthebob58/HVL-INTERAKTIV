/**
 * deepLinkRequest — the checks every Deep Linking route makes on its ltik: a Deep Linking launch by an author, with
 * an http(s) return URL; and the one way the API routes take the ltik, as a Bearer token.
 *
 * Why: the picker page, the list route (D-201) and the response API must refuse the same launches the same way
 *      (LTI-004); one function for all three keeps a new route from forgetting a check.
 * Spec: LTI-005, LTI-004, LTI-003
 * Invariants:
 *   - A resource-link ltik or a learner's ltik is 403 `hvl:deep-link-not-allowed`, as is a launch whose
 *     `deep_link_return_url` is not absolute http(s) (D-061).
 *   - `bearerOf` reads only `Authorization: Bearer <token>`; callers refuse a query ltik before they call it.
 * Collaborators: ./deepLinkRoutes.ts, ./deepLinkListRoute.ts, ./deepLinkItems.ts, ../ltikPrincipal.ts.
 * Tests: apps/server/test/lti/deepLinking/deepLinking.int.test.ts, apps/server/test/lti/deepLinking/deepLinkList.int.test.ts
 */
import type { Request } from 'express';
import { canAuthor } from '../../auth/Principal.js';
import { authError } from '../../http/authErrors.js';
import type { ResolvedLtik } from '../ltikPrincipal.js';
import {
  isAllowedReturnUrl,
  placementOf,
  type DeepLinkPlacement,
  type DeepLinkSettings,
} from './deepLinkItems.js';

const DEEP_LINKING_SETTINGS_CLAIM = 'https://purl.imsglobal.org/spec/lti-dl/claim/deep_linking_settings';
const DEEP_LINKING_REQUEST = 'LtiDeepLinkingRequest';

/** The Deep Linking request a resolved ltik continues. */
export interface DeepLinkRequest {
  readonly returnUrl: string;
  readonly settings: DeepLinkSettings;
  readonly placement: DeepLinkPlacement;
}

/**
 * Tells whether a value is a plain object.
 * @param value - Any value.
 * @returns True for an object that is neither null nor an array.
 */
export const isObject = (value: unknown): value is Readonly<Record<string, unknown>> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * Reads the Deep Linking request of a resolved ltik, or refuses it.
 * @param resolved - The resolved ltik.
 * @returns The return URL, the settings and the placement.
 * @throws HttpError 403 `hvl:deep-link-not-allowed` for any launch but an author's Deep Linking launch.
 */
export function deepLinkRequestOf(resolved: ResolvedLtik): DeepLinkRequest {
  const { principal, context, facts } = resolved;
  // SECURITY: a resource-link ltik or a learner's ltik can neither open the picker nor get anything signed (LTI-004).
  if (facts.messageType !== DEEP_LINKING_REQUEST || !canAuthor(principal)) {
    throw authError('hvl:deep-link-not-allowed');
  }
  const settings = context.rawIdToken[DEEP_LINKING_SETTINGS_CLAIM];
  if (!isObject(settings) || !isAllowedReturnUrl(settings.deep_link_return_url)) {
    throw authError('hvl:deep-link-not-allowed');
  }
  return {
    returnUrl: settings.deep_link_return_url as string,
    settings,
    placement: placementOf(context.rawIdToken),
  };
}

/**
 * Reads the ltik from the `Authorization` header.
 * @param req - The request.
 * @returns The token, or undefined when there is no Bearer token.
 */
export const bearerOf = (req: Request): string | undefined =>
  /^Bearer ([\w.~+/=-]+)$/i.exec(req.headers.authorization ?? '')?.[1];
