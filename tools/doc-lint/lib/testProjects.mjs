/**
 * testProjects — the unit-test projects of the files a change touched, for the line the comment-only proof prints
 * when it passes.
 *
 * Why: a change the proof passes needs no new run of the slow suites, but a few unit tests read comments or documents
 *      as text, so the step still runs the unit tests of each package the change touched. Naming those projects saves
 *      the person from working them out (D-206).
 * Spec: DOC-016
 * Invariants:
 *   - A file under apps/<name>/ or packages/<name>/ belongs to the project that folder's vitest.config (.ts, .mts,
 *     .js or .mjs) names with `name: '…'`, or to the folder's name when the config names none. A folder without such
 *     a config has no unit-test project.
 *   - A file under tools/ belongs to `tools`, the project the root vitest.config.mjs defines for the tools' tests. A
 *     file under content/ belongs to the server's project, since the server loads the studio content.
 *   - The names are sorted and given once each.
 * Collaborators: ./gitRun.mjs (UTF-8); ../commentOnly.mjs (the caller).
 * Tests: tools/doc-lint/test/commentOnlyProjects.test.mjs
 */
import { utf8Text } from './gitRun.mjs';

const PACKAGE = /^((?:apps|packages)\/[^/]+)\//;
const CONFIG = /^((?:apps|packages)\/[^/]+)\/vitest\.config\.(?:ts|mts|js|mjs)$/;
const NAME = /\bname:\s*(['"])([^'"\n]+)\1/;

/** The package folder a changed file belongs to, for the unit tests; null for a file outside every package. */
function folderOf(path) {
  if (path.startsWith('content/')) return 'apps/server';
  return PACKAGE.exec(path)?.[1] ?? null;
}

/**
 * The unit-test projects of a change's files.
 * @param {string[]} paths - The changed files, from the repository's root.
 * @param {{path: string, id: string}[]} files - The files of the last commit, with the ids of their contents.
 * @param {(ids: string[]) => Map<string, Uint8Array>} read - Reads files' contents by their ids.
 * @returns {string[]} The projects' names, sorted.
 */
export function unitTestProjects(paths, files, read) {
  const folders = new Set(paths.map(folderOf).filter((folder) => folder !== null));
  const configs = files.filter(({ path }) => folders.has(CONFIG.exec(path)?.[1]));
  const texts = read(configs.map(({ id }) => id));
  const names = new Set(paths.some((path) => path.startsWith('tools/')) ? ['tools'] : []);
  for (const { path, id } of configs) {
    const folder = CONFIG.exec(path)[1];
    names.add(NAME.exec(utf8Text(texts.get(id)) ?? '')?.[2] ?? folder.split('/')[1]);
  }
  return [...names].sort();
}
