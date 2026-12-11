/**
 * Tests where the sorter and the apply command look (D-215): this repository's name comes from GitHub's runner or
 * from a plain `origin` address, and the token goes with the two questions to GitHub's API only.
 *
 * Spec: NFR-009, SEC-007
 */
import { describe, expect, it } from 'vitest';
import { ownRepository, realSources } from '../updateSources.mjs';

const origin = (address) => async (program, args) => {
  expect([program, ...args]).toEqual(['git', '-C', '/repo', 'remote', 'get-url', 'origin']);
  return `${address}\n`;
};

describe('[NFR-009] the sources of the monthly update', () => {
  it('[NFR-009] the repository is named by GitHub’s runner, or by the address of origin', async () => {
    const never = async () => {
      throw new Error('git is not asked when the runner names the repository');
    };
    expect(await ownRepository({ env: { GITHUB_REPOSITORY: 'hvl/interaktiv' }, run: never })).toBe(
      'hvl/interaktiv',
    );
    expect(
      await ownRepository({ env: {}, run: origin('https://github.com/hvl/interaktiv.git'), folder: '/repo' }),
    ).toBe('hvl/interaktiv');
  });

  it('[SEC-007] a name or an address of another form names no repository', async () => {
    // Act
    const failing = async () => {
      throw new Error('not a git repository');
    };
    // Assert
    for (const named of ['hvl', 'hvl/interaktiv/pulls', '../x', 'hvl/..', 'hvl/inter aktiv'])
      expect(await ownRepository({ env: { GITHUB_REPOSITORY: named }, run: failing })).toBeUndefined();
    for (const address of [
      'git@github.com:hvl/interaktiv.git',
      'https://example.org/hvl/interaktiv',
      '--upload-pack=x',
    ])
      expect(await ownRepository({ env: {}, run: origin(address), folder: '/repo' })).toBeUndefined();
    expect(await ownRepository({ env: {}, run: failing })).toBeUndefined();
  });

  it('[SEC-007] the token goes to GitHub’s API with the release and the pull request questions', async () => {
    // Act
    const asked = [];
    const github = async (path, options) => {
      asked.push([path, options.token]);
      return path.endsWith('/pulls') ? [{ number: 75 }] : { published_at: '2026-11-28T10:00:00Z' };
    };
    const sources = realSources({ token: 'job-token', repository: 'hvl/interaktiv', github });
    const time = await sources.releaseTime('actions/setup-node', 'v7.2.0');
    const pulls = await sources.openPulls();
    await sources.pullFiles(75);
    // Assert
    expect(time).toBe('2026-11-28T10:00:00Z');
    expect(pulls).toEqual([{ number: 75 }]);
    expect(asked).toEqual([
      ['/repos/actions/setup-node/releases/tags/v7.2.0', 'job-token'],
      ['/repos/hvl/interaktiv/pulls', 'job-token'],
      ['/repos/hvl/interaktiv/pulls/75/files', 'job-token'],
    ]);
  });

  it('[NFR-009] without a repository name the pull requests are not read', async () => {
    const sources = realSources({ github: async () => [] });
    await expect(sources.openPulls()).rejects.toThrow(/name on GitHub is not known/);
    await expect(sources.pullFiles(75)).rejects.toThrow(/name on GitHub is not known/);
    const named = realSources({ repository: 'hvl/interaktiv', github: async () => [] });
    for (const number of ['75/../../x', 7.5, -1, undefined])
      await expect(named.pullFiles(number)).rejects.toThrow(/is not a pull request's number/);
  });
});
