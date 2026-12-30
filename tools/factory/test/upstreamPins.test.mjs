/**
 * Tests that the pins are read from the repository's own files (D-185): the server's two packages, H5P Core, the editor,
 * the H5P libraries and the Scorecard image; which tags count as newer releases; and that a pin which cannot be read is
 * named, never dropped.
 *
 * Spec: NFR-009
 */
import { cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';
import { newerVersions, readPins } from '../upstreamPins.mjs';
import { upstreamFacts } from '../upstreamReleases.mjs';

const ROOT = new URL('../../../', import.meta.url);
const serverPackage = JSON.parse(readFileSync(new URL('apps/server/package.json', ROOT), 'utf8'));
/** Nothing could be read upstream. */
const NOTHING_READ = { npm: new Map(), tags: new Map(), heads: new Map() };
const watched = (facts) => facts.filter((fact) => fact.section === 'watch').map((fact) => fact.text);

describe('[NFR-009] the pins are read from the repository’s own files', () => {
  it('[NFR-009] the server’s two packages, H5P Core, the editor, the libraries and the Scorecard image', () => {
    // Act
    const pins = readPins(ROOT);
    // Assert
    expect(pins.npm).toEqual([
      {
        name: '@lumieducation/h5p-server',
        version: serverPackage.dependencies['@lumieducation/h5p-server'],
        decision: 'D-003',
      },
      { name: 'ltijs', version: serverPackage.dependencies.ltijs, decision: 'D-005' },
    ]);
    expect(pins.tagged.map((pin) => [pin.label, pin.version, pin.decision])).toEqual([
      ['H5P Core', '1.28.0', 'D-022'],
      ['OpenSSF Scorecard', 'v2.5.0', 'D-185'],
    ]);
    expect(pins.editor.commit).toMatch(/^[0-9a-f]{40}$/);
    expect(pins.libraries).toHaveLength(108);
    expect(pins.unreadable).toEqual([]);
  });

  it('[NFR-009] only release versions count, compared number by number', () => {
    // Act and assert
    expect(
      newerVersions('1.28.9', ['1.28.10', '1.28.9', '1.27.99', 'wp-1.30.0', '1.29.0-beta.1', 'v1.29.0']),
    ).toEqual(['v1.29.0', '1.28.10']);
    expect(newerVersions('v2.5.0', ['v2.4.4', 'v2.5.0'])).toEqual([]);
    expect(newerVersions('0.3.25', ['0.3.30', '1.3.17'], { sameMajor: true })).toEqual(['0.3.30']);
  });

  it('[NFR-009] with the real pins, H5P Core’s tags for Moodle and WordPress are no newer Core, a plain tag is', () => {
    // Arrange
    const pins = readPins(ROOT);
    const core = pins.tagged.find((pin) => pin.label === 'H5P Core');
    const coreLine = (tags) =>
      upstreamFacts(pins, { ...NOTHING_READ, tags: new Map([[core.repository, tags]]) }).filter((fact) =>
        fact.text.includes('H5P Core'),
      );
    // Act and assert
    const text = `No newer release of H5P Core (${core.version}).`;
    expect(coreLine([core.version, 'moodle-1.99.2', 'wp-1.99.0'])).toEqual([
      { section: 'fine', topic: 'Newer releases', text },
    ]);
    expect(coreLine([core.version, '1.99.0'])).toEqual([
      expect.objectContaining({ section: 'watch', text: expect.stringContaining('H5P Core 1.99.0 is out') }),
    ]);
  });

  it('[NFR-009] a pin that cannot be read is named, never dropped and never a crash', () => {
    // Arrange
    const root = mkdtempSync(join(tmpdir(), 'factory-pins-'));
    const files = [
      'apps/server/package.json',
      'tools/h5p-libraries/libraries.manifest.json',
      'tools/h5p-libraries/held-libraries.json',
      'tools/h5p-core/fetchCoreClients.sh',
      '.github/workflows/factory.yml',
    ];
    for (const path of files) {
      mkdirSync(dirname(join(root, path)), { recursive: true });
      cpSync(new URL(path, ROOT), join(root, path));
    }
    const core = join(root, 'tools/h5p-core/fetchCoreClients.sh');
    writeFileSync(
      core,
      readFileSync(core, 'utf8').replace(/^CORE_REPO=.*$/m, "readonly CORE_REPO='elsewhere'"),
    );
    const workflow = join(root, '.github/workflows/factory.yml');
    writeFileSync(
      workflow,
      readFileSync(workflow, 'utf8').replace(/(scorecard-action@sha256:\w+) # v(\S+)$/m, '$1 # $2 (D-185)'),
    );
    // Act
    const pins = readPins(pathToFileURL(`${root}/`));
    const facts = upstreamFacts(pins, NOTHING_READ);
    // Assert
    expect(pins.unreadable).toEqual([
      { label: 'H5P Core', file: 'tools/h5p-core/fetchCoreClients.sh' },
      { label: 'OpenSSF Scorecard', file: '.github/workflows/factory.yml' },
    ]);
    expect(watched(facts)).toContain(
      'The pins of H5P Core (tools/h5p-core/fetchCoreClients.sh) and OpenSSF Scorecard ' +
        '(.github/workflows/factory.yml) could not be read; their releases were not compared.',
    );
  });
});
