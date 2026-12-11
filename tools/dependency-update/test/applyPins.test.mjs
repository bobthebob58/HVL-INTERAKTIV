/**
 * Tests how the apply command writes a pin (D-215): every place a manifest pins the package gets the exact version,
 * the file keeps its formatting and passes the pin check, and an action is rewritten in every workflow that uses it.
 *
 * Spec: NFR-009, SEC-007
 */
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { loosePins } from '../../dependency-check/checkPins.mjs';
import { plannedWrites, readRepositoryPins, withPackagePin, writePlanned } from '../applyPins.mjs';

const OLD = 'b'.repeat(40);
const NEW = 'c'.repeat(40);
const MANIFEST = `${JSON.stringify(
  {
    name: 'server',
    dependencies: { '@fastify/busboy': '3.2.6', zod: '4.1.0' },
    devDependencies: { '@fastify/busboy': '3.2.6', vitest: '4.0.0' },
    peerDependencies: { zod: '4.1.0' },
  },
  null,
  2,
)}\n`;
const WORKFLOW = `jobs:\n  a:\n    steps:\n      - uses: actions/setup-node@${OLD} # v7.1.0\n`;

/** A small repository in a temporary folder. */
function fakeRepository() {
  const root = mkdtempSync(join(tmpdir(), 'apply-pins-'));
  const files = {
    'package.json': `${JSON.stringify({ name: 'root', devDependencies: { prettier: '3.6.0' } }, null, 2)}\n`,
    'apps/server/package.json': MANIFEST,
    '.github/workflows/ci.yml': WORKFLOW,
    '.github/workflows/audit.yml': WORKFLOW,
  };
  for (const [file, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), text);
  }
  return root;
}

describe('[NFR-009] writing the pins', () => {
  it('[NFR-009] a manifest that pins the package in two places gets both, and nothing else changes', () => {
    // Act
    const text = withPackagePin(MANIFEST, '@fastify/busboy', '3.2.7');
    const manifest = JSON.parse(text);
    // Assert
    expect(manifest.dependencies['@fastify/busboy']).toBe('3.2.7');
    expect(manifest.devDependencies['@fastify/busboy']).toBe('3.2.7');
    expect(text).toBe(MANIFEST.replaceAll('"@fastify/busboy": "3.2.6"', '"@fastify/busboy": "3.2.7"'));
  });

  it('[SEC-007] the written manifest passes loosePins', () => {
    const text = withPackagePin(MANIFEST, 'zod', '4.2.0');
    expect(loosePins('apps/server/package.json', JSON.parse(text))).toEqual([]);
    expect(JSON.parse(text).peerDependencies.zod).toBe('4.1.0');
    expect(() => withPackagePin(MANIFEST, 'zod', '^4.2.0')).toThrow(/plain/);
  });

  it('[NFR-009] the pins are read from every manifest and every workflow', () => {
    // Act
    const pins = readRepositoryPins(fakeRepository());
    // Assert
    expect(pins.packages.get('@fastify/busboy')).toEqual([
      { file: 'apps/server/package.json', field: 'dependencies', version: '3.2.6' },
      { file: 'apps/server/package.json', field: 'devDependencies', version: '3.2.6' },
    ]);
    expect(pins.packages.get('prettier')).toEqual([
      { file: 'package.json', field: 'devDependencies', version: '3.6.0' },
    ]);
    expect(pins.packages.has('zod')).toBe(true);
    expect(pins.actions.get('actions/setup-node')).toEqual([
      { action: 'actions/setup-node', commit: OLD, version: '7.1.0', files: expect.any(Array) },
    ]);
  });

  it('[NFR-009] every file is worked out before any is written, and an action changes in every workflow', () => {
    // Act
    const root = fakeRepository();
    const pins = readRepositoryPins(root);
    const updates = [
      { kind: 'package', name: '@fastify/busboy', to: '3.2.7', pins: pins.packages.get('@fastify/busboy') },
      { kind: 'package', name: 'zod', to: '4.2.0', pins: pins.packages.get('zod') },
      {
        kind: 'action',
        name: 'actions/setup-node',
        to: '7.2.0',
        commit: NEW,
        files: ['.github/workflows/ci.yml', '.github/workflows/audit.yml'],
      },
    ];
    const writes = plannedWrites(root, updates);
    const before = readFileSync(join(root, 'apps/server/package.json'), 'utf8');
    writePlanned(root, writes);
    // Assert
    expect(writes.map((each) => each.file)).toEqual([
      'apps/server/package.json',
      '.github/workflows/ci.yml',
      '.github/workflows/audit.yml',
    ]);
    expect(before).toBe(MANIFEST);
    const server = JSON.parse(readFileSync(join(root, 'apps/server/package.json'), 'utf8'));
    expect(server.dependencies).toEqual({ '@fastify/busboy': '3.2.7', zod: '4.2.0' });
    for (const file of ['ci.yml', 'audit.yml'])
      expect(readFileSync(join(root, '.github/workflows', file), 'utf8')).toContain(
        `setup-node@${NEW} # v7.2.0`,
      );
  });
});
