/**
 * Tests which open pull request counts as Dependabot proposing one version (D-215): the bot's own, with the exact
 * name and version in its title, and nothing else; and which commit that pull request pins an action to.
 *
 * Spec: NFR-009, SEC-007
 */
import { describe, expect, it } from 'vitest';
import { dependabotProposal, proposedCommit } from '../dependabotProposal.mjs';

const bot = { login: 'dependabot[bot]', type: 'Bot' };
const TITLE = 'build(deps): Bump actions/setup-node from 7.1.0 to 7.2.0 in the minor-and-patch group';
const pull = (change = {}) => ({ number: 75, title: TITLE, user: bot, ...change });

describe('[NFR-009] the pull request in which Dependabot proposes a version', () => {
  it('[NFR-009] Dependabot’s pull request for exactly the name and the version is found', () => {
    expect(
      dependabotProposal([pull({ number: 3, title: 'chore: tidy' }), pull()], 'actions/setup-node', '7.2.0'),
    ).toEqual({ number: 75 });
  });

  it('[SEC-007] another version, another name or a group of updates proves nothing', () => {
    expect(dependabotProposal([pull()], 'actions/setup-node', '7.2.1')).toBeUndefined();
    expect(dependabotProposal([pull()], 'actions/setup-node', '7.1.0')).toBeUndefined();
    expect(dependabotProposal([pull()], 'actions/setup', '7.2.0')).toBeUndefined();
    expect(dependabotProposal([pull()], 'setup-node', '7.2.0')).toBeUndefined();
    const group = pull({ title: 'build(deps): Bump the minor-and-patch group with 10 updates' });
    expect(dependabotProposal([group], 'actions/setup-node', '7.2.0')).toBeUndefined();
  });

  it('[SEC-007] the same title from anyone but the bot does not count', () => {
    // Act
    const authors = [
      { login: 'someone', type: 'User' },
      { login: 'dependabot[bot]', type: 'User' },
      undefined,
    ];
    const found = authors.map((user) => dependabotProposal([pull({ user })], 'actions/setup-node', '7.2.0'));
    // Assert
    expect(found).toEqual([undefined, undefined, undefined]);
  });

  it('[NFR-009] a list that could not be read, or an entry without a number or a title, gives nothing', () => {
    expect(dependabotProposal(undefined, 'actions/setup-node', '7.2.0')).toBeUndefined();
    expect(dependabotProposal({ message: 'Not Found' }, 'actions/setup-node', '7.2.0')).toBeUndefined();
    expect(dependabotProposal([pull({ number: undefined })], 'actions/setup-node', '7.2.0')).toBeUndefined();
    expect(
      dependabotProposal([pull({ title: undefined }), null], 'actions/setup-node', '7.2.0'),
    ).toBeUndefined();
  });
});

describe('[SEC-007] the commit Dependabot’s pull request pins an action to', () => {
  const [OLD, NEW, OTHER] = ['a', 'b', 'c'].map((digit) => digit.repeat(40));
  const file = (lines, filename = '.github/workflows/ci.yml') => ({
    filename,
    patch: ['@@ -31,7 +31,7 @@ jobs:', ...lines].join('\n'),
  });
  const step = (sign, commit, name = 'actions/setup-node') =>
    `${sign}      - uses: ${name}@${commit} # v7.2.0`;

  it('[SEC-007] the one commit on the added lines that use the action is the proposal', () => {
    // Act
    const files = [
      file([step('-', OLD), step('+', NEW), step(' ', OTHER, 'actions/checkout')]),
      file(
        [step('-', OLD), `+        uses: actions/setup-node@${NEW} # v7.2.0`],
        '.github/workflows/docker.yml',
      ),
      file([`+      - uses: "actions/setup-node@${NEW}" # v7.2.0`], '.github/workflows/audit.yml'),
    ];
    // Assert
    expect(proposedCommit(files, 'actions/setup-node')).toBe(NEW);
  });

  it('[SEC-007] two commits (one quoted), a tag beside a commit, another action’s line or unread files give none', () => {
    // Act
    const none = [
      [file([step('+', NEW)]), file([step('+', OTHER)])],
      [file([step('+', NEW, 'actions/setup-node-x')])],
      [file([step('+', NEW, 'actions/setup-node/sub')])],
      [file([step('-', NEW), step(' ', NEW)])],
      [file([step('+', 'abc1234')])],
      [file([step('+', NEW), `+      - uses: 'actions/setup-node@${OTHER}' # v7.2.0`])],
      [file([step('+', NEW), step('+', 'v7.2.0')])],
      [file([step('+', `${NEW}0`)])],
      ...[undefined, { message: 'Not Found' }, [], [null, { filename: 'x' }]],
    ].map((files) => proposedCommit(files, 'actions/setup-node'));
    // Assert
    expect(none).toEqual(none.map(() => undefined));
    expect(none).toHaveLength(12);
  });
});
