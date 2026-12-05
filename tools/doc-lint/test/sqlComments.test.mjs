/**
 * Tests of the SQL reader (PostgreSQL): `--` comments and nested block comments are prose, while strings, escape
 * strings, quoted identifiers and dollar-quoted bodies hold no comment. A block comment between two strings in single
 * quotes is code, since it stops PostgreSQL joining them. The code is kept byte for byte, and a text the scanner
 * cannot read for certain is one piece.
 *
 * Spec: DOC-016
 */
import { describe, expect, it } from 'vitest';
import { codeTokensOf, commentsOf } from '../lib/sourceComments.mjs';

const PATH = 'apps/server/prisma/roles/02-grants.sql';
const GRANTS = [
  '-- 02-grants: what each role may do.',
  '/* A block comment /* with one nested */ that ends here. */',
  'GRANT SELECT ON "Learner" TO hvli_analytics; -- read only',
  'DO $$',
  'BEGIN',
  '  -- inside the body, which PostgreSQL reads as a string',
  "  RAISE NOTICE 'done -- not a comment';",
  'END',
  '$$;',
  "SELECT E'it\\'s -- not a comment', 'it''s /* not one */', $body$ -- kept $body$;",
  '',
].join('\n');

/** Whether two texts of an SQL file reduce to the same code. */
const same = (before, after) =>
  JSON.stringify(codeTokensOf(PATH, before)) === JSON.stringify(codeTokensOf(PATH, after));

describe('[DOC-016] SQL files', () => {
  it('[DOC-016] -- comments and nested block comments may be reworded, added or removed', () => {
    // Arrange
    const changes = [
      ['what each role may do.', 'the privileges of each role,\n-- granted after every migration.'],
      ['with one nested */ that ends', 'with /* two */ nested */ that ends'],
      ['-- read only', '-- for reading only'],
      [' -- read only', ''],
    ];
    // Act
    const failing = changes.filter(([from, to]) => !same(GRANTS, GRANTS.replace(from, to)));
    // Assert
    expect(failing).toEqual([]);
  });

  it('[DOC-016] strings, escape strings, identifiers and dollar-quoted bodies hold no comment', () => {
    // Arrange
    const changes = [
      ['-- inside the body', '-- in the body'],
      ["'done -- not a comment'", "'done -- not one'"],
      ["it\\'s -- not a comment", "it\\'s -- not one"],
      ["'it''s /* not one */'", "'it''s /* not two */'"],
      ['$body$ -- kept $body$', '$body$ -- changed $body$'],
      ['"Learner"', '"Learner -- x"'],
    ];
    // Act
    const passing = changes.filter(([from, to]) => same(GRANTS, GRANTS.replace(from, to)));
    // Assert
    expect(passing).toEqual([]);
  });

  it('[DOC-016] the code is kept byte for byte: a space inside a line is code', () => {
    expect(same(GRANTS, GRANTS.replace('GRANT SELECT', 'GRANT  SELECT'))).toBe(false);
    expect(same(GRANTS, GRANTS.replace("  RAISE NOTICE 'done", "    RAISE NOTICE 'done"))).toBe(false);
  });

  it('[DOC-016] an unclosed string, identifier, block comment or dollar quote makes the text one piece', () => {
    // Arrange
    const unclosed = [
      "SELECT 'open;\n-- a\n",
      'SELECT "open;\n-- a\n',
      '/* open /* */\nSELECT 1;\n',
      'DO $x$ BEGIN\n',
    ];
    // Act
    const views = unclosed.map((text) => codeTokensOf(PATH, text));
    // Assert
    expect(views).toEqual(unclosed.map((text) => [text]));
  });

  it('[DOC-016] a string that continues an escape string makes the text one piece', () => {
    // WHY: PostgreSQL reads the continued string with the escape string's backslashes, so a \' there is a quote.
    const text = "SELECT E'x'\n'\\' -- y '\n;\n";
    expect(codeTokensOf(PATH, text)).toEqual([text]);
    expect(same(text, text.replace('-- y', '-- z'))).toBe(false);
  });

  it('[DOC-016] a psql command and the data rows of COPY FROM STDIN make the text one piece', () => {
    // Arrange: psql runs a backslash command to the end of its line and sends the rows up to \. as they are.
    const texts = [
      '\\echo ready -- one\nSELECT 1;\n',
      '  \\set greeting hello--one\n',
      'SELECT 1; \\echo ready -- one\n',
      'COPY t (a) FROM stdin;\n-- first row\n\\.\n',
      'COPY t FROM /* the rows below */ STDIN WITH (FORMAT text);\n-- first row\n',
    ];
    // Act
    const views = texts.map((text) => codeTokensOf(PATH, text));
    // Assert
    expect(views).toEqual(texts.map((text) => [text]));
    expect(codeTokensOf(PATH, "SELECT E'\\\\', $$\\$$, 'a\\b' FROM t; -- \\echo\n")).not.toHaveLength(1);
  });

  it('[DOC-016] standard_conforming_strings in code, or \\ before a quote in a plain string, makes it one piece', () => {
    // Arrange: with the setting off PostgreSQL reads \' in a plain string as a quote, so the string runs on.
    const texts = [
      'SET standard_conforming_strings = off;\nSELECT 1; -- one\n',
      "SELECT set_config('Standard_Conforming_Strings', 'off', false); -- one\n",
      "SELECT 'a\\' -- one\n'; -- it'\n",
      "SELECT N'a\\', 'b';\n",
    ];
    // Act
    const views = texts.map((text) => codeTokensOf(PATH, text));
    // Assert
    expect(views).toEqual(texts.map((text) => [text]));
    expect(codeTokensOf(PATH, "SELECT E'a\\'', 'b\\c'; -- standard_conforming_strings\n")).not.toHaveLength(
      1,
    );
  });

  it('[DOC-016] a block comment between two strings in single quotes is code, since it stops their join', () => {
    // Arrange: PostgreSQL joins 'a' and 'b' over a line break and -- comments, but not over a block comment.
    const changes = [
      ["SELECT 'a' /* c */\n'b';\n", "SELECT 'a'\n'b';\n"],
      ["SELECT 'a' -- c\n'b';\n", "SELECT 'a' /* c */\n'b';\n"],
      ["SELECT E'a'\n/* c */ 'b';\n", "SELECT E'a'\n'b';\n"],
      ["SELECT 'a'/*\n*/'b';\n", "SELECT 'a'\n'b';\n"],
    ];
    const free = [
      ["SELECT 'a' -- c\n'b';\n", "SELECT 'a' -- note\n'b';\n"],
      ["SELECT /* c */ 'a',\n'b';\n", "SELECT 'a',\n'b';\n"],
      ['SELECT $$a$$ /* c */\n$$b$$;\n', 'SELECT $$a$$\n$$b$$;\n'],
    ];
    // Act
    const passing = changes.filter(([before, after]) => same(before, after));
    const failing = free.filter(([before, after]) => !same(before, after));
    // Assert
    expect(passing).toEqual([]);
    expect(failing).toEqual([]);
  });

  it('[DOC-016] the history check reads the comments: each -- paragraph and block comment is one entry', () => {
    const entries = commentsOf(PATH, GRANTS).map(({ line, text }) => [line, text.slice(0, 12)]);
    expect(entries).toEqual([
      [1, '-- 02-grants'],
      [2, '/* A block c'],
      [3, '-- read only'],
    ]);
  });
});
