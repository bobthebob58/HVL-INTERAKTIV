/**
 * Tests of the bytes of a style sheet that a removed comment leaves as they were: a space or tab escaped by a
 * backslash or ending a hex escape, which belongs to a name, a punctuation character a backslash escapes, which is
 * part of a name too, and the start of a file whose first rule is `@charset` up to the end of that rule. A backslash
 * in YAML is literal, so there such a space is layout; a backslash in SQL code is a psql command, which makes the
 * reading unsure, so there the file is compared whole.
 *
 * Spec: DOC-016
 */
import { describe, expect, it } from 'vitest';
import { codeTokensOf } from '../lib/sourceComments.mjs';

/** Whether two texts of the file at a path reduce to the same code. */
const sameAt = (path, before, after) =>
  JSON.stringify(codeTokensOf(path, before)) === JSON.stringify(codeTokensOf(path, after));

/** Whether two style sheets reduce to the same code. */
const same = (before, after) => sameAt('a.css', before, after);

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

  it('[DOC-016] an escaped space before `.` or `#` ends the name, so a comment between leaves nothing', () => {
    expect(same('.card\\ /* x */.title {}\n', '.card\\ .title {}\n')).toBe(true);
    expect(same('.a\\31 /* x */#b {}\n', '.a\\31 #b {}\n')).toBe(true);
  });
});

describe('[DOC-016] an escaped punctuation character beside a CSS comment', () => {
  it('[DOC-016] a punctuation character after an odd run of backslashes is part of a name and ends no token', () => {
    // Arrange: `.md\:/* x */flex` is the class «md:» and the type selector `flex`; `.md\:flex` is one class
    const pairs = [...':,]>({;)[}'].map((mark) => [
      `.md\\${mark}/* breakpoint */flex {}\n`,
      `.md\\${mark}flex {}\n`,
    ]);
    pairs.push(['.a\\\\\\:/* x */b {}\n', '.a\\\\\\:b {}\n']);
    // Act
    const passing = pairs.filter(([before, after]) => same(before, after));
    // Assert
    expect(passing).toEqual([]);
  });

  it('[DOC-016] after an even run of backslashes a punctuation mark ends a token: the comment leaves nothing', () => {
    expect(same('.md\\\\:/* x */hover {}\n', '.md\\\\:hover {}\n')).toBe(true);
    expect(same('.md\\:/* x */.b {}\n', '.md\\:.b {}\n')).toBe(true);
    expect(same('.md\\:/* x */{}\n', '.md\\:{}\n')).toBe(true);
  });
});

describe('[DOC-016] a hex escape beside a CSS comment', () => {
  it('[DOC-016] the one space or tab that ends a hex escape is part of the escape, not layout', () => {
    // Arrange: CSS reads `\31 ` as the one character «1»; the space after that is the descendant combinator
    const pairs = [
      ['.a\\31 /* old name */ .b {}\n', '.a\\31 .b {}\n'],
      ['.a\\31 /* old name */\n.b {}\n', '.a\\31\n.b {}\n'],
      ['.a\\000031 /* x */ .b {}\n', '.a\\000031 .b {}\n'],
      ['.a\\31\t/* x */ .b {}\n', '.a\\31 .b {}\n'],
    ];
    // Act
    const passing = pairs.filter(([before, after]) => same(before, after));
    // Assert
    expect(passing).toEqual([]);
  });

  it('[DOC-016] a hex escape that a line break ends makes the file one piece: the break belongs to the escape', () => {
    // Arrange: after `\31` and a line break, a blank line or a comment line is what parts `.a1` from `.b`
    const pairs = [
      ['.a\\31\n/* x */\n.b {}\n', '.a\\31\n.b {}\n'],
      ['.a\\31\n\n.b {}\n', '.a\\31\n.b {}\n'],
      ['.a::after { content: "\\31\n/* x */"; }\n', '.a::after { content: "\\31\n"; }\n'],
    ];
    // Act
    const passing = pairs.filter(([before, after]) => same(before, after));
    // Assert
    expect(passing).toEqual([]);
    expect(codeTokensOf('a.css', pairs[1][1])).toEqual([pairs[1][1]]);
  });

  it('[DOC-016] a comment right after a hex escape makes the file one piece: removed, the space joins it', () => {
    // Arrange: `.a\31/* x */ .b` is `.a1 .b`, a descendant, while `.a\31 .b` is the one selector `.a1.b`
    const pairs = [
      ['.a\\31/* x */ .b {}\n', '.a\\31 .b {}\n'],
      ['#x\\ab/* x */  span {}\n', '#x\\ab span {}\n'],
    ];
    // Act
    const passing = pairs.filter(([before, after]) => same(before, after));
    // Assert
    expect(passing).toEqual([]);
  });

  it('[DOC-016] a space after seven hex digits is layout: an escape takes at most six', () => {
    expect(same('.a\\0000311 /* x */ .b {}\n', '.a\\0000311 .b {}\n')).toBe(true);
    expect(same('.a\\\\31 /* x */ .b {}\n', '.a\\\\31 .b {}\n')).toBe(true);
  });
});

describe('[DOC-016] a backslash outside CSS', () => {
  it('[DOC-016] in YAML a backslash is literal, so a space after it beside a removed comment is layout', () => {
    expect(sameAt('config/a.yaml', 'key: a\\ # A note.\nother: 1\n', 'key: a\\\nother: 1\n')).toBe(true);
  });

  it('[DOC-016] in SQL a backslash in code is read by psql, so the file is compared whole', () => {
    expect(sameAt('a.sql', 'SELECT 1 AS a\\ -- A note.\n;\n', 'SELECT 1 AS a\\\n;\n')).toBe(false);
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

  it('[DOC-016] a comment inside the @charset rule, before its `;`, changes the code', () => {
    // Arrange: CSS honours `@charset "…";` only byte for byte, so a comment inside it switches it off
    const sheet = '@charset "iso-8859-1";\n.a { color: red; }\n';
    const others = [sheet.replace(' "', ' /* x */ "'), sheet.replace('";', '"/* x */;')];
    // Act
    const passing = others.filter((other) => same(sheet, other));
    // Assert
    expect(passing).toEqual([]);
  });

  it('[DOC-016] the comments after @charset may change as anywhere else', () => {
    const sheet = '@charset "utf-8";\n/* A note. */\n.a { color: red; }\n';
    expect(same(sheet, sheet.replace('A note.', 'A longer note.'))).toBe(true);
    expect(same(sheet, sheet.replace('/* A note. */\n', ''))).toBe(true);
    expect(same('@charset "utf-8"; /* A note. */\n.a {}\n', '@charset "utf-8";\n.a {}\n')).toBe(true);
  });
});
