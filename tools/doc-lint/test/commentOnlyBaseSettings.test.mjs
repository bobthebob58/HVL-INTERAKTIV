/**
 * Tests of the comment-only proof's base under git settings that change what git says while it names the base. A
 * setting that switches off git's warning about a name that is both a branch and a tag, in the repository's config
 * or in a variable, does not let such a name through: the proof asks git for that warning whatever the settings say.
 * A warning git gives about a setting, not about the base, neither refuses a good base nor turns a wrong base into a
 * failure of git, and a true failure of git is named in git's own words, not in that warning.
 *
 * Spec: DOC-016
 */
import { chmodSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, afterAll, describe, expect, it } from 'vitest';
import { main } from '../commentOnly.mjs';
import { commit, git, removeCommentOnlyRepos, repository, write } from './commentOnlyRepo.mjs';

afterAll(removeCommentOnlyRepos);

const USAGE = 'usage: npm run check:comment-only -- --base <commit> [--allow <path>]...';
const AMBIGUOUS =
  "✗ --base start is not certain, give the commit's hash; git warns: warning: refname 'start' is ambiguous.";
/** The variables a test sets, with their values before it. */
const NAMES = ['GIT_CONFIG_PARAMETERS', 'GIT_CONFIG_COUNT', 'GIT_CONFIG_KEY_0', 'GIT_CONFIG_VALUE_0'];
const SAVED = Object.fromEntries(NAMES.map((name) => [name, process.env[name]]));

afterEach(() => {
  for (const [name, value] of Object.entries(SAVED)) {
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  }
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

/**
 * The branch start on the base, then a change of code tagged start, then a reworded note: a base start taken as the
 * tag would leave the change of code out of the comparison.
 */
function startOnBothSides() {
  const { root, base } = repository();
  git(root, 'branch', 'start', base);
  write(root, 'src/limit.ts', 'export const LIMIT = 2048;\n');
  git(root, 'tag', 'start', commit(root, 'src/limit.ts'));
  rewordNote(root);
  return { root, base };
}

describe("[DOC-016] git's settings do not change how the comment-only proof judges its base", () => {
  it.each([
    ["the repository's config", (root) => git(root, 'config', 'core.warnAmbiguousRefs', 'false')],
    ['GIT_CONFIG_PARAMETERS', () => (process.env.GIT_CONFIG_PARAMETERS = "'core.warnambiguousrefs'='false'")],
    [
      'GIT_CONFIG_COUNT',
      () =>
        Object.assign(process.env, {
          GIT_CONFIG_COUNT: '1',
          GIT_CONFIG_KEY_0: 'core.warnAmbiguousRefs',
          GIT_CONFIG_VALUE_0: 'false',
        }),
    ],
  ])(
    '[DOC-016] with the ambiguity warning switched off in %s, a name both a branch and a tag is still refused',
    (_, switchOff) => {
      // Arrange
      const { root, base } = startOnBothSides();
      switchOff(root);
      // Act
      const short = run(root, '--base', 'start');
      // Assert: refused with git's warning; the base's full hash shows the change of code the tag would hide
      expect(short).toEqual({ code: 2, lines: [AMBIGUOUS, USAGE] });
      expect(run(root, '--base', base).lines).toEqual([
        '✗ src/limit.ts: the code differs near line 1: «1024» became «2048»',
      ]);
    },
  );

  it('[DOC-016] with a setting git warns is out of date, a good base passes and a wrong one exits 2', () => {
    // Arrange: git warns about this setting on every command that reads the repository's settings
    const { root, base } = repository();
    git(root, 'tag', 'start', base);
    git(root, 'branch', 'start', rewordNote(root));
    git(root, 'config', 'core.fsyncObjectFiles', 'true');
    // Act
    const good = run(root, '--base', base);
    const pastTheEnd = run(root, '--base', 'HEAD@{99}');
    const both = run(root, '--base', 'start');
    // Assert
    expect(good).toEqual({
      code: 0,
      lines: ['✓ comment-only: 1 source files compared, 0 documents changed'],
    });
    expect(pastTheEnd).toEqual({ code: 2, lines: ['✗ --base HEAD@{99} does not name a commit', USAGE] });
    expect(both).toEqual({ code: 2, lines: [AMBIGUOUS, USAGE] });
  });

  it("[DOC-016] with a setting git warns is out of date, git failing on the base is named in git's own words", () => {
    // Arrange: the base's commit is stored, but its bytes are broken, so git fails while it reads the base
    const { root, base } = repository();
    rewordNote(root);
    const stored = join(root, '.git/objects', base.slice(0, 2), base.slice(2));
    chmodSync(stored, 0o644);
    writeFileSync(stored, 'not a stored object');
    git(root, 'config', 'core.fsyncObjectFiles', 'true');
    // Act
    const result = run(root, '--base', base);
    // Assert: a failure of git (exit 1), whose line is git's error, not its warning about the setting
    expect(result).toEqual({ code: 1, lines: [expect.stringMatching(/^✗ git rev-parse failed: error: /)] });
  });
});
