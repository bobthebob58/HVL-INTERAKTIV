/**
 * Tests of the YAML reader: the yaml package's lexer finds the comments, a value keeps its whitespace, and a text
 * whose data would change when its comments go is one piece.
 *
 * Spec: DOC-016
 */
import { describe, expect, it } from 'vitest';
import { viewOf } from '../lib/codeView.mjs';
import { codeTokensOf } from '../lib/sourceComments.mjs';

/** Whether two YAML files reduce to the same code. */
const same = (before, after) =>
  JSON.stringify(codeTokensOf('a.yml', before)) === JSON.stringify(codeTokensOf('a.yml', after));

describe('[DOC-016] a # inside a YAML value', () => {
  it('[DOC-016] a # in a quoted string over two lines is part of the value', () => {
    // Arrange
    const pairs = [
      ['a: ["one\n  #", "x"]\n', 'a: ["one\n  #", "x", "y"]\n'],
      [
        'text: "Første linje\n  sjå punkt # 2 for meir"\n',
        'text: "Første linje\n  sjå punkt # 3 for meir"\n',
      ],
      ["text: 'a\n  # b'\n", "text: 'a\n  # c'\n"],
    ];
    // Act
    const passing = pairs.filter(([before, after]) => same(before, after));
    // Assert
    expect(passing).toEqual([]);
  });

  it('[DOC-016] a block scalar keeps its spaces, its trailing spaces and its # lines, at the top level too', () => {
    // Arrange
    const pairs = [
      ['run: |\n  echo "a    b"\n', 'run: |\n  echo "a b"\n'],
      ['body: |\n  line one  \n  line two\n', 'body: |\n  line one\n  line two\n'],
      ['--- |\n  # not a comment 1\n  text\n', '--- |\n  # not a comment 2\n  text\n'],
    ];
    // Act
    const passing = pairs.filter(([before, after]) => same(before, after));
    // Assert
    expect(passing).toEqual([]);
  });

  it('[DOC-016] a run of spaces inside a plain value is code: the value is kept as written', () => {
    // WHY: a plain value keeps the spaces between its words, so `Ein  tittel` and `Ein tittel` are different data.
    expect(same('title: Ein  tittel # a note\n', 'title: Ein tittel # a note\n')).toBe(false);
    expect(same('- Ein  tittel\n- to\n', '- Ein tittel\n- to\n')).toBe(false);
  });
});

describe('[DOC-016] YAML comments', () => {
  const file = [
    '# The workflow.',
    '',
    'name: ci # trailing',
    'jobs:',
    '  test:',
    '    # The steps.',
    '    steps:',
    '      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1',
    '      - run: npm test',
    '',
  ].join('\n');

  it('[DOC-016] a comment may be reworded or removed, with the blank line beside it', () => {
    // Act
    const reworded = file
      .replace('# The workflow.', '# The checks on each change.')
      .replace('# trailing', '# a note');
    const removed = file
      .replace('# The workflow.\n\n', '')
      .replace(' # trailing', '')
      .replace('    # The steps.\n', '');
    // Assert
    expect(same(file, reworded)).toBe(true);
    expect(same(file, removed)).toBe(true);
  });

  it('[DOC-016] indentation, a pinned release and line endings are code', () => {
    const changed = [
      file.replace('    steps:', '  steps:'),
      file.replace('# v7.0.1', '# v7.0.2'),
      file.replaceAll('\n', '\r\n'),
    ];
    expect(changed.filter((text) => same(file, text))).toEqual([]);
  });
});

describe('[DOC-016] the YAML data check', () => {
  /** A YAML reading that takes out the text from `pos` to `end` as a comment, whether it is one or not. */
  const reading = (text, pos, end) => ({
    kind: { name: 'yaml' },
    text,
    reading: { comments: [], ranges: [], unsure: false },
    reach: [],
    comments: [{ pos, end, code: false }],
  });

  it('[DOC-016] a view that would lose data is no view, so the whole text is compared', () => {
    // WHY: the lexer finds no such comment in a real file; a reading made by hand reaches the check all the same.
    expect(viewOf(reading('a: 1\nb: 2\n', 5, 9))).toBeNull();
    expect(viewOf(reading('a: 1\n# b: 2\n', 5, 11))).not.toBeNull();
  });

  it('[DOC-016] a comment whose removal would change the parsed data makes the whole text one piece', () => {
    // WHY: the parser refuses a comment line inside a plain value over lines, and the text without it is `a: one two`.
    const text = 'a: one\n  # the second word\n  two\n';
    expect(codeTokensOf('a.yml', text)).toEqual([text]);
    expect(same(text, text.replace('the second word', 'the last word'))).toBe(false);
  });
});
