/**
 * Tests of how the comment-only proof tool meets what git cannot give it: a file name that is not UTF-8, a failure
 * of git itself and a file whose bytes are not UTF-8 text each end in a line that starts with ✗ and exit code 1,
 * never in a stack trace or a pass. A base that git cannot resolve is a wrong argument, which exits 2 with the usage
 * whatever code git exits with. Two names that are not UTF-8 never print the same. A limit stays: a UTF-8 name that
 * holds the text \xff prints like a name that is not UTF-8 with the byte ff, and only the words of the refusal, which
 * say that the name is not UTF-8, tell the two apart. A file whose name git could read as a commit is compared like
 * any other.
 *
 * Spec: DOC-016
 */
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { main } from '../commentOnly.mjs';
import { shownName } from '../lib/gitRun.mjs';
import { commit, git, removeCommentOnlyRepos, repository, write } from './commentOnlyRepo.mjs';

afterAll(removeCommentOnlyRepos);

const USAGE = 'usage: npm run check:comment-only -- --base <commit> [--allow <path>]...';

/** Runs the command and gives its exit code and the lines it printed. */
function run(root, ...args) {
  const lines = [];
  const code = main(args, root, (line) => lines.push(line));
  return { code, lines };
}

/** A path made of bytes, for a file name that is not UTF-8. */
const bytePath = (root, ...parts) =>
  Buffer.concat([Buffer.from(`${root}/`), ...parts.map((part) => Buffer.from(part, 'latin1'))]);

describe('[DOC-016] the comment-only proof meets what git cannot give it', () => {
  it('[DOC-016] a file name that is not UTF-8 ends in one ✗ line and exit 1, not a stack trace', () => {
    // Arrange: src/lær.ts written with a Latin-1 æ, committed as the base, then its comment reworded
    const { root } = repository();
    writeFileSync(bytePath(root, 'src/l\xe6r.ts'), '// note\nexport const Y = 1;\n');
    const base = commit(root);
    writeFileSync(bytePath(root, 'src/l\xe6r.ts'), '// a reworded note\nexport const Y = 1;\n');
    commit(root);
    // Act
    const result = run(root, '--base', base);
    // Assert
    expect(result.code).toBe(1);
    expect(result.lines).toEqual([
      '✗ a file name git gives is not valid UTF-8 (src/l\\xe6r.ts): rename the file, then run the proof again',
    ]);
  });

  it('[DOC-016] a failure of git ends in one ✗ line that names the git command, and exit 1', () => {
    // Arrange: the base's copy of a changed file is missing from the repository's objects
    const { root, base } = repository();
    const blob = git(root, 'rev-parse', `${base}:src/page.css`);
    rmSync(join(root, '.git/objects', blob.slice(0, 2), blob.slice(2)));
    writeFileSync(join(root, 'src/page.css'), '/* The page, reworded. */\n.page { color: black; }\n');
    commit(root);
    // Act
    const result = run(root, '--base', base);
    // Assert
    expect(result.code).toBe(1);
    expect(result.lines).toHaveLength(1);
    expect(result.lines[0]).toMatch(/^✗ git cat-file failed: /);
  });

  it('[DOC-016] a folder that is not a git repository is a failure of git (exit 1), not a wrong base (exit 2)', () => {
    const folder = mkdtempSync(join(tmpdir(), 'comment-only-none-'));
    const result = run(folder, '--base', 'main');
    rmSync(folder, { recursive: true, force: true });
    expect(result.code).toBe(1);
    expect(result.lines).toEqual([
      expect.stringMatching(/^✗ git rev-parse failed: fatal: not a git repository/),
    ]);
  });

  it.each(['HEAD@{99}', 'no-such-commit', 'HEAD@{-9}'])(
    '[DOC-016] --base %s names no commit: one ✗ line, the usage and exit 2, however git exits',
    (base) => {
      // git exits 1 for a name it does not know, and 128 without a word for a reflog entry past the end
      const { root } = repository();
      expect(run(root, '--base', base)).toEqual({
        code: 2,
        lines: [`✗ --base ${base} does not name a commit`, USAGE],
      });
    },
  );

  it.each([
    ['a\\xff\\x05a.ts', [0x61, 0xff, 0x05, 0x61, 0x2e, 0x74, 0x73], [0x61, 0xff, 0x5a, 0x2e, 0x74, 0x73]],
    ['a\\xff\\x0ab', [0x61, 0xff, 0x0a, 0x62], [0x61, 0xff, 0xab]],
    ['a\\\\xff\\xff', [0x61, 0x5c, 0x78, 0x66, 0x66, 0xff], [0x61, 0xff, 0xff]],
  ])(
    '[DOC-016] a name that is not UTF-8 prints as %s: two hex digits a byte, a backslash doubled, like no other',
    (shown, bytes, other) => {
      expect(shownName(Uint8Array.from(bytes))).toBe(shown);
      expect(shownName(Uint8Array.from(other))).not.toBe(shown);
    },
  );

  it('[DOC-016] a limit: a UTF-8 name with the text \\xff prints like a name that is not UTF-8 with the byte ff', () => {
    // The refusal of a name that is not UTF-8 says so in words; that is what tells the two apart.
    const text = shownName(Buffer.from(['a', 'xff.ts'].join('\\'), 'utf8'));
    expect(text).toBe(shownName(Uint8Array.from([0x61, 0xff, 0x2e, 0x74, 0x73])));
  });

  it('[DOC-016] a file named HEAD at the root is a file, not a second name for the last commit', () => {
    // WHY: without `--` after the two commits, git cannot tell the file HEAD from the commit HEAD and stops.
    const { root } = repository();
    write(root, 'HEAD', 'a note\n');
    const base = commit(root, 'HEAD');
    write(root, 'src/page.css', '/* The page every view shares. */\n.page { color: black; }\n');
    commit(root, 'src/page.css');
    expect(run(root, '--base', base)).toEqual({
      code: 0,
      lines: ['✓ comment-only: 1 source files compared, 0 documents changed'],
    });
  });

  it('[DOC-016] a source file whose bytes are not UTF-8 text is not proven to be comments only', () => {
    // Arrange: one Latin-1 byte in a string becomes another; read as UTF-8, both are the same replacement mark
    const { root } = repository();
    writeFileSync(join(root, 'src/text.ts'), Buffer.from("export const S = '\xe6';\n", 'latin1'));
    const base = commit(root);
    writeFileSync(join(root, 'src/text.ts'), Buffer.from("export const S = '\xf8';\n", 'latin1'));
    commit(root);
    // Act
    const result = run(root, '--base', base);
    // Assert
    expect(result).toEqual({
      code: 1,
      lines: ['✗ src/text.ts: not valid UTF-8 text: not proven to be comments only'],
    });
  });
});
