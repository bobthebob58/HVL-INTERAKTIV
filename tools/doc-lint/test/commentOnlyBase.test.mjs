/**
 * Tests of how the comment-only proof reads its base. A base that git names only with a warning is a wrong
 * argument: one ✗ line with git's warning, the usage and exit 2, since the commit git takes may not be the one meant.
 * A reflog date older than the reflog is the case that matters: git then takes the reflog's oldest entry, so in a
 * clone made after a change of code that change would be left out of the comparison. git's trace settings change
 * neither a pass nor how a base is judged.
 *
 * Spec: DOC-016
 */
import { afterEach, afterAll, describe, expect, it } from 'vitest';
import { main } from '../commentOnly.mjs';
import { cloneOf, commit, git, removeCommentOnlyRepos, repository, write } from './commentOnlyRepo.mjs';

afterAll(removeCommentOnlyRepos);

const USAGE = 'usage: npm run check:comment-only -- --base <commit> [--allow <path>]...';
const TRACE = process.env.GIT_TRACE;

afterEach(() => {
  if (TRACE === undefined) delete process.env.GIT_TRACE;
  else process.env.GIT_TRACE = TRACE;
});

/** Runs the command and gives its exit code and the lines it printed. */
function run(root, ...args) {
  const lines = [];
  const code = main(args, root, (line) => lines.push(line));
  return { code, lines };
}

/** A note reworded in the stylesheet of a repository, committed. */
function rewordNote(root) {
  write(root, 'src/page.css', '/* The page every view shares. */\n.page { color: black; }\n');
  return commit(root, 'src/page.css');
}

describe('[DOC-016] the comment-only proof reads its base', () => {
  it('[DOC-016] a reflog date older than the reflog is refused with git warning, not taken as its oldest entry', () => {
    // Arrange: a change of code after the base, then a clone, whose reflog starts at the clone, and a comment in it
    const { root } = repository();
    write(root, 'src/limit.ts', 'export const LIMIT = 2048;\n');
    commit(root, 'src/limit.ts');
    const clone = cloneOf(root);
    rewordNote(clone);
    const base = ['HEAD@{2', 'years', 'ago}'].join('.');
    // Act
    const result = run(clone, '--base', base);
    // Assert
    expect(result.code).toBe(2);
    expect(result.lines).toEqual([
      expect.stringMatching(
        /^✗ --base HEAD@\{2\.years\.ago\} is not certain, give the commit's hash; git warns: .*only goes back to/,
      ),
      USAGE,
    ]);
    expect(run(clone, '--base', 'HEAD~2').lines[0]).toMatch(/^✗ src\/limit\.ts: the code differs/);
  });

  it('[DOC-016] a name that is both a tag and a branch is refused with git warning; the full name is read', () => {
    // Arrange: the tag start names the base, the branch start the last commit
    const { root, base } = repository();
    git(root, 'tag', 'start', base);
    git(root, 'branch', 'start', rewordNote(root));
    // Act
    const short = run(root, '--base', 'start');
    // Assert
    expect(short.code).toBe(2);
    expect(short.lines).toEqual([
      expect.stringMatching(/^✗ --base start is not certain, give the commit's hash; git warns: .*ambiguous/),
      USAGE,
    ]);
    expect(run(root, '--base', 'refs/tags/start').code).toBe(0);
  });

  it('[DOC-016] with git trace switched on, a reflog entry past the end is still a wrong base (exit 2)', () => {
    const { root } = repository();
    process.env.GIT_TRACE = '1';
    expect(run(root, '--base', 'HEAD@{99}')).toEqual({
      code: 2,
      lines: ['✗ --base HEAD@{99} does not name a commit', USAGE],
    });
  });

  it('[DOC-016] with git trace switched on, a change of comments only still passes', () => {
    const { root, base } = repository();
    rewordNote(root);
    process.env.GIT_TRACE = '1';
    expect(run(root, '--base', base)).toEqual({
      code: 0,
      lines: ['✓ comment-only: 1 source files compared, 0 documents changed'],
    });
  });
});
