/**
 * versionSteps — reads a plain version (`1.2.3`) and says whether one version is a step the monthly update may take
 * from another (D-215): newer, in the same major version, and for a `0.x` version in the same minor version.
 *
 * Why: the sorter and the apply command must agree on what «a minor or patch version» is, and both must compare
 *      the parts as numbers: as text, `3.2.10` sorts before `3.2.9`.
 * Spec: NFR-009, SEC-007
 * Invariants:
 *   - A plain version is three whole numbers without leading zeros and nothing else: no `v`, no pre-release ending,
 *     no fourth part. A GitHub tag may carry one leading `v`, which `tagVersion` removes.
 *   - SECURITY: a step from `0.x` to another `0.y` is not taken: before version 1 a package may break what uses it in
 *     a minor version, so it counts as a major version and waits for a planned step.
 *   - Compares numbers, never text; a version that is not plain is never newer and never a step.
 * Collaborators: ./updateCandidates.mjs, ./applyRequests.mjs.
 * Tests: tools/dependency-update/test/versionSteps.test.mjs
 */

const PLAIN = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

/**
 * The three numbers of a plain version.
 * @param {unknown} version - A version, `1.2.3`.
 * @returns {[number, number, number] | undefined} Major, minor and patch; none when the version is not plain.
 */
export function versionParts(version) {
  if (typeof version !== 'string' || !PLAIN.test(version)) return undefined;
  return /** @type {[number, number, number]} */ (version.split('.').map(Number));
}

/**
 * The plain version a GitHub tag names.
 * @param {unknown} tag - A tag, `v1.2.3` or `1.2.3`.
 * @returns {string | undefined} The version without the `v`; none when the tag names no plain version.
 */
export function tagVersion(tag) {
  const version = typeof tag === 'string' ? tag.replace(/^v/, '') : undefined;
  return versionParts(version) ? version : undefined;
}

/**
 * Whether one plain version is newer than another.
 * @param {unknown} to - The version asked about.
 * @param {unknown} from - The version it is compared with.
 * @returns {boolean} True when both are plain and `to` is the higher one.
 */
export function isNewer(to, from) {
  const [a, b] = [versionParts(to), versionParts(from)];
  if (!a || !b) return false;
  const at = a.findIndex((part, index) => part !== b[index]);
  return at >= 0 && a[at] > b[at];
}

/**
 * Whether two plain versions are in the same line: the same major version, and for `0.x` the same minor version.
 * @param {unknown} to - One version.
 * @param {unknown} from - The other.
 * @returns {boolean} True when a step between them is a minor or patch version in the sense above.
 */
export function sameLine(to, from) {
  const [a, b] = [versionParts(to), versionParts(from)];
  if (!a || !b || a[0] !== b[0]) return false;
  return a[0] > 0 || a[1] === b[1];
}

/**
 * Whether the monthly update may step from one version to another.
 * @param {unknown} to - The version to take.
 * @param {unknown} from - The pinned version.
 * @returns {boolean} True when `to` is newer than `from` and in the same line.
 */
export const mayStep = (to, from) => isNewer(to, from) && sameLine(to, from);
