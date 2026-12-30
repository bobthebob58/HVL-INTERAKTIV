/**
 * Tests for resolving and pinning the libraries of the content types, against a fake git source, and that a name,
 * a version or a registry address without its form reaches neither the source nor a folder (D-143).
 *
 * Spec: H5P-003, H5P-002
 */
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { chooseRelease, NO_LIMITS } from '../chooseRelease.mjs';
import { resolveManifest } from '../resolveManifest.mjs';
import { checkedRef } from '../sourceRules.mjs';
import { fakeSource, GITHUB, lib, TODAY, YOUNG } from './fakeSource.mjs';

const dirs = [];
afterAll(() => dirs.forEach((d) => rmSync(d, { recursive: true, force: true })));
const workDir = () => {
  const dir = mkdtempSync(join(tmpdir(), 'h5p-resolve-'));
  dirs.push(dir);
  return dir;
};

const registry = {
  'H5P.A': { repo: { url: `${GITHUB}a` } },
  'H5P.B': { repo: { url: `${GITHUB}b` } },
  'H5P.C': { repo: { url: `${GITHUB}c` } },
};
/** The semantics of a library that offers `options` as the pages of its list. */
const offering = (...options) => [
  { name: 'pages', type: 'list', field: { name: 'page', type: 'library', options } },
];
const ROOTS = [{ machineName: 'H5P.A', majorVersion: 1, minorVersion: 2 }];
/** Resolves `roots` with the real choice of a release, `source` in git's place, and no limits unless given. */
const resolveWith = (source, names = registry, dir = workDir(), roots = ROOTS, limits = NO_LIMITS) =>
  resolveManifest({
    roots,
    registry: names,
    workDir: dir,
    choose: (library, address, folder) => chooseRelease(library, address, folder, source, limits),
  });

describe('[H5P-003] resolving the pinned library set', () => {
  it('[H5P-003] takes the newest tag of each required major.minor, follows dependencies once, and sorts', () => {
    // Arrange
    const source = fakeSource({
      a: {
        '1.2.0': lib('H5P.A', '1.2.0', ['H5P.B 1.0']),
        '1.2.7': lib('H5P.A', '1.2.7', ['H5P.B 1.0', 'H5P.C 2.1']),
        '1.3.0': lib('H5P.A', '1.3.0'),
      },
      b: { '1.0.4': lib('H5P.B', '1.0.4', ['H5P.C 2.1']) },
      c: {
        '2.1.9': lib('H5P.C', '2.1.9', [], {
          preloadedJs: [{ path: 'dist/c.js' }],
          files: ['package-lock.json'],
        }),
      },
    });
    // Act
    const { libraries } = resolveWith(source);
    // Assert
    expect(libraries.map((l) => `${l.machineName} ${l.version} ${l.ref} build=${l.build}`)).toEqual([
      'H5P.A 1.2.7 refs/tags/1.2.7 build=false',
      'H5P.B 1.0.4 refs/tags/1.0.4 build=false',
      'H5P.C 2.1.9 refs/tags/2.1.9 build=true',
    ]);
    expect(source.checkouts.filter(({ repository }) => repository === 'c')).toHaveLength(1);
  });

  it('[H5P-003] a library without a matching tag is pinned to the default branch and marked untagged', () => {
    const source = fakeSource({ a: { HEAD: lib('H5P.A', '1.2.3') } });
    const { libraries } = resolveWith(source);
    expect(libraries[0]).toMatchObject({ ref: 'HEAD', untagged: true, version: '1.2.3' });
  });

  it('[H5P-003] follows sub-content types the semantics offer, and skips one that cannot be resolved', () => {
    // Arrange: A offers C 2.1 (resolvable) and B 9.9 (no such version) as sub-content
    const source = fakeSource({
      a: { '1.2.0': lib('H5P.A', '1.2.0', [], { semantics: offering('H5P.C 2.1', 'H5P.B 9.9') }) },
      b: { HEAD: lib('H5P.B', '1.0.0') },
      c: { '2.1.0': lib('H5P.C', '2.1.0') },
    });
    // Act
    const { libraries, skipped } = resolveWith(source);
    // Assert
    expect(libraries.map((l) => l.machineName)).toEqual(['H5P.A', 'H5P.C']);
    expect(skipped).toEqual([
      { library: 'H5P.B 9.9', offeredBy: 'H5P.A 1.2', reason: expect.stringMatching(/holds 1.0/) },
    ]);
  });

  it('[SEC-007] an offered library that is too young, held or pinned stops the command and is not left out', () => {
    // Arrange: A offers C 2.1; each case has its releases of C and the limits that keep them out
    const limits = { ...NO_LIMITS, rules: { minimumAgeDays: 7 }, today: TODAY };
    const pin = { machineName: 'H5P.C', version: '2.1.0', ref: 'refs/tags/2.1.0', commit: 'gone' };
    const young = { '2.1.1': lib('H5P.C', '2.1.1', [], { date: YOUNG }) };
    const resolve = (c, more = {}) => {
      const a = { '1.2.0': lib('H5P.A', '1.2.0', [], { semantics: offering('H5P.C 2.1') }) };
      return resolveWith(fakeSource({ a, c }), registry, workDir(), ROOTS, { ...limits, ...more });
    };
    // Act and assert
    expect(() => resolve(young)).toThrow(/^H5P\.C 2\.1: 2\.1\.1 is younger than 7 days/);
    expect(() => resolve(young, { pinned: [pin] })).toThrow(/pinned release 2\.1\.0 cannot be kept$/);
    const held = [{ machineName: 'H5P.C', line: '2.1', keep: '2.1.0' }];
    expect(() => resolve({ HEAD: lib('H5P.C', '2.1.9') }, { held })).toThrow(/2\.1\.9, which is held back$/);
    const movedOn = { HEAD: lib('H5P.C', '2.2.0') };
    expect(() => resolve(movedOn, { pinned: [pin] })).toThrow(/HEAD holds 2\.2, and the pinned release/);
    expect(resolve(movedOn).skipped.map(({ library }) => library)).toEqual(['H5P.C 2.1']);
  });

  it('[H5P-003] any error while choosing for an offered library that is pinned or held stops the command', () => {
    // Arrange: a tag whose last number is too long for a ref, and the network failing
    const a = { '1.2.0': lib('H5P.A', '1.2.0', [], { semantics: offering('H5P.C 2.1') }) };
    const fake = fakeSource({ a, c: { '2.1.1234567': lib('H5P.C', '2.1.0') } });
    const checkout = (address, ref, ...rest) => fake.checkout(address, checkedRef(ref), ...rest);
    const resolve = (more, source = { ...fake, checkout }) =>
      resolveWith(source, registry, workDir(), ROOTS, { ...NO_LIMITS, ...more });
    const pinned = [{ machineName: 'H5P.C', version: '2.1.0', ref: 'refs/tags/2.1.0', commit: 'c' }];
    const held = [{ machineName: 'H5P.C', line: '2.1', keep: '2.1.9999999' }];
    const refused = expect.objectContaining({ message: expect.stringMatching(/^ref /), mayNotSkip: true });
    const listVersionTags = (address) => {
      if (address.endsWith('/a')) return fake.listVersionTags(address);
      throw Object.assign(new Error('git failed'), { transient: true });
    };
    // Act and assert
    expect(() => resolve({ pinned })).toThrow(refused);
    expect(() => resolve({ held })).toThrow(refused);
    expect(resolve({}).skipped.map(({ library }) => library)).toEqual(['H5P.C 2.1']);
    const network = expect.objectContaining({ message: 'git failed', transient: true, mayNotSkip: true });
    expect(() => resolve({ pinned }, { ...fake, listVersionTags })).toThrow(network);
  });

  it('[H5P-003] refuses a library that must be built but has no package-lock.json', () => {
    const source = fakeSource({
      a: { '1.2.0': lib('H5P.A', '1.2.0', [], { preloadedJs: [{ path: 'dist/a.js' }] }) },
    });
    expect(() => resolveWith(source)).toThrow(/no package-lock/);
  });

  it('[H5P-003] refuses a checkout that holds another version, and a library missing from the registry', () => {
    const wrong = fakeSource({ a: { HEAD: lib('H5P.A', '1.9.0') } });
    expect(() => resolveWith(wrong)).toThrow(/holds 1.9/);
    const missing = [{ machineName: 'H5P.Unknown', majorVersion: 1, minorVersion: 0 }];
    expect(() => resolveWith(wrong, registry, workDir(), missing)).toThrow(/not in the H5P registry/);
  });

  it('[H5P-003] a registry address that is not a GitHub https address never reaches the source', () => {
    // Arrange
    const addresses = [
      '--upload-pack=x',
      'file:///tmp/a',
      '/tmp/a',
      'http://github.com/h5p/a',
      `${GITHUB}a/b`,
    ];
    const source = fakeSource({ a: { '1.2.0': lib('H5P.A', '1.2.0') } });
    // Act and assert
    for (const url of addresses) {
      const odd = { ...registry, 'H5P.A': { repo: { url } } };
      const resolve = () => resolveWith(source, odd);
      expect(resolve, url).toThrow(/^repository .* does not have the form a library source may have$/);
    }
    expect(source.asked).toEqual([]);
  });

  it('[H5P-003] a dependency whose name or version is not a plain one reaches no folder and no source', () => {
    // Arrange: the folder beside the work folder that a name with `../` would be joined to
    const work = workDir();
    const outside = join(work, '..', `beside-${process.pid}-1.0`);
    dirs.push(outside);
    const odd = [
      { machineName: `../beside-${process.pid}`, majorVersion: 1, minorVersion: 0 },
      { machineName: 'H5P.B', majorVersion: '../x', minorVersion: 0 },
      { machineName: 'H5P..B', majorVersion: 1, minorVersion: 0 },
    ];
    // Act and assert
    for (const dependency of odd) {
      const source = fakeSource({
        a: { '1.2.0': { ...lib('H5P.A', '1.2.0'), preloadedDependencies: [dependency] } },
        b: { HEAD: lib('H5P.B', '1.0.0') },
      });
      const named = { ...registry, [dependency.machineName]: { repo: { url: `${GITHUB}b` } } };
      const resolve = () => resolveWith(source, named, work);
      expect(resolve, JSON.stringify(dependency)).toThrow(/does not have the form a library source may have/);
      expect(source.asked).toEqual([`${GITHUB}a`, `${GITHUB}a`]);
    }
    expect(existsSync(outside)).toBe(false);
  });
});
