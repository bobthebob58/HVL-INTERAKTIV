/**
 * Tests the newer releases in the weekly facts (D-185): the pins are read from the repository's own files, and each
 * newer release is listed with the decision whose local fixes it would need rechecked. The releases are passed in, so
 * these tests need no network.
 *
 * Spec: NFR-009
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { newerVersions, readPins } from '../upstreamPins.mjs';
import { upstreamFacts } from '../upstreamReleases.mjs';

const ROOT = new URL('../../../', import.meta.url);
const serverPackage = JSON.parse(readFileSync(new URL('apps/server/package.json', ROOT), 'utf8'));
const EDITOR = 'https://github.com/h5p/h5p-editor-php-library';
const PINS = {
  npm: [
    { name: '@lumieducation/h5p-server', version: '10.0.4', decision: 'D-003' },
    { name: 'ltijs', version: '7.0.7', decision: 'D-005' },
  ],
  tagged: [
    {
      label: 'H5P Core',
      repository: 'https://github.com/h5p/h5p-php-library',
      version: '1.28.0',
      decision: 'D-022',
    },
    {
      label: 'OpenSSF Scorecard',
      repository: 'https://github.com/ossf/scorecard-action',
      version: 'v2.5.0',
      decision: 'D-185',
    },
  ],
  editor: { label: 'H5P editor', repository: EDITOR, commit: 'a'.repeat(40), decision: 'D-022' },
  libraries: [
    {
      machineName: 'H5P.Question',
      version: '1.5.47',
      repository: 'https://github.com/h5p/h5p-question',
      ref: 'refs/tags/1.5.47',
      commit: 'b'.repeat(40),
    },
    {
      machineName: 'H5P.Video',
      version: '1.6.80',
      repository: 'https://github.com/h5p/h5p-video',
      ref: 'refs/tags/1.6.80',
      commit: 'c'.repeat(40),
    },
    {
      machineName: 'H5P.Column',
      version: '1.22.0',
      repository: 'https://github.com/h5p/h5p-column',
      ref: 'HEAD',
      commit: 'd'.repeat(40),
    },
  ],
};
const CURRENT = {
  npm: new Map([
    ['@lumieducation/h5p-server', '10.0.4'],
    ['ltijs', '7.0.7'],
  ]),
  tags: new Map([
    ['https://github.com/h5p/h5p-php-library', ['1.27.0', '1.28.0', 'wp-1.9.0']],
    ['https://github.com/ossf/scorecard-action', ['v2.4.4', 'v2.5.0']],
    ['https://github.com/h5p/h5p-question', ['1.5.46', '1.5.47']],
    ['https://github.com/h5p/h5p-video', ['1.6.80']],
  ]),
  heads: new Map([
    [EDITOR, 'a'.repeat(40)],
    ['https://github.com/h5p/h5p-column', 'd'.repeat(40)],
  ]),
};
const bySection = (facts, section) =>
  facts.filter((fact) => fact.section === section).map((fact) => fact.text);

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
    expect(pins.libraries).toHaveLength(120);
  });

  it('[NFR-009] only release versions count, compared number by number', () => {
    // Act and assert
    expect(
      newerVersions('1.28.9', ['1.28.10', '1.28.9', '1.27.99', 'wp-1.30.0', '1.29.0-beta.1', 'v1.29.0']),
    ).toEqual(['v1.29.0', '1.28.10']);
    expect(newerVersions('v2.5.0', ['v2.4.4', 'v2.5.0'])).toEqual([]);
  });
});

describe('[NFR-009] newer releases in the weekly facts', () => {
  it('[NFR-009] when everything is current, each kind is fine', () => {
    // Act
    const facts = upstreamFacts(PINS, CURRENT);
    // Assert
    expect(bySection(facts, 'watch')).toEqual([]);
    expect(bySection(facts, 'fine')).toEqual([
      'No newer release of @lumieducation/h5p-server (10.0.4), ltijs (7.0.7), H5P Core (1.28.0) or OpenSSF Scorecard (v2.5.0).',
      'The H5P editor’s default branch is still at the pinned commit aaaaaaaa.',
      'No newer release of the 3 content-type libraries.',
    ]);
  });

  it('[NFR-009] a newer release is to watch, with the decision whose local fixes it would need rechecked', () => {
    // Arrange
    const latest = {
      npm: new Map([
        ['@lumieducation/h5p-server', '10.1.0'],
        ['ltijs', '7.0.7'],
      ]),
      tags: new Map([
        ...CURRENT.tags,
        ['https://github.com/h5p/h5p-php-library', ['1.28.0', '1.29.0']],
        ['https://github.com/h5p/h5p-question', ['1.5.47', '1.5.48']],
      ]),
      heads: new Map([
        [EDITOR, 'e'.repeat(40)],
        ['https://github.com/h5p/h5p-column', 'f'.repeat(40)],
      ]),
    };
    // Act
    const facts = upstreamFacts(PINS, latest);
    // Assert
    expect(bySection(facts, 'watch')).toEqual([
      '@lumieducation/h5p-server 10.1.0 is out (we pin 10.0.4): recheck the local fixes of D-003.',
      'H5P Core 1.29.0 is out (we pin 1.28.0): recheck the local fixes of D-022.',
      'The H5P editor’s default branch has moved past the pinned commit aaaaaaaa: recheck the local fixes of D-022.',
      '2 of 3 content-type libraries have a newer release (D-078): H5P.Question 1.5.47 → 1.5.48, H5P.Column 1.22.0 → newer commits.',
    ]);
  });

  it('[NFR-009] a library pinned at several versions is compared by its newest pin only', () => {
    // Arrange
    const older = { ...PINS.libraries[0], version: '1.4.9', ref: 'refs/tags/1.4.9', commit: '9'.repeat(40) };
    // Act
    const facts = upstreamFacts({ ...PINS, libraries: [older, ...PINS.libraries] }, CURRENT);
    // Assert
    expect(bySection(facts, 'watch')).toEqual([]);
    expect(bySection(facts, 'fine')).toContain('No newer release of the 3 content-type libraries.');
  });

  it('[NFR-009] at most ten libraries are named, and a source that could not be read is to watch', () => {
    // Arrange
    const libraries = Array.from({ length: 12 }, (_, i) => ({
      machineName: `H5P.Lib${i}`,
      version: '1.0.0',
      repository: `https://github.com/h5p/lib-${i}`,
      ref: 'refs/tags/1.0.0',
      commit: '0'.repeat(40),
    }));
    const tags = new Map(libraries.slice(0, 11).map((lib) => [lib.repository, ['1.0.0', '1.0.1']]));
    // Act
    const facts = upstreamFacts(
      { ...PINS, libraries },
      { ...CURRENT, tags: new Map([...CURRENT.tags, ...tags]) },
    );
    // Assert
    expect(bySection(facts, 'watch')).toEqual([
      expect.stringMatching(/^11 of 12 content-type libraries .*H5P\.Lib9 1\.0\.0 → 1\.0\.1, and 1 more\.$/),
      'The releases of 1 source could not be read this week: https://github.com/h5p/lib-11.',
    ]);
  });
});
