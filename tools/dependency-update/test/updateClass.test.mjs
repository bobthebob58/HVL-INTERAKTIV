/**
 * Tests the class of an update (D-215): a package of which the lock file keeps any copy in a production install is
 * code that runs, because that is what the image holds; any other direct pin is used only by the checks, the tests
 * and the build; actions and images are build steps. Reads the real lock file, and a small made-up one.
 *
 * Spec: NFR-009, SEC-007
 */
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';
import { CLASS_HEADINGS, pinClass, runningPackages } from '../updateClass.mjs';

const ROOT = new URL('../../../', import.meta.url);

/** A made-up repository with the given manifests and lock-file entries. */
function madeUpRoot(manifests, lockPackages) {
  const folder = mkdtempSync(join(tmpdir(), 'update-class-'));
  for (const [path, manifest] of Object.entries(manifests)) {
    mkdirSync(join(folder, path), { recursive: true });
    writeFileSync(join(folder, path, 'package.json'), JSON.stringify(manifest));
  }
  const lock = lockPackages === undefined ? {} : { packages: lockPackages };
  writeFileSync(join(folder, 'package-lock.json'), JSON.stringify(lock));
  return pathToFileURL(`${folder}/`);
}

describe('[NFR-009] the class of an update', () => {
  it('[SEC-007] in today’s repository every package the image keeps is code that runs, jose among them', () => {
    // Act
    const running = runningPackages(ROOT);
    const classOf = (name) => pinClass({ name, kind: 'npm' }, running);
    // Assert
    expect(['playwright-core', 'next', '@fastify/busboy', 'jose'].map(classOf)).toEqual([
      'runs',
      'runs',
      'runs',
      'runs',
    ]);
    expect(['eslint', 'prettier'].map(classOf)).toEqual(['tools', 'tools']);
  });

  it('[SEC-007] a package is code that runs when the lock file keeps any copy of it in a production install', () => {
    // Arrange
    const root = madeUpRoot(
      { '.': { name: 'top', devDependencies: { tester: '1.0.0' } } },
      {
        '': { name: 'top' },
        'node_modules/kept': { version: '1.0.0' },
        'node_modules/nested': { version: '2.0.0', dev: true },
        'node_modules/other/node_modules/nested': { version: '1.0.0' },
        'node_modules/@scope/scoped': { version: '3.0.0' },
        'node_modules/tester': { version: '1.0.0', dev: true },
        'apps/web/node_modules/tester': { version: '0.9.0', dev: true },
        'node_modules/stray': { version: '1.0.0', extraneous: true },
        'node_modules/x-jose': { version: '1.0.0' },
        'node_modules/@scope/jose': { version: '1.0.0' },
        'node_modules/jose': { version: '6.0.0', dev: true },
      },
    );
    // Act
    const running = runningPackages(root);
    // Assert
    expect([...running].sort()).toEqual(['@scope/jose', '@scope/scoped', 'kept', 'nested', 'x-jose']);
    expect(pinClass({ name: 'jose', kind: 'npm' }, running)).toBe('tools');
    expect(pinClass({ name: 'tester', kind: 'npm' }, running)).toBe('tools');
  });

  it('[SEC-007] a lock file that cannot be read stops the command instead of calling everything tools', () => {
    // Arrange
    const missing = madeUpRoot({ '.': { name: 'top' } }, {});
    const empty = madeUpRoot({ '.': { name: 'top' } }, undefined);
    // Act and Assert
    expect(() => runningPackages(empty)).toThrow(/package-lock\.json/);
    expect(() => runningPackages(new URL('no-such-folder/', missing))).toThrow();
  });

  it('[NFR-009] actions and images are build steps, and each class has a plain heading', () => {
    expect(pinClass({ name: 'actions/setup-node', kind: 'action' }, new Set(['actions/setup-node']))).toBe(
      'build',
    );
    expect(pinClass({ name: 'ubuntu', kind: 'image' }, new Set())).toBe('build');
    expect(CLASS_HEADINGS).toEqual({
      tools: 'Tools only',
      runs: 'Code that runs',
      build: 'Build steps and images',
    });
  });
});
