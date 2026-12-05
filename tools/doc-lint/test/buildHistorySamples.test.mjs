/**
 * Tests of what the build-history check treats as a sample rather than prose (D-206): a fenced code block only when
 * its info string names a programming, shell or data language, and a span in double quotes, curly quotes or
 * guillemets only in the files that describe the check itself, while a backtick code span is a sample everywhere.
 *
 * Spec: DOC-015, DOC-016
 */
import { afterAll, describe, expect, it } from 'vitest';
import { historyIn } from '../lib/buildHistoryForms.mjs';
import { checkHistory, makeHistoryRepo, OVER } from './buildHistoryRepo.mjs';
import { removeTempRepos } from './tempRepo.mjs';

afterAll(removeTempRepos);

const words = (text, kind, options) => historyIn(text, kind, options).map((m) => `${m.form}:${m.text}`);
// WHY: the check reads this file too, so the samples of history are put together here and never written out whole.
const SESSION = ['Session', '6'].join(' ');
const PULL = ['PR', '#70'].join(' ');
const block = (tag) => `\`\`\`${tag}\nSee ${PULL}; built in ${SESSION}.\n\`\`\`\n`;

describe('[DOC-015] a fenced code block', () => {
  it.each(['', 'text', 'txt', 'plain', 'md', 'markdown', 'TEXT'])(
    '[DOC-015] tagged %j is prose and is read',
    (tag) => {
      expect(words(block(tag), 'document')).toEqual([`pull-request:${PULL}`, `session:${SESSION}`]);
    },
  );

  it.each(['~~~text\nSee PR #70.\n~~~\n', '````\nSee PR #70.\n````\n'])(
    '[DOC-015] %j is read too',
    (text) => {
      expect(words(text, 'document')).toEqual(['pull-request:PR #70']);
    },
  );

  it.each([
    'ts',
    'tsx',
    'js',
    'mjs',
    'json',
    'jsonc',
    'yaml',
    'yml',
    'sh',
    'bash',
    'shell',
    'console',
    'sql',
    'css',
  ])('[DOC-015] tagged %j is a sample', (tag) => {
    expect(words(block(tag), 'document')).toEqual([]);
  });

  it.each([
    'html',
    'xml',
    'prisma',
    'dockerfile',
    'ini',
    'toml',
    'diff',
    'mermaid',
    'jsonl',
    'ts title="a.ts"',
    'Bash',
  ])('[DOC-015] tagged %j is a sample as well', (tag) => {
    expect(words(block(tag), 'document')).toEqual([]);
  });

  it('[DOC-016] an untagged fence in a source comment is read; a tagged one is a sample', () => {
    const comment = (tag) => `/**\n * @example\n * \`\`\`${tag}\n * ${SESSION} built it\n * \`\`\`\n */`;
    expect(words(comment(''), 'comment')).toEqual([`session:${SESSION}`]);
    expect(words(comment('ts'), 'comment')).toEqual([]);
  });
});

describe('[DOC-015] a quoted span', () => {
  it.each([
    [`a sample "${SESSION}" in quotes`],
    [`a sample «${SESSION}» in guillemets`],
    [`a sample “${SESSION}” in curly quotes`],
  ])('[DOC-015] is read in %j', (text) => {
    expect(words(text, 'document')).toEqual([`session:${SESSION}`]);
    expect(words(text, 'document', { quotedSamples: true })).toEqual([]);
  });

  it('[DOC-015] a backtick code span is a sample in every file', () => {
    expect(words(`a sample \`${SESSION}\` in code`, 'document')).toEqual([]);
  });

  it('[DOC-016] a quote that names an entry of the build log is read where quotes are samples', () => {
    expect(words(`the log «${SESSION} gate»`, 'document', { quotedSamples: true })).toEqual([]);
    expect(words('the log «S6 gate»', 'document', { quotedSamples: true })).toEqual(['session:S6']);
  });
});

describe('[DOC-015] the files where a quoted span is a sample', () => {
  const quoted = `# Rules\n\nA form such as "${SESSION}" counts.\n`;
  const comment = `/**\n * x — y.\n * Why: a form such as "${SESSION}" counts.\n */\nexport const x = 1;\n`;

  it('[DOC-015] the files that describe the check itself treat a quote as a sample', () => {
    // Arrange
    const root = makeHistoryRepo({
      'docs/DOCUMENTATION-STANDARD.md': quoted,
      'CLAUDE.md': quoted,
      'tools/doc-lint/README.md': quoted,
      '.claude/skills/hvl-step/SKILL.md': quoted,
      'tools/doc-lint/lib/buildHistoryX.mjs': comment,
      'tools/doc-lint/checks/buildHistory.mjs': comment,
      'tools/doc-lint/historyAllowance.mjs': comment,
      'tools/doc-lint/test/buildHistoryX.test.mjs': comment,
    });
    // Act
    const found = checkHistory(root);
    // Assert
    expect(found).toEqual([]);
  });

  it('[DOC-015] every other file reads it', () => {
    const root = makeHistoryRepo({ 'docs/ops/a.md': quoted, 'tools/doc-lint/lib/repoX.mjs': comment });
    expect(checkHistory(root)).toEqual([
      `docs/ops/a.md:3 has 1 build session labels, ${OVER}; on lines 3`,
      `tools/doc-lint/lib/repoX.mjs:3 has 1 build session labels, ${OVER}; on lines 3`,
    ]);
  });
});
