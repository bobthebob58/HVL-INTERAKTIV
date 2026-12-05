/**
 * Tests of the build-history check and of the command that lowers its allowance list (D-206): which files it reads,
 * what fails, what passes, and the real repository's entry pages.
 *
 * Spec: DOC-015, DOC-016
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';
import { lowerAllowance } from '../historyAllowance.mjs';
import { ALLOWANCE_FILE } from '../lib/buildHistoryAllowance.mjs';
import { ENTRY_PAGES, historyCounts } from '../lib/buildHistoryScan.mjs';
import { checkHistory as check, makeHistoryRepo as makeRepo, OVER } from './buildHistoryRepo.mjs';
import { GOOD_HEADER, removeTempRepos } from './tempRepo.mjs';

afterAll(removeTempRepos);
// WHY: the check reads this file too, so the history samples are put together here and never written out whole.
const STEP = ['step', '62'].join(' ');
const SESSION = ['Session', '6'].join(' ');
const LINK = `https://${'claude' + '.ai/'}${'artifact/'}abc`;
const allowance = (record) => ({ [ALLOWANCE_FILE]: `${JSON.stringify(record, null, 2)}\n` });

describe('[DOC-016] build history in code comments', () => {
  it('[DOC-016] a comment with history in a file not on the list fails, naming its line', () => {
    const root = makeRepo({ 'tools/w/w.mjs': `${GOOD_HEADER}// Added in ${STEP}.\nexport const x = 1;\n` });
    expect(check(root)).toEqual([`tools/w/w.mjs:8 has 1 build step numbers, ${OVER}; on lines 8`]);
  });

  it('[DOC-016] a string, a test fixture and a comment that steers a tool are not read', () => {
    const root = makeRepo({
      'tools/w/w.mjs': `${GOOD_HEADER}export const label = '${STEP}';\n// eslint-disable-next-line no-console -- ${STEP}\n`,
      'tools/w/test/fixtures/old.mjs': `// ${STEP}\n`,
    });
    expect(check(root)).toEqual([]);
  });

  it('[DOC-016] a comment that holds only a decision number, and a private link anywhere, count', () => {
    const code = `${GOOD_HEADER}// See D-123.\nexport const plan = '${LINK}';\n`;
    const root = makeRepo({ 'apps/server/src/w.ts': code });
    expect(check(root)).toEqual([
      `apps/server/src/w.ts:8 has 1 comments that hold only a decision number, ${OVER}; on lines 8`,
      `apps/server/src/w.ts:9 has 1 links to a claude.ai artifact, session, chat, share or project, ${OVER}; on lines 9`,
    ]);
  });

  it('[DOC-016] YAML, shell and CSS comments are read too', () => {
    const root = makeRepo({
      '.github/workflows/ci.yml': `# Added in ${STEP}\non: push\n`,
      'deploy/start.sh': `#!/bin/sh\n# From ${SESSION} on\nexit 0\n`,
    });
    expect(check(root)).toEqual([
      `.github/workflows/ci.yml:1 has 1 build step numbers, ${OVER}; on lines 1`,
      `deploy/start.sh:2 has 1 build session labels, ${OVER}; on lines 2`,
    ]);
  });
});

describe('[DOC-015] build history in documents', () => {
  it('[DOC-015] an entry page holds none, even when the list names it', () => {
    const root = makeRepo({
      'README.md': `# X\n\nBuilt in ${SESSION}.\n`,
      ...allowance({ 'README.md': { session: 1 } }),
    });
    expect(check(root)).toEqual([
      'README.md:1 is an entry page and may not have an allowance',
      `README.md:3 has 1 build session labels, ${OVER}; on lines 3`,
    ]);
  });

  it('[DOC-015] the history documents are not read', () => {
    const text = `Built in ${SESSION}, ${STEP}.\n`;
    const files = [
      'PROGRESS.md',
      'docs/assurance/how-it-was-built.md',
      'docs/TRACEABILITY.md',
      'docs/site/a.md',
    ];
    const root = makeRepo(Object.fromEntries(files.map((file) => [file, text])));
    expect(check(root)).toEqual([]);
  });
});

describe('[DOC-016] the allowance list', () => {
  const page = `# Ops\n\nBuilt in ${SESSION} and ${SESSION}.\n`;

  it('[DOC-016] a count within its allowance passes; one below it asks for the list to be lowered', () => {
    const exact = makeRepo({ 'docs/ops/a.md': page, ...allowance({ 'docs/ops/a.md': { session: 2 } }) });
    const high = makeRepo({ 'docs/ops/a.md': page, ...allowance({ 'docs/ops/a.md': { session: 3 } }) });
    expect(check(exact)).toEqual([]);
    expect(check(high)).toEqual([
      `docs/ops/a.md:1 has 2 build session labels, fewer than its allowance 3: lower it in ${ALLOWANCE_FILE} ` +
        '(npm run doc:history-allowance)',
    ]);
  });

  it('[DOC-016] the command lowers the list, never raises it, and leaves the entry pages off', () => {
    // Arrange
    const root = makeRepo({
      'docs/ops/a.md': page,
      ...allowance({ 'docs/ops/a.md': { session: 3, step: 1 } }),
    });
    const raised = makeRepo({ 'docs/ops/a.md': page, ...allowance({ 'docs/ops/a.md': { session: 1 } }) });
    const fresh = makeRepo({ 'docs/ops/a.md': page, 'README.md': `# X\n\n${SESSION}\n` });
    // Act
    const lowered = lowerAllowance(root);
    // Assert
    expect(lowered).toEqual({ written: true, rises: [] });
    expect(JSON.parse(readFileSync(join(root, ALLOWANCE_FILE), 'utf8'))).toEqual({
      'docs/ops/a.md': { session: 2 },
    });
    expect(lowerAllowance(raised)).toEqual({
      written: false,
      rises: [{ file: 'docs/ops/a.md', form: 'session', count: 2, allowed: 1, lines: [3, 3] }],
    });
    expect(lowerAllowance(fresh).rises).toEqual([
      { file: 'README.md', form: 'session', count: 1, allowed: 0, lines: [3] },
    ]);
    writeFileSync(join(fresh, 'README.md'), '# X\n');
    expect(lowerAllowance(fresh).written).toBe(true);
    expect(JSON.parse(readFileSync(join(fresh, ALLOWANCE_FILE), 'utf8'))).toEqual({
      'docs/ops/a.md': { session: 2 },
    });
  });
});

// WHY: each test below reads the comments of every source file in the repository, which takes seconds, so each
// is given a minute instead of Vitest's default five seconds.
describe('[DOC-015] the real repository', () => {
  const root = fileURLToPath(new URL('../../../', import.meta.url));

  it('[DOC-015] the entry pages a first-time reader opens hold no build history', () => {
    const found = historyCounts(root);
    expect(ENTRY_PAGES.filter((page) => found.has(page)).map((page) => [page, found.get(page)])).toEqual([]);
  }, 60_000);

  it('[DOC-016] every other file is within its allowance, and no allowance is left too high', () => {
    expect(check(root)).toEqual([]);
  }, 60_000);
});
