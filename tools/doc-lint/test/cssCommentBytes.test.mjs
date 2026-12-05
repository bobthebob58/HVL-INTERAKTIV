/**
 * Tests of the bytes of a style sheet that a removed comment leaves as they were: a space or tab escaped by a
 * backslash, which belongs to a name, and the start of a file whose first rule is `@charset`.
 *
 * Spec: DOC-016
 */
import { describe, expect, it } from 'vitest';
import { codeTokensOf } from '../lib/sourceComments.mjs';

/** Whether two style sheets reduce to the same code. */
const same = (before, after) =>
  JSON.stringify(codeTokensOf('a.css', before)) === JSON.stringify(codeTokensOf('a.css', after));

describe('[DOC-016] an escaped space beside a CSS comment', () => {
  it('[DOC-016] a space or tab after an odd run of backslashes is part of a name, not layout', () => {
    // Arrange: `.card\ ` names the class «card » and the space after it is the descendant combinator
    const pairs = [
      ['.card\\ /* old name */ .title {}\n', '.card\\ .title {}\n'],
      ['.card\\ /* old name */\n.title {}\n', '.card\\\n.title {}\n'],
      ['.card\\\t/* old name */ .title {}\n', '.card\\ .title {}\n'],
      ['.a\\\\\\ /* x */ .b {}\n', '.a\\\\\\ .b {}\n'],
    ];
    // Act
    const passing = pairs.filter(([before, after]) => same(before, after));
    // Assert
    expect(passing).toEqual([]);
  });

  it('[DOC-016] a space after an even run of backslashes, or after an escaped space, is layout', () => {
    expect(same('.a\\\\ /* x */ .b {}\n', '.a\\\\ .b {}\n')).toBe(true);
    expect(same('.card\\  /* x */ .title {}\n', '.card\\  .title {}\n')).toBe(true);
    expect(same('.card\\ .title { color: red; } /* old */\n', '.card\\ .title { color: red; }\n')).toBe(true);
  });
});

describe('[DOC-016] a style sheet whose first rule is @charset', () => {
  it('[DOC-016] a comment or a blank line added before @charset, or removed there, changes the code', () => {
    // Arrange: CSS honours `@charset` only as the very first bytes of the file
    const sheet = '@charset "utf-8";\n.a { color: red; }\n';
    const others = [`/* A note. */\n${sheet}`, `/* A note. */${sheet}`, `\n${sheet}`];
    // Act
    const passing = others.filter((other) => same(sheet, other));
    // Assert
    expect(passing).toEqual([]);
  });

  it('[DOC-016] the comments after @charset may change as anywhere else', () => {
    const sheet = '@charset "utf-8";\n/* A note. */\n.a { color: red; }\n';
    expect(same(sheet, sheet.replace('A note.', 'A longer note.'))).toBe(true);
    expect(same(sheet, sheet.replace('/* A note. */\n', ''))).toBe(true);
  });
});
