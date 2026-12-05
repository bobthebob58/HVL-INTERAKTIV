/**
 * Tests of documents that code reads in the comment-only proof tool: a Markdown document that code under apps/ or
 * packages/ names may be read by a test there, so a change to it still passes, but the proof lists it after its
 * summary with the code that names it, as the tests a step runs. A document named only in a comment, only by the
 * tools (whose tests run on every step), or by a bare name in another package is listed as a document alone.
 *
 * Spec: DOC-016
 */
import { afterAll, describe, expect, it } from 'vitest';
import { commentOnlyProblems, main } from '../commentOnly.mjs';
import { commit, git, removeCommentOnlyRepos, repository, write } from './commentOnlyRepo.mjs';

afterAll(removeCommentOnlyRepos);

const INVENTORY = 'docs/privacy/DATA-INVENTORY.md';
const PROTOCOL = 'docs/accessibility/manual-test-protocol.md';
const RESULTS = 'docs/accessibility/results/README.md';
const TOKENS_README = 'packages/design-tokens/README.md';
const CLAMAV = 'docs/ops/clamav.md';
const NOTICE_TEST = 'apps/web/test/features/privacyNotice.test.ts';
const A11Y_TEST = 'apps/server/a11y/accessibilityDocs.a11y.test.ts';
const TOKENS_TEST = 'packages/design-tokens/test/buildTokens.test.ts';
const SCAN_CONFIG = 'apps/server/src/config/malwareScanConfig.ts';
const UNREAD = ['docs/ops/runbook.md', 'tools/x/README.md', 'apps/server/README.md'];

/** The code and documents of the base: three tests that read documents, and code that only mentions some. */
const FILES = {
  [INVENTORY]: '# Inventory\n\nLogout, 2 h idle or 12 h absolute.\n',
  [PROTOCOL]: '# Protocol\n',
  [RESULTS]: '# Results\n\nYYYY-MM-DD-<release>-<set-up>.md\n',
  [TOKENS_README]: '# Tokens\n',
  [CLAMAV]: '# ClamAV\n',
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
  [SCAN_CONFIG]: "throw new Error('CLAMAV_HOST is missing: see docs/ops/clamav.md');\n",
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
  return { root, base, result: commentOnlyProblems({ root, base }) };
}

/** Rewords the documents that code names. */
const reword = (root) => {
  write(root, INVENTORY, FILES[INVENTORY].replace('2 h idle or 12 h', '2 hours idle or 12 hours'));
  [PROTOCOL, RESULTS, TOKENS_README, CLAMAV].forEach((path) => write(root, path, `${FILES[path]}\nMore.\n`));
};

describe('[DOC-016] documents that code names are listed with that code', () => {
  it('[DOC-016] a reworded document that code names passes and is listed with the code that names it', () => {
    // Act
    const { result } = changed(reword);
    // Assert
    expect(result.problems).toEqual([]);
    expect(result.documents).toEqual([PROTOCOL, RESULTS, CLAMAV, INVENTORY, TOKENS_README]);
    expect(result.readers).toEqual([
      { document: PROTOCOL, code: [A11Y_TEST] },
      { document: RESULTS, code: [A11Y_TEST] },
      { document: CLAMAV, code: [SCAN_CONFIG] },
      { document: INVENTORY, code: [NOTICE_TEST] },
      { document: TOKENS_README, code: [TOKENS_TEST] },
    ]);
  });

  it('[DOC-016] deleting a document code names, or adding one to a folder a test lists, passes and is listed', () => {
    // Arrange
    const change = (root) => {
      git(root, 'rm', '--quiet', INVENTORY);
      write(root, 'docs/accessibility/results/2026-12-01-unnamed.md', '# A result\n');
    };
    // Act
    const { result } = changed(change);
    // Assert
    expect(result.problems).toEqual([]);
    expect(result.readers).toEqual([
      { document: 'docs/accessibility/results/2026-12-01-unnamed.md', code: [A11Y_TEST] },
      { document: INVENTORY, code: [NOTICE_TEST] },
    ]);
  });

  it('[DOC-016] a document named only in a comment, by the tools, or by a bare name elsewhere stays a document', () => {
    // Act
    const { result } = changed((root) => UNREAD.forEach((path) => write(root, path, '# Notes, reworded\n')));
    // Assert
    expect(result.problems).toEqual([]);
    expect(result.documents).toEqual(['apps/server/README.md', 'docs/ops/runbook.md', 'tools/x/README.md']);
    expect(result.readers).toEqual([]);
  });

  it('[DOC-016] the command lists the documents code names after its summary, and exits 0', () => {
    // Arrange
    const { root, base } = changed((root) => write(root, CLAMAV, '# ClamAV, the virus scanner\n'));
    const lines = [];
    // Act
    const code = main(['--base', base], root, (line) => lines.push(line));
    // Assert
    expect(code).toBe(0);
    expect(lines).toEqual([
      `  documents changed: ${CLAMAV}`,
      '✓ comment-only: 0 source files compared, 1 documents changed',
      'Code that names these documents (run its tests):',
      `  ${CLAMAV}: ${SCAN_CONFIG}`,
    ]);
  });
});
