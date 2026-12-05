/**
 * Tests of what the build-history check reports besides counts (D-206): an allowance list that is not valid JSON, the
 * entry pages pinned and one that no longer exists, a private claude.ai link in a Markdown document, the cut-off of
 * the list of lines a problem names, and the same words from the command that lowers the list.
 *
 * Spec: DOC-015, DOC-016
 */
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';
import { ALLOWANCE_FILE } from '../lib/buildHistoryAllowance.mjs';
import { ENTRY_PAGES, historyFiles } from '../lib/buildHistoryScan.mjs';
import { checkHistory, makeHistoryRepo, OVER } from './buildHistoryRepo.mjs';
import { removeTempRepos } from './tempRepo.mjs';

afterAll(removeTempRepos);

const TOOL = fileURLToPath(new URL('..', import.meta.url));
// WHY: the check reads this file too, so the samples of history are put together here and never written out whole.
const STEP = ['step', '62'].join(' ');
const LINK = `https://${'claude' + '.ai/'}${'artifact/'}abc`;
const CONFLICT = [
  '{',
  '  "docs/ops/a.md": {',
  '<<<<<<< HEAD',
  '    "step": 1',
  '=======',
  '    "step": 0',
  '>>>>>>> b',
];

/** Runs one of the tool's commands on a tree and gives its exit code and its lines of errors. */
function run(script, root, ...args) {
  const result = spawnSync(process.execPath, [`${TOOL}/${script}`, `--root=${root}`, ...args], {
    encoding: 'utf8',
  });
  return { status: result.status, errors: result.stderr.split('\n').filter((line) => line !== '') };
}

describe('[DOC-016] an allowance list that is not valid JSON', () => {
  it('[DOC-016] the check gives one problem that names the file, the line and the parse error', () => {
    const root = makeHistoryRepo({
      'docs/ops/a.md': `# A\n\n${STEP}\n`,
      [ALLOWANCE_FILE]: CONFLICT.join('\n'),
    });
    expect(checkHistory(root)).toEqual([
      expect.stringMatching(new RegExp(`^${ALLOWANCE_FILE}:3 is not valid JSON: .*\\(line 3 column 1\\)`)),
    ]);
  });

  it('[DOC-016] a list that is JSON but not an object of files is reported the same way', () => {
    const root = makeHistoryRepo({ [ALLOWANCE_FILE]: '[]\n' });
    expect(checkHistory(root)).toEqual([expect.stringMatching(new RegExp(`^${ALLOWANCE_FILE}:1 is not `))]);
  });

  it('[DOC-016] the command that lowers the list prints the same line as the check and exits 1', () => {
    // Arrange
    const root = makeHistoryRepo({ [ALLOWANCE_FILE]: CONFLICT.join('\n') });
    // Act
    const check = run('docLint.mjs', root, '--only=build-history');
    const lower = run('historyAllowance.mjs', root);
    // Assert
    expect(check.status).toBe(1);
    expect(lower).toEqual(check);
    expect(lower.errors).toEqual([
      expect.stringMatching(
        new RegExp(`^✗ ${ALLOWANCE_FILE}:3 \\[DOC-016 build-history\\] is not valid JSON`),
      ),
    ]);
  });
});

describe('[DOC-016] a count above its allowance, from the command that lowers the list', () => {
  it('[DOC-016] is told as the check tells it: the form in words and the lines it stands on', () => {
    // Arrange
    const root = makeHistoryRepo({
      'docs/ops/a.md': `# A\n\nAdded in ${STEP}.\n\nAnd again in ${STEP}.\n`,
      [ALLOWANCE_FILE]: '{ "docs/ops/a.md": { "step": 1 } }\n',
    });
    // Act
    const check = run('docLint.mjs', root, '--only=build-history');
    const lower = run('historyAllowance.mjs', root);
    // Assert
    expect(lower).toEqual(check);
    expect(lower.errors).toEqual([
      `✗ docs/ops/a.md:3 [DOC-016 build-history] has 2 build step numbers, its allowance is 1: write the reason in ` +
        'words instead (DOC-015, DOC-016); on lines 3, 5',
    ]);
  });
});

describe('[DOC-015] the entry pages', () => {
  it('[DOC-015] are exactly the six pages a first-time reader opens first', () => {
    expect(ENTRY_PAGES).toEqual([
      'README.md',
      'apps/server/README.md',
      'apps/web/README.md',
      'docs/assurance/README.md',
      'docs/handoff/README.md',
      'docs/handoff/meeting-brief.md',
    ]);
  });

  it('[DOC-015] an entry page that no longer exists is reported', () => {
    const root = makeHistoryRepo({});
    const renamed = makeHistoryRepo({ 'docs/handoff/meeting-brief.md': undefined });
    expect(checkHistory(root)).toEqual([]);
    expect(checkHistory(renamed)).toEqual([
      expect.stringMatching(/^docs\/handoff\/meeting-brief\.md:1 is an entry page and no longer exists/),
    ]);
  });

  it('[DOC-015] in the real repository every entry page exists and is read', () => {
    const root = fileURLToPath(new URL('../../../', import.meta.url));
    const { documents } = historyFiles(root);
    expect(ENTRY_PAGES.filter((page) => !documents.includes(page))).toEqual([]);
  });
});

describe('[DOC-015] a private claude.ai link in a Markdown document', () => {
  it('[DOC-015] counts in an entry page and in any other document, naming its line', () => {
    const root = makeHistoryRepo({
      'README.md': `# X\n\nThe plan: ${LINK}.\n`,
      'docs/ops/a.md': `# A\n${LINK}\n`,
    });
    const label = 'links to a claude.ai artifact, session, chat, share or project';
    expect(checkHistory(root)).toEqual([
      `README.md:3 has 1 ${label}, ${OVER}; on lines 3`,
      `docs/ops/a.md:2 has 1 ${label}, ${OVER}; on lines 2`,
    ]);
  });
});

describe('[DOC-016] the lines a problem names', () => {
  const page = (count) => `# A\n${Array.from({ length: count }, () => `Added in ${STEP}.`).join('\n')}\n`;

  it('[DOC-016] lists at most 12 lines and ends with … when there are more', () => {
    const root = makeHistoryRepo({ 'docs/ops/a.md': page(13) });
    const shown = Array.from({ length: 12 }, (_, i) => i + 2).join(', ');
    expect(checkHistory(root)).toEqual([
      `docs/ops/a.md:2 has 13 build step numbers, ${OVER}; on lines ${shown}, …`,
    ]);
  });

  it('[DOC-016] lists all of 12 lines without …', () => {
    const root = makeHistoryRepo({ 'docs/ops/a.md': page(12) });
    const shown = Array.from({ length: 12 }, (_, i) => i + 2).join(', ');
    expect(checkHistory(root)).toEqual([
      `docs/ops/a.md:2 has 12 build step numbers, ${OVER}; on lines ${shown}`,
    ]);
  });

  it('[DOC-016] names a line once, however many matches stand on it', () => {
    // Arrange
    const crowded = Array.from({ length: 14 }, () => `${STEP}.`).join(' ');
    const root = makeHistoryRepo({
      'docs/ops/a.md': `# A\n\n${crowded}\n\nAdded in ${STEP}.\n`,
      [ALLOWANCE_FILE]: '{ "docs/ops/a.md": { "step": 1 } }\n',
    });
    // Act
    const check = run('docLint.mjs', root, '--only=build-history');
    const lower = run('historyAllowance.mjs', root);
    // Assert
    expect(lower).toEqual(check);
    expect(check.errors).toEqual([
      `✗ docs/ops/a.md:3 [DOC-016 build-history] has 15 build step numbers, its allowance is 1: write the reason ` +
        'in words instead (DOC-015, DOC-016); on lines 3, 5',
    ]);
  });
});
