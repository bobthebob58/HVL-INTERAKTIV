/**
 * applyReport — the lists the apply command prints for a reviewer (D-215): what it writes, the other lock-file
 * entries an update changed with their age, the published files that differ, and the repository's files that import
 * the package.
 *
 * Why: the person or the scheduled run that applies an update, and the reviewer of its pull request, decide from
 *      these lists whether the step needs the full gate and which tests to run. A young package that comes along
 *      with an update is named, not refused, since Dependabot's wait covers the named package only (D-163).
 * Spec: NFR-009
 * Invariants:
 *   - Every list says when it is empty («(none)», «No other lock-file entry changed.»), so a missing line is never
 *     read as «nothing changed».
 *   - A lock-file entry younger than the minimum age carries the mark «younger than N days: named here, not
 *     refused»; an entry whose age cannot be read says so.
 *   - The list of files is headed «Would write:» in a dry run and «Writes:» in a run that writes them.
 *   - The published files are printed in three groups: the running files that are not the package's own tests, the
 *     package's own test files (which count as running, D-217), and the other files. A split without `ownTests`
 *     prints «(none)» in the second group.
 *   - Pure: builds lines of text only. The lines carry names and versions from the lock file and file names from
 *     npm as they are; ./applyCli.mjs passes every line through printable (./applyPrintable.mjs) before it prints.
 * Collaborators: ./applyCli.mjs, ./applyReview.mjs.
 * Tests: tools/dependency-update/test/applyReport.test.mjs
 */

/** A group's heading and its items, indented, with «(none)» for an empty group. */
const group = (heading, items) => [
  `  ${heading}:`,
  ...(items.length > 0 ? items : ['(none)']).map((item) => `    ${item}`),
];

/**
 * What the command writes, or would write.
 * @param {{ kind: string, name: string, from: string[], to: string, commit?: string, pins?: { file: string }[],
 *   files?: string[] }[]} updates - The checked updates.
 * @param {boolean} dryRun - Whether nothing is written (`--dry-run`).
 * @returns {string[]} The lines.
 */
export function plannedWriteLines(updates, dryRun) {
  return [
    dryRun ? 'Would write:' : 'Writes:',
    ...updates.map((update) => {
      const files =
        update.kind === 'package' ? [...new Set(update.pins.map((pin) => pin.file))] : update.files;
      const commit = update.kind === 'action' ? ` (commit ${update.commit})` : '';
      return `  ${update.name} ${update.from.join(', ')} → ${update.to}${commit} in ${files.join(', ')}`;
    }),
  ];
}

/**
 * The other lock-file entries an update changed, added or removed, with the age of each new version.
 * @param {{ path: string, name: string, from?: string, to?: string }[]} changes - The entries (lockChanges).
 * @param {Map<string, number>} ages - Whole days by `<name>@<version>`; `NaN` or missing when unknown.
 * @param {number} minimumAgeDays - The rules' minimum age.
 * @returns {string[]} The lines.
 */
export function lockChangeLines(changes, ages, minimumAgeDays) {
  if (changes.length === 0) return ['No other lock-file entry changed.'];
  return [
    `Other lock-file entries that changed (${changes.length}):`,
    ...changes.map(({ path, name, from, to }) => {
      const line = `  ${path} ${name} ${from ?? '(added)'} → ${to ?? '(removed)'}`;
      if (to === undefined) return line;
      const age = ages.get(`${name}@${to}`) ?? Number.NaN;
      if (Number.isNaN(age)) return `${line}, age could not be read`;
      const young = age < minimumAgeDays;
      const mark = young ? `  ! younger than ${minimumAgeDays} days: named here, not refused` : '';
      return `${line}, ${age} days old${mark}`;
    }),
  ];
}

/**
 * The published files of a package that differ between two versions, in three groups.
 * @param {string} name - The package's name.
 * @param {string} from - The version before.
 * @param {string} to - The version after.
 * @param {{ running: string[], other: string[], ownTests?: string[] }} split - The files
 *   (publishedFiles.splitPublishedFiles); `ownTests` is a part of `running`.
 * @returns {string[]} The lines.
 */
export function publishedFileLines(name, from, to, split) {
  const ownTests = split.ownTests ?? [];
  return [
    `Published files of ${name} that differ between ${from} and ${to}:`,
    ...group(
      'Code the service runs',
      split.running.filter((file) => !ownTests.includes(file)),
    ),
    ...group("The package's own test files (they count as code that runs)", ownTests),
    ...group('Other files', split.other),
  ];
}

/**
 * The repository's files that import a package, in two groups.
 * @param {string} name - The package's name.
 * @param {{ sources: string[], tests: string[] }} users - The files (packageUsers).
 * @returns {string[]} The lines.
 */
export function userLines(name, users) {
  return [
    `Our files that import ${name}:`,
    ...group('Sources', users.sources),
    ...group('Tests', users.tests),
  ];
}
