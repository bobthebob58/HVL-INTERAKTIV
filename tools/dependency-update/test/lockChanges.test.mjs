/**
 * Tests how the apply command compares lock files (D-215): which entries an update changed, added or removed, and
 * where our lock file differs from another one for the same versions, ignoring how a workspace spells a version.
 *
 * Spec: NFR-009, SEC-007
 */
import { describe, expect, it } from 'vitest';
import { lockChanges, lockDifferences, lockEntryName } from '../lockChanges.mjs';

const entry = (version, extra = {}) => ({
  version,
  resolved: `https://registry.npmjs.org/x/-/x-${version}.tgz`,
  integrity: `sha512-${version}`,
  ...extra,
});
const lock = (packages) => ({ name: 'root', lockfileVersion: 3, packages });
const BEFORE = lock({
  '': { name: 'root', workspaces: ['apps/*'] },
  'apps/server': { name: 'server', dependencies: { '@fastify/busboy': '3.2.6' } },
  'node_modules/@fastify/busboy': entry('3.2.6'),
  'node_modules/a': entry('1.0.0'),
  'node_modules/gone': entry('2.0.0'),
  'apps/web/node_modules/a': entry('0.9.0'),
});
const AFTER = lock({
  '': { name: 'root', workspaces: ['apps/*'] },
  'apps/server': { name: 'server', dependencies: { '@fastify/busboy': '3.2.7' } },
  'node_modules/@fastify/busboy': entry('3.2.7'),
  'node_modules/a': entry('1.1.0'),
  'node_modules/new': entry('1.0.0'),
  'apps/web/node_modules/a': entry('0.9.0'),
});

describe('[NFR-009] the lock-file entries an update changed', () => {
  it('[NFR-009] an entry is named by the folder after its last node_modules', () => {
    expect(lockEntryName('node_modules/@fastify/busboy', {})).toBe('@fastify/busboy');
    expect(lockEntryName('apps/web/node_modules/a/node_modules/b', {})).toBe('b');
    expect(lockEntryName('apps/server', { name: 'server' })).toBe('server');
  });

  it('[NFR-009] changed, added and removed entries are listed with from and to', () => {
    expect(lockChanges(BEFORE, AFTER)).toEqual([
      { path: 'node_modules/@fastify/busboy', name: '@fastify/busboy', from: '3.2.6', to: '3.2.7' },
      { path: 'node_modules/a', name: 'a', from: '1.0.0', to: '1.1.0' },
      { path: 'node_modules/gone', name: 'gone', from: '2.0.0', to: undefined },
      { path: 'node_modules/new', name: 'new', from: undefined, to: '1.0.0' },
    ]);
  });

  it('[SEC-007] an entry whose version stays but whose integrity or address changes is listed', () => {
    const after = lock({
      ...BEFORE.packages,
      'node_modules/a': entry('1.0.0', { integrity: 'sha512-other' }),
    });
    expect(lockChanges(BEFORE, after)).toEqual([
      { path: 'node_modules/a', name: 'a', from: '1.0.0', to: '1.0.0' },
    ]);
  });
});

describe('[NFR-009] our lock file against another one for the same versions', () => {
  it('[NFR-009] a workspace spelling «^1.2.3» against «1.2.3» is not a difference', () => {
    // Act
    const theirs = lock({
      ...AFTER.packages,
      'apps/server': { name: 'server', dependencies: { '@fastify/busboy': '^3.2.7' } },
    });
    // Assert
    expect(lockDifferences(AFTER, theirs)).toEqual([]);
  });

  it('[SEC-007] a workspace spelling «~1.2.3» against «1.2.3» is a difference, since only Dependabot’s «^» is ignored', () => {
    const theirs = lock({
      ...AFTER.packages,
      'apps/server': { name: 'server', dependencies: { '@fastify/busboy': '~3.2.7' } },
    });
    expect(lockDifferences(AFTER, theirs)).toEqual([
      { path: 'apps/server', name: 'server', fields: ['dependencies'] },
    ]);
  });

  it('[SEC-007] a version, an address or an integrity that differs, and an entry only one side has, are reported', () => {
    // Act
    const theirs = lock({
      ...AFTER.packages,
      'node_modules/a': entry('1.1.0', { resolved: 'https://example.org/a.tgz' }),
      'node_modules/@fastify/busboy': entry('3.2.7', { integrity: 'sha512-other' }),
      'apps/server': { name: 'server', dependencies: { '@fastify/busboy': '^3.2.8' } },
      'node_modules/extra': entry('1.0.0'),
    });
    delete theirs.packages['node_modules/new'];
    // Assert
    expect(lockDifferences(AFTER, theirs)).toEqual([
      { path: 'apps/server', name: 'server', fields: ['dependencies'] },
      { path: 'node_modules/@fastify/busboy', name: '@fastify/busboy', fields: ['integrity'] },
      { path: 'node_modules/a', name: 'a', fields: ['resolved'] },
      { path: 'node_modules/extra', name: 'extra', fields: ['only in theirs'] },
      { path: 'node_modules/new', name: 'new', fields: ['only in ours'] },
    ]);
  });
});
