/**
 * deepLinkCreateOffer — whether the Deep Linking picker offers «Lag ny aktivitet» (Create a new activity), and
 * whether the launch's account is joined to a Feide account yet (D-201).
 *
 * Why: the box opens the portal's making route in a new tab, where the teacher signs in with Feide. What they make
 *      there belongs to their Feide account; the picker lists the Canvas account's activities. The two are one only
 *      on a platform that links Feide accounts, after a Deep Linking launch that joined them (AUTH-005, D-063). So
 *      the box is offered only where that can happen and the web app (with the making route) runs, and a teacher
 *      whose account is not joined yet is told that the first time needs one reopening of the picker.
 * Spec: LTI-005, AUTH-005, PROD-001
 * Invariants:
 *   - No offer unless the launch's issuer and client ID link Feide accounts (`platformLinksFeide`, the same check
 *     the linker makes) and the web app runs; then the database is not asked at all.
 *   - «Joined» means the account has a Feide identity; the count reads no personal data.
 * Collaborators: ./deepLinkRoutes.ts, ./deepLinkListRoute.ts, ../linkingPlatforms.ts, ../pages/deepLinkCreateBox.ts.
 * Tests: apps/server/test/lti/deepLinking/deepLinkCreateOffer.test.ts,
 *   apps/server/test/lti/deepLinking/deepLinkCreateOffer.int.test.ts
 */

/** What the picker offers: the box, and whether the first-time line is needed. */
export interface CreateOffer {
  /** The launch's account has a Feide identity, so what the teacher makes in the portal is listed. */
  readonly joined: boolean;
}

/** The one database read the offer needs. */
export interface FeideIdentityCount {
  /** The account links: one row per way a person signs in. */
  readonly identity: {
    /** How many Feide links the person's account has; more than none means the accounts are joined. */
    count(args: { where: { userId: string; provider: 'feide' } }): Promise<number>;
  };
}

/** What the offer is decided from. */
export interface CreateOfferDeps {
  readonly db: FeideIdentityCount;
  /** Whether a platform links Feide accounts (../linkingPlatforms.ts). */
  readonly linksFeide: (issuer: string, clientId: string) => boolean;
  /** The web app runs, so the portal's making route exists (../../http/pages/helpLink.ts tells). */
  readonly webAppRuns: boolean;
}

/** The parts of a resolved launch the offer reads. */
export interface CreateOfferLaunch {
  readonly principal: { readonly userId: string };
  readonly facts: { readonly issuer: string; readonly clientId: string };
}

/**
 * Decides whether the picker offers «Lag ny aktivitet».
 * @param deps - The database, the platform check and whether the web app runs.
 * @param launch - The Deep Linking launch the picker continues.
 * @returns The offer, or undefined where a new activity could not reach this picker.
 */
export async function createOfferFor(
  deps: CreateOfferDeps,
  launch: CreateOfferLaunch,
): Promise<CreateOffer | undefined> {
  // WHY: without linking, what the teacher makes in the portal never reaches this Canvas account's list (D-063).
  if (!deps.webAppRuns || !deps.linksFeide(launch.facts.issuer, launch.facts.clientId)) return undefined;
  const feide = await deps.db.identity.count({
    where: { userId: launch.principal.userId, provider: 'feide' },
  });
  return { joined: feide > 0 };
}
