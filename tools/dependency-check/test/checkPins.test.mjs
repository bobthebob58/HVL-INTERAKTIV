/**
 * Tests for the exact-pin check on every workspace manifest.
 *
 * Spec: SEC-007
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loosePins, manifestPaths, overridesApartFromPins, pinProblems } from '../checkPins.mjs';

describe('[SEC-007] exact dependency pins', () => {
  it('[SEC-007] accepts exact versions, including pre-releases', () => {
    const manifest = { dependencies: { a: '1.2.3', b: '7.0.0-rc.1' }, overrides: { c: '1.13.8' } };
    expect(loosePins('package.json', manifest)).toEqual([]);
  });

  it('[SEC-007] rejects ranges, tags, wildcards and URLs in every dependency field', () => {
    // Arrange
    const manifest = {
      dependencies: { caret: '^1.2.3' },
      devDependencies: { tilde: '~1.2.3', tag: 'latest' },
      optionalDependencies: { star: '*' },
      peerDependencies: { range: '>=1.0.0' },
      overrides: { git: 'github:x/y' },
    };
    // Act and assert
    expect(loosePins('apps/server/package.json', manifest)).toEqual([
      'apps/server/package.json: dependencies.caret is ""^1.2.3""; pin an exact version',
      'apps/server/package.json: devDependencies.tilde is ""~1.2.3""; pin an exact version',
      'apps/server/package.json: devDependencies.tag is ""latest""; pin an exact version',
      'apps/server/package.json: optionalDependencies.star is ""*""; pin an exact version',
      'apps/server/package.json: peerDependencies.range is "">=1.0.0""; pin an exact version',
      'apps/server/package.json: overrides.git is ""github:x/y""; pin an exact version',
    ]);
  });

  it('[SEC-007] checks every leaf of overrides scoped to a parent package', () => {
    expect(loosePins('package.json', { overrides: { parent: { express: '4.22.3' } } })).toEqual([]);
    expect(loosePins('package.json', { overrides: { a: { b: '^1.0.0', c: { d: '~2.0.0' } } } })).toEqual([
      'package.json: overrides.a.b is ""^1.0.0""; pin an exact version',
      'package.json: overrides.a.c.d is ""~2.0.0""; pin an exact version',
    ]);
  });

  it('[SEC-007] passes on this repository', () => {
    const root = fileURLToPath(new URL('../../../', import.meta.url));
    const files = manifestPaths(root);
    expect(files).toContain('apps/server/package.json');
    expect(files.flatMap((f) => loosePins(f, JSON.parse(readFileSync(join(root, f), 'utf8'))))).toEqual([]);
  });

  it('[SEC-007] refuses a root override that differs from the version a manifest names itself', () => {
    // Arrange: the installed version is the override's, so each of these manifests names a version nobody runs
    const manifests = [
      {
        file: 'package.json',
        manifest: { overrides: { client: '6.4.0', other: '1.0.0' }, devDependencies: { client: '6.3.0' } },
      },
      { file: 'apps/server/package.json', manifest: { dependencies: { client: '6.5.0' } } },
      {
        file: 'apps/web/package.json',
        manifest: { devDependencies: { client: '6.4.1' }, optionalDependencies: { other: '2.0.0' } },
      },
    ];
    // Act
    const problems = overridesApartFromPins(manifests);
    // Assert
    const rest = "; the installed version is the override's: change both together";
    expect(problems).toEqual([
      `package.json: devDependencies.client is "6.3.0" but package.json overrides.client is "6.4.0"${rest}`,
      `apps/server/package.json: dependencies.client is "6.5.0" but package.json overrides.client is "6.4.0"${rest}`,
      `apps/web/package.json: devDependencies.client is "6.4.1" but package.json overrides.client is "6.4.0"${rest}`,
      `apps/web/package.json: optionalDependencies.other is "2.0.0" but package.json overrides.other is "1.0.0"${rest}`,
    ]);
  });

  it.each([
    ['a key with a range', { 'client@6': '6.3.0' }, 'overrides.client@6'],
    ['a scoped name with a range', { '@scope/client@^6.0.0': '6.3.0' }, 'overrides.@scope/client@^6.0.0'],
    ['the package itself inside an object', { client: { '.': '6.3.0', child: '1.0.0' } }, 'overrides.client'],
    [
      "an entry under the workspace's own name",
      { '@hvl/server': { client: '6.3.0' } },
      'overrides.@hvl/server.client',
    ],
  ])('[SEC-007] refuses a differing override written as %s', (_form, overrides, path) => {
    // Arrange: the server's manifest pins 6.4.0, the override says 6.3.0
    const name = Object.keys(overrides)[0]?.startsWith('@scope') ? '@scope/client' : 'client';
    const manifests = [
      { file: 'package.json', manifest: { overrides } },
      {
        file: 'apps/server/package.json',
        manifest: { name: '@hvl/server', dependencies: { [name]: '6.4.0' } },
      },
    ];
    // Act
    const problems = overridesApartFromPins(manifests);
    // Assert
    expect(problems).toEqual([
      `apps/server/package.json: dependencies.${name} is "6.4.0" but package.json ${path} is "6.3.0"; ` +
        "the installed version is the override's: change both together",
    ]);
  });

  it('[SEC-007] accepts an override equal to the pin, one no manifest names, and one scoped to a parent', () => {
    // Arrange: `parent` and `tool` are both named by a manifest, at versions the scoped entry does not touch
    const manifests = [
      {
        file: 'package.json',
        manifest: {
          overrides: {
            client: '6.4.0',
            deep: '2.0.0',
            parent: { tool: '1.0.0' },
            '@hvl/web': { client: '6.4.0' },
          },
        },
      },
      {
        file: 'apps/server/package.json',
        manifest: { name: '@hvl/server', dependencies: { client: '6.4.0', parent: '9.0.0' } },
      },
      {
        file: 'apps/web/package.json',
        manifest: { name: '@hvl/web', devDependencies: { tool: '3.0.0', client: '6.4.0' } },
      },
    ];
    // Act and assert
    expect(overridesApartFromPins(manifests)).toEqual([]);
  });

  it("[SEC-007] accepts an override for another major line, and a workspace's own entry before the general one", () => {
    // Arrange: npm applies `client@5` to no 6.x copy, and takes the entry under the workspace's own name first
    const manifests = [
      {
        file: 'package.json',
        manifest: { overrides: { 'client@5': '5.9.0', tool: '6.4.0', '@hvl/web': { tool: '5.0.0' } } },
      },
      {
        file: 'apps/server/package.json',
        manifest: { name: '@hvl/server', dependencies: { client: '6.4.0' } },
      },
      { file: 'apps/web/package.json', manifest: { name: '@hvl/web', dependencies: { tool: '5.0.0' } } },
    ];
    // Act and assert
    expect(overridesApartFromPins(manifests)).toEqual([]);
  });

  it("[SEC-007] a workspace's own entry for another major line leaves the general entry in force", () => {
    // Arrange: `odd` is pinned with a number, which the loose-pin rule refuses and this rule leaves alone
    const manifests = [
      {
        file: 'package.json',
        manifest: {
          overrides: { client: '6.3.0', 'odd@6': '6.1.0', '@hvl/server': { 'client@5': '5.0.0' } },
        },
      },
      {
        file: 'apps/server/package.json',
        manifest: { name: '@hvl/server', dependencies: { client: '6.4.0', odd: 6 } },
      },
    ];
    // Act
    const problems = overridesApartFromPins(manifests);
    // Assert
    expect(problems).toEqual([
      'apps/server/package.json: dependencies.client is "6.4.0" but package.json overrides.client is "6.3.0"; ' +
        "the installed version is the override's: change both together",
    ]);
  });

  it('[SEC-007] the check lists the loose pins and the differing overrides together, one message per fault', () => {
    const manifests = [
      { file: 'package.json', manifest: { overrides: { client: '6.4.0', loose: '^1.0.0' } } },
      { file: 'apps/server/package.json', manifest: { dependencies: { client: '6.5.0', loose: '1.2.0' } } },
    ];
    expect(pinProblems(manifests).map((problem) => problem.split(':')[1]?.trim().split(' ')[0])).toEqual([
      'overrides.loose',
      'dependencies.client',
    ]);
  });

  it('[SEC-007] on this repository every override agrees with the manifests', () => {
    const root = fileURLToPath(new URL('../../../', import.meta.url));
    const manifests = manifestPaths(root).map((file) => ({
      file,
      manifest: JSON.parse(readFileSync(join(root, file), 'utf8')),
    }));
    expect(overridesApartFromPins(manifests)).toEqual([]);
  });
});
