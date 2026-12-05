/**
 * Tests of the allowance list of the buildHistory check (D-206): a count above or below its allowance, a file not on
 * the list, an entry page, a file that is gone, the list lowered to today's counts, and the file's written form.
 *
 * Spec: DOC-016
 */
import { join } from 'node:path';
import { format, resolveConfig } from 'prettier';
import { describe, expect, it } from 'vitest';
import { allowanceProblems, formatAllowance, loweredAllowance } from '../lib/buildHistoryAllowance.mjs';
import { FORMS } from '../lib/buildHistoryForms.mjs';

const ROOT = join(import.meta.dirname, '..', '..', '..');
const LIST = 'tools/doc-lint/build-history-allowance.json';
const label = (id) => FORMS.find((form) => form.id === id).label;
const everyFile = { cleanFiles: ['README.md'], exists: () => true };
const counts = (entries) => new Map(Object.entries(entries));

describe('[DOC-016] the allowance list', () => {
  it('[DOC-016] counts within their allowance give no problem', () => {
    const today = counts({ 'apps/a.ts': { session: 2, step: 1 } });
    expect(allowanceProblems(today, { 'apps/a.ts': { session: 2, step: 1 } }, everyFile)).toEqual([]);
  });

  it('[DOC-016] a count above its allowance asks for the reason in words', () => {
    const today = counts({ 'apps/a.ts': { session: 3 } });
    expect(allowanceProblems(today, { 'apps/a.ts': { session: 2 } }, everyFile)).toEqual([
      {
        file: 'apps/a.ts',
        line: 1,
        message: `has 3 ${label('session')}, its allowance is 2: write the reason in words instead (DOC-015, DOC-016)`,
      },
    ]);
  });

  it('[DOC-016] a file that is not on the list has an allowance of 0', () => {
    const problems = allowanceProblems(counts({ 'docs/x.md': { owner: 1 } }), {}, everyFile);
    expect(problems.map((problem) => problem.message)).toEqual([
      `has 1 ${label('owner')}, its allowance is 0: write the reason in words instead (DOC-015, DOC-016)`,
    ]);
  });

  it('[DOC-016] a count below its allowance asks for the list to be lowered, also when it is 0', () => {
    // Arrange
    const today = counts({ 'apps/a.ts': { step: 1 } });
    const allowance = { 'apps/a.ts': { step: 3, date: 2 } };
    // Act
    const messages = allowanceProblems(today, allowance, everyFile).map((problem) => problem.message);
    // Assert
    const lower = `: lower it in ${LIST} (npm run doc:history-allowance)`;
    expect(messages).toEqual([
      `has 1 ${label('step')}, fewer than its allowance 3${lower}`,
      `has 0 ${label('date')}, fewer than its allowance 2${lower}`,
    ]);
  });

  it('[DOC-016] an entry page may not be on the list and is held to no history at all', () => {
    // Arrange
    const today = counts({ 'README.md': { step: 2 } });
    const allowance = { 'README.md': { step: 2 } };
    // Act
    const problems = allowanceProblems(today, allowance, everyFile);
    // Assert
    expect(problems).toEqual([
      { file: 'README.md', line: 1, message: 'is an entry page and may not have an allowance' },
      {
        file: 'README.md',
        line: 1,
        message: `has 2 ${label('step')}, its allowance is 0: write the reason in words instead (DOC-015, DOC-016)`,
      },
    ]);
  });

  it('[DOC-016] a listed file that no longer exists is to be taken off the list', () => {
    const exists = (file) => file !== 'apps/gone.ts';
    const problems = allowanceProblems(
      counts({}),
      { 'apps/gone.ts': { step: 4 } },
      { cleanFiles: [], exists },
    );
    expect(problems).toEqual([
      { file: 'apps/gone.ts', line: 1, message: 'no longer exists: remove it from the allowance' },
    ]);
  });

  it.each(FORMS.map((form) => [form.id]))('[DOC-016] the message for %s uses its label', (id) => {
    const [problem] = allowanceProblems(counts({ 'apps/a.ts': { [id]: 1 } }), {}, everyFile);
    expect(problem.message).toContain(`has 1 ${label(id)},`);
  });
});

describe('[DOC-016] lowering the allowance list', () => {
  it('[DOC-016] every count is lowered to today, and what is left at 0 is dropped', () => {
    // Arrange
    const today = counts({ 'apps/a.ts': { session: 1, step: 2 }, 'apps/b.ts': { owner: 1 } });
    const allowance = {
      'apps/a.ts': { session: 3, step: 2, date: 1 },
      'apps/b.ts': { owner: 1 },
      'apps/c.ts': { step: 1 },
      'apps/gone.ts': { date: 5 },
    };
    // Act
    const result = loweredAllowance(today, allowance);
    // Assert
    expect(result).toEqual({
      allowance: { 'apps/a.ts': { session: 1, step: 2 }, 'apps/b.ts': { owner: 1 } },
      rises: [],
    });
  });

  it('[DOC-016] a count above its allowance is a rise, and a file not on the list has 0', () => {
    const today = counts({ 'apps/a.ts': { session: 4 }, 'apps/new.ts': { step: 1 } });
    const result = loweredAllowance(today, { 'apps/a.ts': { session: 3 } });
    expect(result.rises).toEqual([
      { file: 'apps/a.ts', form: 'session', count: 4, allowed: 3 },
      { file: 'apps/new.ts', form: 'step', count: 1, allowed: 0 },
    ]);
  });

  it('[DOC-016] with no list yet, every count of today becomes the allowance', () => {
    const today = counts({ 'apps/a.ts': { session: 4, step: 0 }, 'apps/b.ts': {} });
    expect(loweredAllowance(today, null)).toEqual({ allowance: { 'apps/a.ts': { session: 4 } }, rises: [] });
  });

  it.each([null, { 'README.md': { step: 2 }, 'apps/a.ts': { session: 1 } }])(
    '[DOC-016] an entry page is never written to the list, and its count is a rise (list %j)',
    (allowance) => {
      const today = counts({ 'README.md': { step: 2 }, 'apps/a.ts': { session: 1 } });
      expect(loweredAllowance(today, allowance, { cleanFiles: ['README.md'] })).toEqual({
        allowance: { 'apps/a.ts': { session: 1 } },
        rises: [{ file: 'README.md', form: 'step', count: 2, allowed: 0 }],
      });
    },
  );
});

describe('[DOC-016] the allowance file', () => {
  it('[DOC-016] files and forms are sorted, indented by two spaces, with a newline at the end', () => {
    // Arrange
    const allowance = { 'tools/b.mjs': { step: 1, date: 2 }, 'apps/a.ts': { session: 3 } };
    // Act
    const text = formatAllowance(allowance);
    // Assert
    expect(text).toBe(
      '{\n  "apps/a.ts": {\n    "session": 3\n  },\n  "tools/b.mjs": {\n    "date": 2,\n    "step": 1\n  }\n}\n',
    );
    expect(JSON.parse(text)).toEqual(allowance);
  });

  it('[DOC-016] prettier leaves the written file unchanged', async () => {
    const text = formatAllowance({ 'apps/a.ts': { session: 3 }, 'docs/x.md': { owner: 1, step: 12 } });
    const options = await resolveConfig(join(ROOT, LIST));
    expect(await format(text, { ...options, filepath: join(ROOT, LIST) })).toBe(text);
    expect(formatAllowance({})).toBe('{}\n');
  });
});
