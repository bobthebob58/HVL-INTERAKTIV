/**
 * heldLibraries — the H5P libraries that stay at their pinned release although a newer one exists, read from
 * `held-libraries.json`, each with its reason and with what must be true before it is taken.
 *
 * Why: `fetchLibraries.mjs --resolve` pins the newest release of every library. A release that takes something away
 *      from learners must not come in with the others because the next person does not know its fault, so the hold
 *      lives in a committed file that the resolver obeys and the weekly facts read, not in a paper alone.
 * Spec: H5P-003, NFR-009
 * Invariants:
 *   - A hold covers one line (`major.minor`) of one library: `keep` is the newest release that may be pinned, and
 *     `readUpTo` the newest release somebody has read; both belong to that line, and `readUpTo` is the higher one.
 *   - A file with a problem stops the command that reads it; it is never read as «nothing is held».
 * Collaborators: ./chooseRelease.mjs (never picks a release above `keep`), ../factory/upstreamPins.mjs,
 *   ../factory/libraryReleases.mjs (names what is held, and asks for a new look after `readUpTo`).
 * Tests: tools/h5p-libraries/test/heldLibraries.test.mjs, tools/h5p-libraries/test/manifest.test.mjs
 */
import { readFileSync } from 'node:fs';

/** The committed hold list, from the repository's root. */
export const HELD_FILE = 'tools/h5p-libraries/held-libraries.json';

const VERSION = /^(\d+\.\d+)\.(\d+)$/;
const DECISION = /^D-\d{3}$/;
const filled = (value) => typeof value === 'string' && value.trim() !== '';

/**
 * The line and the patch number of a version.
 * @param {unknown} version - A version, `1.5.47`.
 * @returns {{ line: string, patch: number } | undefined} `1.5` and `47`, or none for another form.
 */
export function versionLine(version) {
  const match = typeof version === 'string' ? VERSION.exec(version) : null;
  return match ? { line: match[1], patch: Number(match[2]) } : undefined;
}

/**
 * What is wrong with a hold list.
 * @param {unknown} list - The parsed file.
 * @returns {string[]} Problems; none when the list can be used.
 */
export function heldProblems(list) {
  if (!Array.isArray(list?.held)) return ['held must be a list'];
  const problems = [];
  const seen = new Set();
  for (const item of list.held) {
    const name = `${item?.machineName ?? '(no name)'} ${item?.line ?? '(no line)'}`;
    const keep = versionLine(item?.keep);
    const read = versionLine(item?.readUpTo);
    if (!filled(item?.machineName) || !filled(item?.why) || !filled(item?.takeWhen))
      problems.push(`${name} needs a machineName, why and takeWhen`);
    if (!DECISION.test(item?.decision ?? '')) problems.push(`${name} needs a decision (D-nnn)`);
    if (!keep || !read || keep.line !== item.line || read.line !== item.line || read.patch <= keep.patch)
      problems.push(`${name} needs keep and a higher readUpTo, both in its line`);
    if (seen.has(name)) problems.push(`${name} is listed twice`);
    seen.add(name);
  }
  return problems;
}

/**
 * Reads the committed hold list.
 * @param {URL} [root] - The repository's root folder; this repository's by default.
 * @returns {{ machineName: string, line: string, keep: string, readUpTo: string, decision: string, why: string,
 *   takeWhen: string }[]} The held libraries.
 * @throws {Error} When the file cannot be read or has a problem.
 */
export function readHeldLibraries(root = new URL('../../', import.meta.url)) {
  const list = JSON.parse(readFileSync(new URL(HELD_FILE, root), 'utf8'));
  const problems = heldProblems(list);
  if (problems.length > 0) throw new Error(`${HELD_FILE}: ${problems.join('; ')}`);
  return list.held;
}

/**
 * The hold on one line of a library, if there is one.
 * @param {{ machineName: string, line: string }[]} held - The held libraries.
 * @param {string} machineName - The library.
 * @param {string} line - Its `major.minor`.
 * @returns {object | undefined} The hold.
 */
export const holdOn = (held, machineName, line) =>
  held.find((item) => item.machineName === machineName && item.line === line);
