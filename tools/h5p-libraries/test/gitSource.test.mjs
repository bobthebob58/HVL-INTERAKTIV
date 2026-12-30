/**
 * Tests that a checkout reused from the cache is proved to be at its pinned commit, with its tracked files as
 * committed, before it is copied: the pinned commit passes, another commit, an edited or deleted tracked file or a
 * folder without a checkout of its own fails, and untracked files (a build's output) are outside the proof. Also tests
 * the date a release came out, and whether its tag has one. Uses local git repositories, so it needs no network.
 *
 * Spec: H5P-003
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { checkout, listVersionTags, releasedOn, tagHasDate, verifiedHead } from '../gitSource.mjs';

const dirs = [];
afterAll(() => dirs.forEach((d) => rmSync(d, { recursive: true, force: true })));
const git = (dir, ...args) =>
  execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.invalid', ...args], {
    cwd: dir,
    encoding: 'utf8',
  }).trim();

/** A repository with two commits; returns its folder and both hashes, HEAD at the second. */
function repository() {
  const dir = mkdtempSync(join(tmpdir(), 'h5p-git-'));
  dirs.push(dir);
  git(dir, 'init', '--quiet');
  const commits = ['1.0.0', '1.0.1'].map((version) => {
    writeFileSync(join(dir, 'library.json'), JSON.stringify({ version }));
    git(dir, 'add', 'library.json');
    git(dir, '-c', 'commit.gpgsign=false', 'commit', '--quiet', '-m', version);
    return git(dir, 'rev-parse', 'HEAD');
  });
  return { dir, first: commits[0], second: commits[1] };
}

describe('[H5P-003] a reused library checkout', () => {
  it('[H5P-003] passes at its pinned commit and fails at another one, naming both', () => {
    // Arrange
    const { dir, first, second } = repository();
    // Act and assert
    expect(verifiedHead(dir, second)).toBe(second);
    expect(() => verifiedHead(dir, first)).toThrow(`${dir} is at ${second}, expected ${first}`);
  });

  it('[H5P-003] fails when a tracked file was edited or deleted, naming the files', () => {
    // Arrange
    const { dir, second } = repository();
    writeFileSync(join(dir, 'semantics.json'), '[]');
    git(dir, 'add', 'semantics.json');
    git(dir, '-c', 'commit.gpgsign=false', 'commit', '--quiet', '-m', 'semantics');
    const head = git(dir, 'rev-parse', 'HEAD');
    writeFileSync(join(dir, 'library.json'), JSON.stringify({ version: '9.9.9' }));
    rmSync(join(dir, 'semantics.json'));
    // Act
    const reuse = () => verifiedHead(dir, head);
    // Assert
    expect(head).not.toBe(second);
    expect(reuse).toThrow(`${dir} has tracked files that differ from ${head}: library.json, semantics.json`);
  });

  it('[H5P-003] leaves untracked files (a build’s output) outside the proof', () => {
    const { dir, second } = repository();
    mkdirSync(join(dir, 'dist'));
    writeFileSync(join(dir, 'dist', 'main.js'), 'built();');
    expect(verifiedHead(dir, second)).toBe(second);
  });

  it('[H5P-003] fails for a folder that holds no checkout of its own', () => {
    const empty = mkdtempSync(join(tmpdir(), 'h5p-git-'));
    dirs.push(empty);
    expect(() => verifiedHead(empty, 'a'.repeat(40))).toThrow('holds no checkout');
  });
});

describe('[SEC-007] the date a release came out', () => {
  /** Fetches one ref the way `checkout` does, from a local folder: `checkout` itself takes GitHub addresses only. */
  function fetched(from, ref) {
    const dir = mkdtempSync(join(tmpdir(), 'h5p-git-'));
    dirs.push(dir);
    git(dir, 'init', '--quiet');
    git(dir, 'fetch', '--quiet', '--depth', '1', `file://${from}`, ref);
    git(dir, 'checkout', '--quiet', 'FETCH_HEAD');
    return dir;
  }

  it('[SEC-007] is an annotated tag’s own date when that is later than the commit’s, else the commit’s', () => {
    // Arrange: one commit, tagged in three ways
    const { dir } = repository();
    const dated = (date, ...args) =>
      execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.invalid', ...args], {
        cwd: dir,
        env: { ...process.env, GIT_COMMITTER_DATE: date, GIT_AUTHOR_DATE: '2020-01-01T00:00:00Z' },
      });
    const unsigned = ['-c', 'commit.gpgsign=false', '-c', 'tag.gpgsign=false'];
    dated('2026-10-14T10:00:00Z', ...unsigned, 'commit', '--quiet', '--allow-empty', '-m', 'release');
    dated('2026-10-30T10:00:00+0200', ...unsigned, 'tag', '-a', '1.0.2', '-m', 'later');
    dated('2026-10-01T10:00:00Z', ...unsigned, 'tag', '-a', '1.0.3', '-m', 'earlier');
    dated('2026-10-30T10:00:00Z', ...unsigned, 'tag', '1.0.4');
    // Act
    const checkouts = ['1.0.2', '1.0.3', '1.0.4'].map((tag) => fetched(dir, `refs/tags/${tag}`));
    const dates = checkouts.map(releasedOn);
    // Assert
    expect(dates).toEqual([
      '2026-10-30T08:00:00.000Z',
      '2026-10-14T10:00:00.000Z',
      '2026-10-14T10:00:00.000Z',
    ]);
    expect(checkouts.map(tagHasDate)).toEqual([true, true, false]);
    expect(releasedOn(fetched(dir, 'HEAD'))).toBe('2026-10-14T10:00:00.000Z');
  });
});

describe('[H5P-003] what git is asked for', () => {
  it('[H5P-003] a repository, a ref or a commit without its form is refused before git runs or a folder is touched', () => {
    // Arrange: a folder a checkout would empty first
    const { dir, second } = repository();
    const repo = 'https://github.com/h5p/h5p-column';
    // Act
    const refused = [
      () => listVersionTags('--upload-pack=x'),
      () => listVersionTags(dir),
      () => checkout('--upload-pack=x', 'HEAD', dir),
      () => checkout(`file://${dir}`, 'HEAD', dir),
      () => checkout(repo, '--upload-pack=x', dir),
      () => checkout(repo, 'refs/heads/master', dir),
      () => checkout(repo, 'HEAD', dir, 'HEAD'),
    ];
    // Assert: each fails at once (no retry of a network call), and the folder is as it was
    for (const act of refused) expect(act).toThrow(/does not have the form a library source may have/);
    expect(verifiedHead(dir, second)).toBe(second);
  });
});
