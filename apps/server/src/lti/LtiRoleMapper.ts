/**
 * LtiRoleMapper — turns the roles claim of an LTI 1.3 launch into the role the person holds in that context.
 *
 * Why: LTI-004 lets teachers, teaching assistants and course designers author from Canvas, and nobody else. The
 *      roles claim is asserted by the platform, so the mapping must be an allowlist that can only ever yield
 *      `learner` or `author`: H5P library administration needs a Feide login and the admin list (AUTH-002).
 * Spec: LTI-004
 * Invariants:
 *   - The result is exactly `['learner']` or `['author']`; an LTI launch never yields `admin` (LTI-004, D-059).
 *   - `author` only for an exact role in LTI_AUTHOR_ROLES: context `Instructor`, the `Instructor#TeachingAssistant`
 *     sub-role, context `ContentDeveloper` (full URIs, or the short context-role names LTI 1.3 allows), and
 *     `institution/person#Administrator` (D-059).
 *   - `learner` for `Learner`, `Mentor`, any other or unknown role, and a malformed claim.
 *   - The LTI `TestUser` role (Canvas's Student View) yields `learner` whatever else the claim holds (D-059), and
 *     `isLtiTestUser` says so, so the launch can flag its statements and keep them out of insight: each
 *     reset of Student View makes a new test student, so test students could fill a group up to k, the
 *     smallest group insight shows (5 by default), beside one real learner and expose that learner's values
 *     (D-102).
 *   - `isLtiLearner` is true only for the context role `Learner` (its full URI or the short name): the launches
 *     whose plays are recorded as learning data (../xapi/learningDataScope.ts, D-138). A `Mentor` (Canvas's
 *     observer), an unknown role and a missing claim are learners to the permission system but not this.
 * Collaborators: ./launch/onResourceLink.ts, ./launch/onDeepLinking.ts, ./ltikPrincipal.ts, ./launchFacts.ts,
 *   ../auth/Principal.ts.
 * Tests: apps/server/test/lti/LtiRoleMapper.test.ts
 */
const LIS = 'http://purl.imsglobal.org/vocab/lis/v2/';

/** The result of mapping: one role, as a frozen list (the shape `Principal.roles` takes). */
export type LtiRoles = readonly ['learner'] | readonly ['author'];

/** The LTI system role Canvas sends for its Student View test student. */
export const LTI_TEST_USER_ROLE = 'http://purl.imsglobal.org/vocab/lti/system/person#TestUser';

/** Exact role values that make a launch an author in its context (spec 02 `LTI-004`, D-059). */
export const LTI_AUTHOR_ROLES: ReadonlySet<string> = new Set([
  `${LIS}membership#Instructor`,
  `${LIS}membership/Instructor#TeachingAssistant`,
  `${LIS}membership#ContentDeveloper`,
  `${LIS}institution/person#Administrator`,
  // WHY: LTI 1.3 lets platforms send context roles by their simple names (deprecated, but allowed).
  'Instructor',
  'ContentDeveloper',
]);

/** The context role of a student enrolled in the course, by its URI and by the short name LTI 1.3 allows. */
const LTI_LEARNER_ROLES: ReadonlySet<string> = new Set([`${LIS}membership#Learner`, 'Learner']);

const LEARNER: LtiRoles = Object.freeze(['learner'] as const);
const AUTHOR: LtiRoles = Object.freeze(['author'] as const);

/** The role URIs of a roles claim; anything that is not a list of strings counts as no roles. */
const roleList = (roleClaims: unknown): string[] =>
  Array.isArray(roleClaims) ? roleClaims.filter((role): role is string => typeof role === 'string') : [];

/**
 * Tells whether a launch is Canvas's Student View test student (the LTI `TestUser` role).
 * @param roleClaims - The roles claim's value.
 * @returns True when the claim holds the `TestUser` role.
 * @spec LTI-004
 */
export const isLtiTestUser = (roleClaims: unknown): boolean =>
  roleList(roleClaims).includes(LTI_TEST_USER_ROLE);

/**
 * Tells whether a launch holds the context role `Learner`: a student enrolled in the course.
 * @param roleClaims - The roles claim's value.
 * @returns True when the claim holds the role; false for a `Mentor`, any other or unknown role and a malformed claim.
 * @spec LTI-004
 */
export const isLtiLearner = (roleClaims: unknown): boolean =>
  // SECURITY: exact values, as for the author roles, so a look-alike URI or an institution role is not a student.
  roleList(roleClaims).some((role) => LTI_LEARNER_ROLES.has(role));

/**
 * Maps the `https://purl.imsglobal.org/spec/lti/claim/roles` claim to a role (spec 02 `LTI-004`).
 * @param roleClaims - The claim's value: a list of role URIs. Anything else counts as no roles.
 * @returns `['author']` or `['learner']`, frozen.
 * @spec LTI-004
 */
export function mapLtiRoles(roleClaims: unknown): LtiRoles {
  const roles = roleList(roleClaims);
  // SECURITY: a test user acts as a student; whatever teacher roles come with it must not let it author (D-059).
  if (roles.includes(LTI_TEST_USER_ROLE)) return LEARNER;
  // SECURITY: an allowlist of exact values, so a forged or unfamiliar role (system administrator, `Admin`, a
  // look-alike URI) gives at most what a learner has, and nothing here can produce admin (LTI-004).
  return roles.some((role) => LTI_AUTHOR_ROLES.has(role)) ? AUTHOR : LEARNER;
}
