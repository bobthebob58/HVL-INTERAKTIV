/**
 * Tests of how the comment-only proof reads its base. A base that git names only with a warning about it is a wrong
 * argument: one ✗ line with git's warning, the usage and exit 2, since the commit git takes may not be the one meant.
 * A reflog date older than the reflog is the case that matters: git then takes the reflog's oldest entry, so in a
 * clone made after a change of code that change would be left out of the comparison. git's trace, switched on by a
 * variable (GIT_TRACE) or by a config file (trace2), changes neither a pass nor how a base is judged.
 *
 * Spec: DOC-016
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, afterAll, describe, expect, it } from 'vitest';
import { main } from '../commentOnly.mjs';
import { cloneOf, commit, git, removeCommentOnlyRepos, repository, write } from './commentOnlyRepo.mjs';

afterAll(removeCommentOnlyRepos);

const USAGE = 'usage: npm run check:comment-only -- --base <commit> [--allow <path>]...';
/** The variables a test sets, with their values before it. */
const SAVED = { GIT_TRACE: process.env.GIT_TRACE, GIT_CONFIG_GLOBAL: process.env.GIT_CONFIG_GLOBAL };

afterEach(() => {
  for (const [name, value] of Object.entries(SAVED)) {
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  }
});

/** The two ways to switch git's trace on, each writing the trace to git's error output. */
const TRACES = [
  ['the variable GIT_TRACE', () => (process.env.GIT_TRACE = '1')],
  [
    'trace2 in a config file',
    (root) => {
      // All three trace2 targets write to the error output. The file lies in the repository's .git folder, so it
      // is removed with the repository.
      process.env.GIT_CONFIG_GLOBAL = join(root, '.git', 'trace.gitconfig');
      const targets = ['normalTarget', 'perfTarget', 'eventTarget'].map((target) => `\t${target} = 2\n`);
      writeFileSync(process.env.GIT_CONFIG_GLOBAL, `[trace2]\n${targets.join('')}`);
    },
  ],
];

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
  it("[DOC-016] a date older than the reflog is refused with git's warning, not taken as its oldest entry", () => {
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

  it("[DOC-016] a name that is both a tag and a branch is refused with git's warning; the full name is read", () => {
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

  it.each(TRACES)(
    '[DOC-016] with %s, a reflog entry past the end is still a wrong base (exit 2)',
    (_, trace) => {
      const { root } = repository();
      trace(root);
      expect(run(root, '--base', 'HEAD@{99}')).toEqual({
        code: 2,
        lines: ['✗ --base HEAD@{99} does not name a commit', USAGE],
      });
    },
  );

  it.each(TRACES)('[DOC-016] with %s, a change of comments only still passes', (_, trace) => {
    const { root, base } = repository();
    rewordNote(root);
    trace(root);
    expect(run(root, '--base', base)).toEqual({
      code: 0,
      lines: ['✓ comment-only: 1 source files compared, 0 documents changed'],
    });
  });

  it.each(TRACES)(
    "[DOC-016] with %s, a name both a tag and a branch is refused with git's own words",
    (_, trace) => {
      // Arrange
      const { root, base } = repository();
      git(root, 'tag', 'start', base);
      git(root, 'branch', 'start', rewordNote(root));
      trace(root);
      // Act
      const result = run(root, '--base', 'start');
      // Assert
      expect(result).toEqual({
        code: 2,
        lines: [
          "✗ --base start is not certain, give the commit's hash; git warns: warning: refname 'start' is ambiguous.",
          USAGE,
        ],
      });
    },
  );
});
