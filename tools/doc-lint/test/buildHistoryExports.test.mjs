/**
 * Tests that the build-history check, the command that lowers its list and doc-lint's own command give every export
 * a summary, as DOC-002 asks of every file in tools/. The export-docs check reads only TypeScript, so these files are
 * copied into a tree under a `.ts` name and that check runs on the copies.
 *
 * Spec: DOC-016
 */
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';
import { run as exportDocs } from '../checks/exportDocs.mjs';
import { makeRepo, removeTempRepos } from './tempRepo.mjs';

afterAll(removeTempRepos);

const TOOL = fileURLToPath(new URL('..', import.meta.url));
const FILES = [
  'checks/buildHistory.mjs',
  'historyAllowance.mjs',
  'docLint.mjs',
  ...readdirSync(`${TOOL}/lib`)
    .filter((file) => file.startsWith('buildHistory'))
    .map((file) => `lib/${file}`),
];

describe('[DOC-016] the summaries of the exports', () => {
  it('[DOC-016] every export of the check, its library and the two commands has one', () => {
    // Arrange
    const copies = Object.fromEntries(
      FILES.map((file) => [
        `tools/doc-lint/${file.replace(/\.mjs$/, '.ts')}`,
        readFileSync(`${TOOL}/${file}`, 'utf8'),
      ]),
    );
    const root = makeRepo(copies);
    // Act
    const found = exportDocs({ root, files: Object.keys(copies), ids: new Set() });
    // Assert
    expect(found.filter((problem) => /has no TSDoc/.test(problem.message))).toEqual([]);
    expect(FILES).toContain('lib/buildHistoryScan.mjs');
  });
});
