/**
 * Tests of the edges of the comment reader for shell scripts, YAML and Dockerfiles: the keys beside a block scalar
 * in a list item, an apostrophe written twice in YAML, a `#` inside a shell expansion or right after an operator,
 * and the line breaks that end a command, with the comment line that ends a continued shell command.
 *
 * Spec: DOC-016
 */
import { describe, expect, it } from 'vitest';
import { codeTokensOf, commentsOf } from '../lib/sourceComments.mjs';

/** A comment entry as `commentsOf` gives it; `code` for one the proof keeps as code. */
const entry = (line, text, code = false) => ({ line, text, directive: false, code });
/** Whether two texts of one kind reduce to the same code. */
const sameCode = (path, before, after) =>
  JSON.stringify(codeTokensOf(path, before)) === JSON.stringify(codeTokensOf(path, after));

describe('[DOC-016] YAML', () => {
  const workflow = [
    'jobs:',
    '  test:',
    '    steps:',
    '      - run: |',
    '          npm test',
    '        shell: bash # the default shell on Linux',
    '        env:',
    '          # The token the step needs.',
    '          TOKEN: x',
    '      - name: next # a comment',
  ].join('\n');

  it('[DOC-016] the keys beside `- run: |` end its block: their comments are found', () => {
    // Act
    const comments = commentsOf('.github/workflows/ci.yml', workflow);
    const reworded = workflow.replace('# the default shell on Linux', '# bash, as on the runner');
    // Assert
    expect(comments).toEqual([
      entry(6, '# the default shell on Linux'),
      entry(8, '# The token the step needs.'),
      entry(10, '# a comment'),
    ]);
    expect(sameCode('.github/workflows/ci.yml', workflow, reworded)).toBe(true);
  });

  it('[DOC-016] a block scalar that is the list item itself ends at the next item', () => {
    const items = ['notes:', '  - |', '    # a line of the text', '    more', '  - b # a comment'].join('\n');
    expect(commentsOf('a.yml', items)).toEqual([entry(5, '# a comment')]);
  });

  it('[DOC-016] two apostrophes in a single-quoted string stand for one and do not end it', () => {
    const text = "key: 'it''s # not a comment' # comment\n";
    expect(commentsOf('a.yaml', text)).toEqual([entry(1, '# comment')]);
  });
});

describe('[DOC-016] shell', () => {
  it('[DOC-016] a # inside ${…} or right after $(…) is code; a comment after code on its line is kept as code', () => {
    // Arrange: bash prints «a #b» for the first line, and «a-b» for the second
    const script = [
      'echo ${x:-a #b} # one',
      'echo ${x//;#/-}',
      'echo $(echo a)#b',
      'echo a;# read as code',
    ].join('\n');
    // Act and assert
    expect(commentsOf('deploy/a.sh', script)).toEqual([
      entry(1, '# one', true),
      entry(4, '# read as code', true),
    ]);
    expect(codeTokensOf('deploy/a.sh', script)).toContain('#b}');
  });

  it('[DOC-016] a comment line inside a continued command ends the command, so it is kept as code', () => {
    // Arrange
    const before = 'docker run \\\n  # the image\n  node:24\n';
    const after = 'docker run \\\n  node:24\n';
    // Act and assert
    expect(sameCode('deploy/run.sh', before, after)).toBe(false);
    expect(sameCode('deploy/run.sh', before, 'docker run \\\n  # which image\n  node:24\n')).toBe(false);
  });

  it('[DOC-016] two commands joined on one line change the code; a comment line between them does not', () => {
    // Arrange
    const before = 'rm -rf build\n# then report\necho done\n';
    // Act and assert
    expect(sameCode('deploy/clean.sh', before, 'rm -rf build\necho done\n')).toBe(true);
    expect(sameCode('deploy/clean.sh', before, 'rm -rf build echo done\n')).toBe(false);
  });
});

describe('[DOC-016] Dockerfile', () => {
  it('[DOC-016] a comment line inside a continued Docker instruction is kept as code; a joined line changes it', () => {
    // Arrange
    const before = 'FROM node:24\nRUN apt-get install \\\n  # the compiler\n  gcc\n';
    // Act and assert
    expect(sameCode('deploy/Dockerfile', before, 'FROM node:24\nRUN apt-get install \\\n  gcc\n')).toBe(
      false,
    );
    expect(sameCode('deploy/Dockerfile', before, before.replace('node:24\nRUN', 'node:24 RUN'))).toBe(false);
  });
});
