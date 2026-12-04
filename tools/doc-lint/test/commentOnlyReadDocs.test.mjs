/**
 * Tests of documents that code reads in the comment-only proof tool: a Markdown document that code under apps/ or
 * packages/ names may be read by a test there, so changing, adding or deleting it fails and names the code. A document
 * named only in a comment, only by the tools (whose tests run on every step), or by a bare name in another package
 * stays a document.
 *
 * Spec: DOC-016
 */
import { afterAll, describe, expect, it } from 'vitest';
import { commentOnlyProblems } from '../commentOnly.mjs';
import { commit, git, removeCommentOnlyRepos, repository, write } from './commentOnlyRepo.mjs';

afterAll(removeCommentOnlyRepos);

const INVENTORY = 'docs/privacy/DATA-INVENTORY.md';
const PROTOCOL = 'docs/accessibility/manual-test-protocol.md';
const RESULTS = 'docs/accessibility/results/README.md';
const TOKENS_README = 'packages/design-tokens/README.md';
const NOTICE_TEST = 'apps/web/test/features/privacyNotice.test.ts';
const A11Y_TEST = 'apps/server/a11y/accessibilityDocs.a11y.test.ts';
const TOKENS_TEST = 'packages/design-tokens/test/buildTokens.test.ts';
const UNREAD = ['docs/ops/runbook.md', 'tools/x/README.md', 'apps/server/README.md'];

/** The code and documents of the base: three tests that read documents, and code that only mentions some. */
const FILES = {
  [INVENTORY]: '# Inventory\n\nLogout, 2 h idle or 12 h absolute.\n',
  [PROTOCOL]: '# Protocol\n',
  [RESULTS]: '# Results\n\nYYYY-MM-DD-<release>-<set-up>.md\n',
  [TOKENS_README]: '# Tokens\n',
  [NOTICE_TEST]:
    "const INVENTORY = read(new URL('../../../../docs/privacy/DATA-INVENTORY.md', import.meta.url));\n",
  [A11Y_TEST]: [
    "const DOCS = fileURLToPath(new URL('../../../docs/accessibility/', import.meta.url));",
    "const read = (name: string) => readFileSync(`${DOCS}${name}`, 'utf8');",
    "read('manual-test-protocol.md');",
    'readdirSync(`${DOCS}results`);',
    "read('results/README.md');",
    '',
  ].join('\n'),
  [TOKENS_TEST]: "const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');\n",
  'apps/server/src/note.ts': '// See docs/ops/runbook.md.\nexport const N = 1;\n',
  'apps/web/src/skip.ts': "export const SKIP = new Set(['README.md']);\n",
  'tools/x/test/readme.test.mjs': "readFileSync(new URL('../README.md', import.meta.url), 'utf8');\n",
  ...Object.fromEntries(UNREAD.map((path) => [path, '# Notes\n'])),
};

/** A repository holding FILES at its base, then the change `edit` makes, committed. */
function changed(edit) {
  const { root } = repository();
  Object.entries(FILES).forEach(([path, text]) => write(root, path, text));
  const base = commit(root);
  edit(root);
  commit(root);
  return commentOnlyProblems({ root, base });
}

/** The problem of a document that code may read. */
const mayRead = (words, ...readers) =>
  `${words}: code may read it (${readers.join(', ')}): not proven to be comments only`;

describe('[DOC-016] documents that code reads are not just listed', () => {
  it('[DOC-016] a reworded document that a test reads fails and names the test', () => {
    // Arrange
    const reword = (root) => {
      write(root, INVENTORY, FILES[INVENTORY].replace('2 h idle or 12 h', '2 hours idle or 12 hours'));
      [PROTOCOL, RESULTS, TOKENS_README].forEach((path) => write(root, path, `${FILES[path]}\nMore.\n`));
    };
    // Act
    const result = changed(reword);
    // Assert
    expect(result.problems).toEqual([
      { file: PROTOCOL, problem: mayRead('modified', A11Y_TEST) },
      { file: RESULTS, problem: mayRead('modified', A11Y_TEST) },
      { file: INVENTORY, problem: mayRead('modified', NOTICE_TEST) },
      { file: TOKENS_README, problem: mayRead('modified', TOKENS_TEST) },
    ]);
    expect(result.documents).toEqual([]);
  });

  it('[DOC-016] deleting a document a test reads, or adding one to a folder a test lists, fails', () => {
    // Arrange
    const change = (root) => {
      git(root, 'rm', '--quiet', INVENTORY);
      write(root, 'docs/accessibility/results/2026-12-01-unnamed.md', '# A result\n');
    };
    // Act
    const { problems } = changed(change);
    // Assert
    expect(problems).toEqual([
      { file: 'docs/accessibility/results/2026-12-01-unnamed.md', problem: mayRead('added', A11Y_TEST) },
      { file: INVENTORY, problem: mayRead('deleted', NOTICE_TEST) },
    ]);
  });

  it('[DOC-016] a document named only in a comment, by the tools, or by a bare name elsewhere stays a document', () => {
    // Act
    const result = changed((root) => UNREAD.forEach((path) => write(root, path, '# Notes, reworded\n')));
    // Assert
    expect(result.problems).toEqual([]);
    expect(result.documents).toEqual(['apps/server/README.md', 'docs/ops/runbook.md', 'tools/x/README.md']);
  });
});
