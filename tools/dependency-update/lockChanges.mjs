/**
 * lockChanges — the lock-file entries that differ between two lock files: what an update changed besides the
 * package it named, and where our lock file differs from another one for the same versions (D-215).
 *
 * Why: Dependabot's seven-day wait covers the named package only. A reviewer must see every other entry an update
 *      changed, added or removed, so that a young package that comes along is named (D-163). And when another tool's
 *      lock file is compared with ours for the same versions, only a real difference counts (D-159, D-162).
 * Spec: NFR-009, SEC-007
 * Invariants:
 *   - An entry is the same when its version, its resolved address and its integrity are the same; any other field
 *     (flags, licence, engines) does not make it a change.
 *   - An entry's name is its `name` field, or else the folder after its last `node_modules/`.
 *   - lockDifferences ignores a leading `^` on a workspace entry's dependency version (`^1.2.3` against `1.2.3`),
 *     the one spelling Dependabot changes; any other difference, `~1.2.3` included, is reported, and so is every
 *     entry only one side has.
 *   - Pure: takes parsed lock files and returns lists sorted by path.
 * Collaborators: ./applyReview.mjs, package-lock.json (lockfileVersion 3).
 * Tests: tools/dependency-update/test/lockChanges.test.mjs
 */

const FIELDS = ['version', 'resolved', 'integrity'];
const WORKSPACE_FIELDS = ['dependencies', 'devDependencies', 'optionalDependencies', 'peerDependencies'];
const MODULES = 'node_modules/';

/**
 * The package name of a lock-file entry.
 * @param {string} path - The entry's folder, for example `node_modules/@fastify/busboy`.
 * @param {{ name?: string }} entry - The entry.
 * @returns {string} Its name.
 */
export function lockEntryName(path, entry) {
  if (typeof entry?.name === 'string') return entry.name;
  const at = path.lastIndexOf(MODULES);
  return at === -1 ? path : path.slice(at + MODULES.length);
}

/** The union of both sides' entry paths, sorted. */
const allPaths = (a, b) => [...new Set([...Object.keys(a), ...Object.keys(b)])].sort();

/**
 * The entries an update changed, added or removed.
 * @param {{ packages?: Record<string, object> }} before - The lock file before.
 * @param {{ packages?: Record<string, object> }} after - The lock file after.
 * @returns {{ path: string, name: string, from: string | undefined, to: string | undefined }[]} One per entry whose
 *   version, address or integrity differs; `from` is missing for an added entry, `to` for a removed one.
 */
export function lockChanges(before, after) {
  const [old, now] = [before.packages ?? {}, after.packages ?? {}];
  return allPaths(old, now).flatMap((path) => {
    const [a, b] = [old[path], now[path]];
    if (a && b && FIELDS.every((field) => a[field] === b[field])) return [];
    return [{ path, name: lockEntryName(path, b ?? a), from: a?.version, to: b?.version }];
  });
}

/** A workspace entry's dependency lists, each version without a leading `^`. */
function plainSpelling(entry, field) {
  const list = Object.entries(entry[field] ?? {}).map(([name, spec]) => [
    name,
    typeof spec === 'string' ? spec.replace(/^\^/, '') : spec,
  ]);
  return JSON.stringify(list.sort(([x], [y]) => x.localeCompare(y)));
}

/**
 * Where our lock file differs from another one for the same versions.
 * @param {{ packages?: Record<string, object> }} ours - Our lock file.
 * @param {{ packages?: Record<string, object> }} theirs - The other lock file.
 * @returns {{ path: string, name: string, fields: string[] }[]} One per entry that differs, naming the fields that
 *   differ, or `only in ours` / `only in theirs`.
 */
export function lockDifferences(ours, theirs) {
  const [a, b] = [ours.packages ?? {}, theirs.packages ?? {}];
  return allPaths(a, b).flatMap((path) => {
    const name = lockEntryName(path, a[path] ?? b[path]);
    if (!b[path]) return [{ path, name, fields: ['only in ours'] }];
    if (!a[path]) return [{ path, name, fields: ['only in theirs'] }];
    const workspace = !path.includes(MODULES) ? WORKSPACE_FIELDS : [];
    const fields = [
      ...FIELDS.filter((field) => a[path][field] !== b[path][field]),
      ...workspace.filter((field) => plainSpelling(a[path], field) !== plainSpelling(b[path], field)),
    ];
    return fields.length === 0 ? [] : [{ path, name, fields }];
  });
}
