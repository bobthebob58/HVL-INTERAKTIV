/**
 * Tests the command `fetchLibraries.mjs --resolve` as a developer runs it: with the real git source, the date each
 * release came out and today's date, so that a release from yesterday is not taken. Runs a copy of the tools in a
 * folder of its own against git repositories on this machine, so it needs no network and leaves the manifest alone.
 * It also says by name when a library that was pinned is left out, and when a new release's tag has no date.
 *
 * WHY: the parts have tests of their own, which pass although the command hands them another date or another source.
 *
 * Spec: H5P-003, SEC-007
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { CONTENT_TYPE_ROOTS } from '../resolveManifest.mjs';
import { GITHUB, lib } from './fakeSource.mjs';

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const work = mkdtempSync(join(tmpdir(), 'h5p-command-'));
afterAll(() => rmSync(work, { recursive: true, force: true }));
const manifestFile = join(work, 'tools/h5p-libraries/libraries.manifest.json');
const NEW = { machineName: 'H5P.New', majorVersion: 1, minorVersion: 0 };
const daysAgo = (days) => new Date(Date.now() - days * 86_400_000).toISOString();

/** Git reads this machine's folders where it is asked for H5P's addresses, and no other settings. */
const env = {
  ...process.env,
  GIT_CONFIG_GLOBAL: join(work, 'gitconfig'),
  GIT_CONFIG_NOSYSTEM: '1',
  H5P_LIBRARIES_CACHE: join(work, 'cache'),
};
const git = (name, date, ...args) =>
  execFileSync('git', args, {
    cwd: join(work, 'repositories', name),
    env: { ...env, GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date },
  });
/** Commits files to the repository `name`, a month ago, and makes the repository first when it is new. */
function commit(name, files, tag) {
  const dir = join(work, 'repositories', name);
  mkdirSync(dir, { recursive: true });
  git(name, daysAgo(30), 'init', '--quiet');
  for (const [file, content] of Object.entries(files))
    writeFileSync(join(dir, file), JSON.stringify(content));
  git(name, daysAgo(30), 'add', '.');
  git(name, daysAgo(30), 'commit', '--quiet', '-m', 'release');
  if (tag) git(name, daysAgo(30), 'tag', tag);
}
/** H5P's registry with these libraries: machine name → repository. */
const registryOf = (libraries) =>
  Object.fromEntries(libraries.map(({ machineName: name }) => [name, { repo: { url: GITHUB + name } }]));
const resolve = () =>
  spawnSync(process.execPath, [join(work, 'tools/h5p-libraries/fetchLibraries.mjs'), '--resolve'], {
    env,
    encoding: 'utf8',
    timeout: 50_000,
  });

beforeAll(() => {
  for (const folder of ['tools/h5p-libraries', 'tools/dependency-update'])
    cpSync(join(ROOT, folder), join(work, folder), { recursive: true });
  symlinkSync(join(ROOT, 'node_modules'), join(work, 'node_modules'));
  writeFileSync(join(work, 'tools/h5p-libraries/held-libraries.json'), '{ "held": [] }');
  writeFileSync(manifestFile, '{ "libraries": [] }');
  writeFileSync(
    env.GIT_CONFIG_GLOBAL,
    `[user]\n name = t\n email = t@example.invalid\n[url "file://${work}/repositories/"]\n insteadOf = ${GITHUB}\n`,
  );
  commit('h5p-registry', { 'libraries.json': registryOf([...CONTENT_TYPE_ROOTS, NEW]) });
  for (const { machineName, majorVersion, minorVersion } of CONTENT_TYPE_ROOTS) {
    const version = `${majorVersion}.${minorVersion}.5`;
    commit(machineName, { 'library.json': lib(machineName, version) }, version);
  }
}, 60_000);

describe('[H5P-003] the command that pins the libraries', () => {
  it('[SEC-007] leaves out a release whose tag is a day old, although its commit is a month old', () => {
    // Arrange
    commit('H5P.Column', { 'library.json': lib('H5P.Column', '1.18.6') });
    git('H5P.Column', daysAgo(1), 'tag', '-a', '1.18.6', '-m', 'release');
    // Act
    const { status, stdout, stderr } = resolve();
    // Assert
    expect(stderr).toBe('');
    expect(status).toBe(0);
    expect(stdout).toContain('· not taken: H5P.Column 1.18: 1.18.6 is younger than 7 days');
    const { libraries } = JSON.parse(readFileSync(manifestFile, 'utf8'));
    const column = libraries.find(({ machineName }) => machineName === 'H5P.Column');
    expect(column).toMatchObject({ version: '1.18.5', ref: 'refs/tags/1.18.5' });
    expect(libraries).toHaveLength(CONTENT_TYPE_ROOTS.length);
  }, 60_000);

  it('[SEC-007] names a new release whose tag has no date, and not the pinned ones', () => {
    // Arrange: a plain tag is put today on a commit from a month ago
    commit('H5P.Blanks', { 'library.json': lib('H5P.Blanks', '1.14.6') });
    git('H5P.Blanks', daysAgo(0), 'tag', '1.14.6');
    // Act
    const { status, stdout } = resolve();
    // Assert
    expect(status).toBe(0);
    expect(stdout.match(/^· check: .*$/gm)).toEqual([
      expect.stringMatching(/^· check: H5P\.Blanks 1\.14: the tag 1\.14\.6 has no date of its own/),
    ]);
  }, 60_000);

  it('[SEC-007] stops and leaves the manifest as it was when an offered library has only a new release', () => {
    // Arrange
    const semantics = [{ name: 'page', type: 'library', options: ['H5P.New 1.0'] }];
    commit(
      'H5P.QuestionSet',
      { 'library.json': lib('H5P.QuestionSet', '1.21.6'), 'semantics.json': semantics },
      '1.21.6',
    );
    commit(NEW.machineName, { 'library.json': lib(NEW.machineName, '1.0.0') });
    git(NEW.machineName, daysAgo(1), 'tag', '-a', '1.0.0', '-m', 'release');
    const before = readFileSync(manifestFile, 'utf8');
    // Act
    const { status, stderr } = resolve();
    // Assert
    expect(status).toBe(1);
    expect(stderr).toContain('H5P.New 1.0: 1.0.0 is younger than 7 days');
    expect(readFileSync(manifestFile, 'utf8')).toBe(before);
  }, 60_000);

  it('[H5P-003] names each library that was pinned and is left out, with the reason', () => {
    // Arrange: the case before offers H5P.New; H5P's registry no longer knows it, and nothing asks for H5P.Gone
    const manifest = JSON.parse(readFileSync(manifestFile, 'utf8'));
    const was = { ...manifest.libraries[0], machineName: NEW.machineName, version: '1.0.0' };
    const gone = { ...was, machineName: 'H5P.Gone', version: '1.3.1' };
    writeFileSync(manifestFile, JSON.stringify({ libraries: [...manifest.libraries, was, gone] }));
    commit('h5p-registry', { 'libraries.json': registryOf(CONTENT_TYPE_ROOTS) });
    // Act
    const { status, stdout } = resolve();
    // Assert
    expect(status).toBe(0);
    expect(stdout).toMatch(/^· no longer pinned: H5P\.New 1\.0: .*is not in the H5P registry$/m);
    expect(stdout).toMatch(/^· no longer pinned: H5P\.Gone 1\.3: nothing asks for it any more$/m);
    expect(stdout.match(/no longer pinned/g)).toHaveLength(2);
  }, 60_000);
});
