/**
 * Tests of what the comment-only proof tool takes from git: it compares the base with the last commit, whatever the
 * working tree or the index holds, refuses to run while a tracked file has changes that are not committed, and
 * leaves untracked files, a nested worktree among them, out of the comparison.
 *
 * Spec: DOC-016
 */
import { utimesSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { main } from '../commentOnly.mjs';
import { CODE, commit, git, removeCommentOnlyRepos, repository, write } from './commentOnlyRepo.mjs';

afterAll(removeCommentOnlyRepos);

const CODE_CHANGED = CODE.replace('1024', '2048');
const COMMENT_CHANGED = CODE.replace('// bytes', '// in bytes');
const DIFFERS = '✗ src/limit.ts: the code differs near line 4: «1024» became «2048»';

/** Runs the command and gives its exit code and the lines it printed. */
function run(root, ...args) {
  const lines = [];
  const code = main(args, root, (line) => lines.push(line));
  return { code, lines };
}

describe('[DOC-016] the comment-only proof compares the base with the last commit', () => {
  it('[DOC-016] a staged code change is refused before the commit and fails after it', () => {
    // Arrange: a code change staged, then the working tree put back to the base's code with a comment reworded
    const { root, base } = repository();
    write(root, 'src/limit.ts', CODE_CHANGED.replace('// bytes', '// in bytes'));
    git(root, 'add', 'src/limit.ts');
    write(root, 'src/limit.ts', COMMENT_CHANGED);
    // Act
    const staged = run(root, '--base', base);
    git(root, 'commit', '--quiet', '--no-verify', '--message', 'comment clean-up');
    const committedButDirty = run(root, '--base', base);
    git(root, 'checkout', '--quiet', '--', 'src/limit.ts');
    const committed = run(root, '--base', base);
    // Assert
    expect(staged.code).toBe(1);
    expect(staged.lines[0]).toMatch(/^✗ uncommitted changes in src\/limit\.ts: /);
    expect(committedButDirty.code).toBe(1);
    expect(committedButDirty.lines[0]).toMatch(/^✗ uncommitted changes in src\/limit\.ts: /);
    expect(committed).toEqual({ code: 1, lines: [DIFFERS] });
  });

  it.each([
    ['assume-unchanged', (root) => git(root, 'update-index', '--assume-unchanged', 'src/limit.ts')],
    ['skip-worktree', (root) => git(root, 'update-index', '--skip-worktree', 'src/limit.ts')],
  ])(
    '[DOC-016] a committed code change fails though the working tree, hidden by %s, holds the base',
    (_, hide) => {
      // Arrange
      const { root, base } = repository();
      write(root, 'src/limit.ts', CODE_CHANGED);
      commit(root);
      hide(root);
      write(root, 'src/limit.ts', CODE);
      // Act
      const result = run(root, '--base', base);
      // Assert
      expect(result).toEqual({ code: 1, lines: [DIFFERS] });
    },
  );

  it('[DOC-016] a committed code change fails though git status trusts a working tree with the old size and time', () => {
    // Arrange: git compares only size and time, and the base's text is written back with the committed time
    const { root, base } = repository();
    git(root, 'config', 'core.checkStat', 'minimal');
    git(root, 'config', 'core.trustctime', 'false');
    const path = join(root, 'src/limit.ts');
    write(root, 'src/limit.ts', CODE_CHANGED);
    utimesSync(path, 1_000_000_000, 1_000_000_000);
    commit(root);
    write(root, 'src/limit.ts', CODE);
    utimesSync(path, 1_000_000_000, 1_000_000_000);
    // Act
    const result = run(root, '--base', base);
    // Assert
    expect(git(root, 'status', '--porcelain')).toBe('');
    expect(result).toEqual({ code: 1, lines: [DIFFERS] });
  });

  it('[DOC-016] a moved submodule pointer fails, though .gitmodules and the settings tell git to ignore it', () => {
    // Arrange: a submodule pointer that git is told to ignore everywhere, then moved to another commit
    const { root } = repository();
    const [first, second] = ['1'.repeat(40), '2'.repeat(40)];
    write(
      root,
      '.gitmodules',
      '[submodule "vendor/lib"]\n\tpath = vendor/lib\n\turl = ./lib\n\tignore = all\n',
    );
    write(root, 'vendor/lib/.keep-folder', '');
    git(root, 'update-index', '--add', '--cacheinfo', `160000,${first},vendor/lib`);
    git(root, 'add', '.gitmodules');
    git(root, 'commit', '--quiet', '--no-verify', '--message', 'submodule');
    const base = git(root, 'rev-parse', 'HEAD');
    git(root, 'config', 'diff.ignoreSubmodules', 'all');
    git(root, 'update-index', '--cacheinfo', `160000,${second},vendor/lib`);
    git(root, 'commit', '--quiet', '--no-verify', '--message', 'move the submodule');
    // Act
    const result = run(root, '--base', base);
    // Assert
    expect(result).toEqual({
      code: 1,
      lines: ['✗ vendor/lib: a submodule pointer (mode 160000): not proven to be comments only'],
    });
  });

  it('[DOC-016] an added submodule pointer fails: it is no file whose comments can be compared', () => {
    // Arrange: the pointer is committed, and its folder stands in the working tree as a checkout would leave it
    const { root, base } = repository();
    write(root, 'vendor/lib/.keep-folder', '');
    git(root, 'update-index', '--add', '--cacheinfo', `160000,${'1'.repeat(40)},vendor/lib`);
    git(root, 'commit', '--quiet', '--no-verify', '--message', 'submodule pointer');
    // Act
    const result = run(root, '--base', base);
    // Assert
    expect(result).toEqual({
      code: 1,
      lines: ['✗ vendor/lib: a submodule pointer (mode 160000): not proven to be comments only'],
    });
  });

  it('[DOC-016] a staged rename is refused by its new name only, not by the name it came from', () => {
    const { root, base } = repository();
    git(root, 'mv', 'src/page.css', 'src/site.css');
    const result = run(root, '--base', base);
    expect(result.code).toBe(1);
    expect(result.lines).toEqual([
      expect.stringMatching(/^✗ uncommitted changes in src\/site\.css: the proof/),
    ]);
  });

  it('[DOC-016] nothing to compare is refused: the base is the last commit, or no file changed since it', () => {
    // Arrange: the proof run where HEAD is still the base, then after a commit that changes no file
    const { root, base } = repository();
    // Act
    const atBase = run(root, '--base', 'HEAD');
    git(root, 'commit', '--quiet', '--no-verify', '--allow-empty', '--message', 'nothing');
    const empty = run(root, '--base', base);
    // Assert
    for (const result of [atBase, empty]) {
      expect(result.code).toBe(1);
      expect(result.lines).toEqual([
        expect.stringMatching(/^✗ no file changed between --base .+ and HEAD: /),
      ]);
    }
  });

  it('[DOC-016] untracked files and a nested worktree are not part of the commit and are not listed', () => {
    // Arrange: a helper's worktree inside the checkout, an untracked note, and a comment change committed
    const { root, base } = repository();
    git(root, 'worktree', 'add', '--quiet', '.claude/worktrees/helper-1', '-b', 'helper-1');
    write(root, 'notes.txt', 'not committed\n');
    write(root, 'src/page.css', '/* The page every view shares. */\n.page { color: black; }\n');
    commit(root, 'src/page.css');
    // Act
    const result = run(root, '--base', base);
    // Assert
    expect(result).toEqual({
      code: 0,
      lines: ['✓ comment-only: 1 source files compared, 0 documents changed'],
    });
  });
});
