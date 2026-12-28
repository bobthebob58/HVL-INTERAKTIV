/**
 * studioRouteLimits — the per-person limits of the studio's routes: how many activities an author may create
 * from patterns, how many co-authors they may add, how often the planner may be asked for, and how often the mappe
 * may be made.
 *
 * Why: each of these requests costs the server work the person chooses the amount of: a new activity is a save,
 *      the planner reads a course's activities, and a mappe reads and checks up to fifty. An author at work
 *      creates a handful of activities, opens the planner now and then, and gets a mappe preview each time the
 *      choice of activities rests; the limits are far above that (D-128). Adding a co-author is little work, but it
 *      puts the activity on another person's list, and one person can own many activities (D-231).
 * Spec: PROD-007, PED-031, MAPPE-001
 * Invariants:
 *   - Fixed ten-minute windows per person in Redis, so the limits hold across server nodes; a counter is a number
 *     under a key that names an account ID, never what was asked for (docs/privacy/DATA-INVENTORY.md).
 *   - New activities from a pattern count under the same key as new activities from the editor
 *     (../../http/h5pRouteLimits.ts `creationLimit`), so the two ways in share one limit.
 *   - Added co-authors count per owner, over all their activities; one that changes nothing counts too. Removing a
 *     co-author has no limit, because taking away access must always work.
 *   - The mappe's preview and its export count together.
 *   - Past a limit the routes answer 429 `hvl:rate-limited` with `Retry-After` (`refuseWhenLimited`).
 * Collaborators: ../collaboration/PersonRateLimit.ts, ../../http/h5pRouteLimits.ts, ../../server/studioServices.ts
 *   (builds them), ./patternRoutes.ts, ./learningDesignRoutes.ts, ./mappeRoutes.ts,
 *   ./collaborationRoutes.ts.
 * Tests: apps/server/test/learningDesign/http/studioRouteLimits.int.test.ts,
 *   apps/server/test/learningDesign/http/studioRouteLimitNumbers.test.ts,
 *   apps/server/test/learningDesign/http/coAuthorAddsNotCounted.int.test.ts
 */
import { creationLimit } from '../../http/h5pRouteLimits.js';
import type { Redis } from '../../infra/redisClient.js';
import { PersonRateLimit, type PersonLimit } from '../collaboration/PersonRateLimit.js';

const TEN_MINUTES = 600;
/** Planner requests of one author in ten minutes. */
export const PLANNER_REQUESTS_PER_TEN_MINUTES = 120;
/** Mappe previews and exports of one author together in ten minutes. */
export const MAPPE_REQUESTS_PER_TEN_MINUTES = 120;

/** Co-authors one owner may add in ten minutes, over all their activities: a team of five who share thirty. */
export const COAUTHOR_ADDS_PER_TEN_MINUTES = 120;
/** The Redis key prefix of the counters of added co-authors; the owner's account ID follows it. */
export const COAUTHOR_ADDS_KEY_PREFIX = 'hvli:coauthor-adds:';

/** The limits of the studio's routes. */
export interface StudioRouteLimits {
  /** New activities of one author; shared with the editor's save of a new activity. */
  readonly creations: PersonLimit;
  /** Co-authors one owner adds, over all their activities. */
  readonly coAuthorAdds: PersonLimit;
  /** Planner requests of one author. */
  readonly planner: PersonLimit;
  /** Mappe previews and exports of one author, together. */
  readonly mappe: PersonLimit;
}

/**
 * Builds the limits on the server's Redis.
 * @param redis - The server's Redis client (not owned: the server closes it).
 * @returns The four limits with their numbers (D-128, D-231).
 * @spec PROD-007
 */
export function createStudioRouteLimits(redis: Redis): StudioRouteLimits {
  const window = (keyPrefix: string, limit: number): PersonLimit =>
    new PersonRateLimit(redis, { keyPrefix, limit, windowSeconds: TEN_MINUTES });
  return {
    creations: creationLimit(redis),
    coAuthorAdds: window(COAUTHOR_ADDS_KEY_PREFIX, COAUTHOR_ADDS_PER_TEN_MINUTES),
    planner: window('hvli:planner-requests:', PLANNER_REQUESTS_PER_TEN_MINUTES),
    mappe: window('hvli:mappe-requests:', MAPPE_REQUESTS_PER_TEN_MINUTES),
  };
}
