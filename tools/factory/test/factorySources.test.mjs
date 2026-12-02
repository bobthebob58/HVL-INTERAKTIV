/**
 * Tests where the weekly facts look (D-185): the npm registry for a package's newest version, git for a GitHub
 * repository's tags (each with the commit it points at, D-188) and head, and GitHub's API for `main`'s rules and for a
 * pinned commit. SECURITY: the job's token goes to `api.github.com`
 * only, git is handed only a plain `https://github.com/<owner>/<repo>` address, and nothing runs through a shell.
 *
 * Spec: NFR-009
 */
import { describe, expect, it, vi } from 'vitest';
import {
  commitExists,
  gitEnvironment,
  githubJson,
  gitHead,
  gitTagCommits,
  isGithubRepository,
  npmLatest,
  npmTimes,
} from '../factorySources.mjs';

const answer = (body) => ({ ok: true, status: 200, json: async () => body });

describe('[NFR-009] where the weekly facts look', () => {
  it('[NFR-009] the npm registry by the package’s encoded name', async () => {
    // Arrange
    const fetchImpl = vi.fn(async () => answer({ version: '10.0.4' }));
    // Act
    const version = await npmLatest('@lumieducation/h5p-server', { fetchImpl });
    // Assert
    expect(version).toBe('10.0.4');
    expect(fetchImpl).toHaveBeenCalledWith(
      'https://registry.npmjs.org/@lumieducation%2Fh5p-server/latest',
      expect.anything(),
    );
    await expect(npmLatest('../evil', { fetchImpl })).rejects.toThrow(/package name/);
  });

  it('[NFR-009] the monthly report reads a package’s release times from the registry by its encoded name', async () => {
    // Arrange
    const time = { created: '2020-01-01T00:00:00Z', '7.0.7': '2026-03-01T00:00:00Z' };
    const versions = { '7.0.7': { name: '@scope/name' } };
    const fetchImpl = vi.fn(async () => answer({ 'dist-tags': { latest: '7.0.7' }, time, versions }));
    // Act
    const answered = await npmTimes('@scope/name', { fetchImpl });
    // Assert
    expect(answered).toEqual({ latest: '7.0.7', time, versions: ['7.0.7'] });
    expect(fetchImpl).toHaveBeenCalledWith('https://registry.npmjs.org/@scope%2Fname', expect.anything());
    await expect(npmTimes('../evil', { fetchImpl })).rejects.toThrow(/package name/);
  });

  it('[NFR-009] SECURITY: the token goes to api.github.com only, for a repository path only', async () => {
    // Arrange
    const fetchImpl = vi.fn(async () => answer([{ type: 'deletion' }]));
    // Act
    const rules = await githubJson('/repos/example-owner/example-repo/rules/branches/main', {
      token: 't0k',
      fetchImpl,
    });
    // Assert
    expect(rules).toEqual([{ type: 'deletion' }]);
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toBe('https://api.github.com/repos/example-owner/example-repo/rules/branches/main');
    expect(init.headers.authorization).toBe('Bearer t0k');
    for (const path of [
      'https://evil.example/x',
      '//evil.example/repos/a/b',
      '/repos/a/../../user',
      '/user',
      '/repos/a/b?x=1',
    ]) {
      await expect(githubJson(path, { token: 't0k', fetchImpl })).rejects.toThrow(/repository path/);
    }
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it('[NFR-009] SECURITY: git is handed a plain GitHub repository address only, as one argument, without a shell', async () => {
    // Arrange
    const run = vi.fn(async () => 'aaa\trefs/tags/1.0.0\nbbb\trefs/tags/v2.0.0\n');
    // Act
    const tags = await gitTagCommits('https://github.com/h5p/h5p-question', { run });
    // Assert
    expect([...tags]).toEqual([
      ['1.0.0', 'aaa'],
      ['v2.0.0', 'bbb'],
    ]);
    expect(run).toHaveBeenCalledWith('git', [
      '-c',
      'credential.helper=',
      'ls-remote',
      '--tags',
      'https://github.com/h5p/h5p-question',
    ]);
    for (const address of [
      'https://evil.example/h5p/x',
      'ext::sh -c id',
      '--upload-pack=id',
      'https://github.com/h5p/x/../y',
      'https://github.com/h5p',
      'http://github.com/h5p/x',
    ]) {
      expect(isGithubRepository(address)).toBe(false);
      await expect(gitTagCommits(address, { run })).rejects.toThrow(/GitHub repository/);
    }
    expect(run).toHaveBeenCalledTimes(1);
  });

  it('[NFR-009] an annotated tag is read by the commit it points at, whichever line comes first', async () => {
    // Arrange
    const lines = [
      '111\trefs/tags/1.0.0',
      '222\trefs/tags/1.0.0^{}',
      '444\trefs/tags/2.0.0^{}',
      '333\trefs/tags/2.0.0',
    ];
    const run = vi.fn(async () => `${lines.join('\n')}\nnot a line\n555\trefs/heads/main\n`);
    // Act
    const tags = await gitTagCommits('https://github.com/h5p/h5p-question', { run });
    // Assert
    expect([...tags]).toEqual([
      ['1.0.0', '222'],
      ['2.0.0', '444'],
    ]);
  });

  it('[NFR-009] a pinned commit is asked for through GitHub’s API: there, gone, or not read', async () => {
    // Arrange
    const commit = 'a'.repeat(40);
    const status = (code) => vi.fn(async () => ({ ok: code === 200, status: code, json: async () => ({}) }));
    const there = status(200);
    // Act
    const found = await commitExists('https://github.com/h5p/h5p-column.git', commit, {
      token: 't0k',
      fetchImpl: there,
    });
    // Assert
    expect(found).toBe(true);
    expect(there.mock.calls[0][0]).toBe(`https://api.github.com/repos/h5p/h5p-column/commits/${commit}`);
    for (const code of [404, 422])
      await expect(
        commitExists('https://github.com/h5p/h5p-column', commit, { fetchImpl: status(code) }),
      ).resolves.toBe(false);
    await expect(
      commitExists('https://github.com/h5p/h5p-column', commit, { fetchImpl: status(503) }),
    ).rejects.toThrow(/503/);
    await expect(
      commitExists('https://github.com/h5p/h5p-column', 'main', { fetchImpl: there }),
    ).rejects.toThrow(/commit/);
    await expect(commitExists('https://evil.example/h5p/x', commit, { fetchImpl: there })).rejects.toThrow(
      /GitHub repository/,
    );
    expect(there).toHaveBeenCalledTimes(1);
  });

  it('[NFR-009] a repository’s head is the commit its HEAD names', async () => {
    // Arrange
    const run = vi.fn(async () => `${'a'.repeat(40)}\tHEAD\n`);
    // Act and assert
    await expect(gitHead('https://github.com/h5p/h5p-editor-php-library.git', { run })).resolves.toBe(
      'a'.repeat(40),
    );
    expect(run).toHaveBeenCalledWith('git', [
      '-c',
      'credential.helper=',
      'ls-remote',
      'https://github.com/h5p/h5p-editor-php-library.git',
      'HEAD',
    ]);
  });

  it('[NFR-009] SECURITY: git runs without the token in its environment and without a credential helper', () => {
    // Act
    const env = gitEnvironment({
      PATH: '/usr/bin',
      HOME: '/home/runner',
      GITHUB_TOKEN: 'ghs_secret',
      GH_TOKEN: 'gho_secret',
      GIT_ASKPASS: '/tmp/askpass',
    });
    // Assert
    expect(env).toEqual({ PATH: '/usr/bin', HOME: '/home/runner', GIT_TERMINAL_PROMPT: '0' });
  });
});
