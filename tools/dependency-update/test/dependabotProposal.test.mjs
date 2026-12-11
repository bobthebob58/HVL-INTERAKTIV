/**
 * Tests which open pull request counts as Dependabot proposing one version (D-215): the bot's own, with the exact
 * name and version in its title, and nothing else.
 *
 * Spec: NFR-009, SEC-007
 */
import { describe, expect, it } from 'vitest';
import { dependabotProposal } from '../dependabotProposal.mjs';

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
