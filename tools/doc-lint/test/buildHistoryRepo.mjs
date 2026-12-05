/**
 * buildHistoryRepo — builds the throw-away trees the build-history tests run the check on.
 *
 * Why: the check reports an entry page that no longer exists, so a tree that holds only the file a test is about
 *      would fail for that alone; every tree here holds the six entry pages, each a heading and nothing else.
 * Spec: DOC-015, DOC-016
 * Invariants:
 *   - The entry pages come from ENTRY_PAGES, so the trees follow the list the check reads; a test's own file of the
 *     same path replaces the empty page, and a path given as undefined is left out of the tree.
 *   - Trees are removed by `removeTempRepos()` from ./tempRepo.mjs, as every other doc-lint tree is.
 * Collaborators: ./tempRepo.mjs (`makeRepo`, `problems`), ../lib/buildHistoryScan.mjs (ENTRY_PAGES).
 * Tests: used by the buildHistory*.test.mjs files that run the check on a tree, and by docLint.only.test.mjs.
 */
import { ENTRY_PAGES } from '../lib/buildHistoryScan.mjs';
import { makeRepo, problems } from './tempRepo.mjs';

/** The end of the message for a count above an allowance of 0. */
export const OVER = 'its allowance is 0: write the reason in words instead (DOC-015, DOC-016)';

/**
 * Creates a tree with the six entry pages and the given files.
 * @param {Record<string, string | undefined>} files - Repository-relative paths and their text; an entry page given
 *   here wins, and one given as undefined is left out.
 * @returns {string} Absolute path of the new tree.
 */
export function makeHistoryRepo(files) {
  const all = { ...Object.fromEntries(ENTRY_PAGES.map((page) => [page, '# Page\n'])), ...files };
  return makeRepo(Object.fromEntries(Object.entries(all).filter(([, text]) => text !== undefined)));
}

/**
 * Runs the build-history check on a tree.
 * @param {string} root - A tree from `makeHistoryRepo`.
 * @returns {string[]} Its problems as `file:line message`.
 */
export const checkHistory = (root) => problems(root, 'build-history');
