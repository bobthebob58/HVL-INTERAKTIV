/**
 * Tests the newer releases in the weekly facts (D-185): each newer release than a pin is listed with the decision
 * whose local fixes it would need rechecked. The releases are passed in, so these tests need no network.
 *
 * Spec: NFR-009
 */
import { describe, expect, it } from 'vitest';
import { upstreamFacts } from '../upstreamReleases.mjs';

const EDITOR = 'https://github.com/h5p/h5p-editor-php-library';
const library = (machineName, version, repository, ref, commit) => ({
  machineName,
  version,
  repository,
  ref,
  commit,
});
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
    library(
      'H5P.Question',
      '1.5.47',
      'https://github.com/h5p/h5p-question',
      'refs/tags/1.5.47',
      'b'.repeat(40),
    ),
    library('H5P.Video', '1.6.80', 'https://github.com/h5p/h5p-video', 'refs/tags/1.6.80', 'c'.repeat(40)),
    library('H5P.Column', '1.22.0', 'https://github.com/h5p/h5p-column', 'HEAD', 'd'.repeat(40)),
  ],
  unreadable: [],
};
const CURRENT = {
  npm: new Map([
    ['@lumieducation/h5p-server', '10.0.4'],
    ['ltijs', '7.0.7'],
  ]),
  tags: new Map([
    ['https://github.com/h5p/h5p-php-library', ['1.27.0', '1.28.0', 'wp-1.9.0', 'moodle-1.28.2']],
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

describe('[NFR-009] newer releases in the weekly facts', () => {
  it('[NFR-009] when everything is current, each kind is fine', () => {
    // Act
    const facts = upstreamFacts(PINS, CURRENT);
    // Assert
    expect(bySection(facts, 'watch')).toEqual([]);
    expect(bySection(facts, 'fine')).toEqual([
      'No newer release of @lumieducation/h5p-server (10.0.4), ltijs (7.0.7), H5P Core (1.28.0) or OpenSSF Scorecard (v2.5.0).',
      'The H5P editor’s default branch is still at the pinned commit aaaaaaaa.',
      'No newer release for the 3 H5P library pins that are not held back.',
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
        ['https://github.com/h5p/h5p-php-library', ['1.28.0', '1.28.1', 'moodle-1.28.2']],
        ['https://github.com/h5p/h5p-question', ['1.5.47', '1.5.48', '2.0.0']],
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
      'H5P Core 1.28.1 is out (we pin 1.28.0): recheck the local fixes of D-022.',
      'The H5P editor’s default branch has moved past the pinned commit aaaaaaaa: recheck the local fixes of D-022.',
      '2 of 3 H5P library pins that are not held back have a newer release (D-078): H5P.Question 1.5.47 → 1.5.48, H5P.Column 1.22.0 → newer commits.',
    ]);
  });

  it('[NFR-009] every library with a newer release is named, and a source that could not be read is to watch', () => {
    // Arrange
    const libraries = Array.from({ length: 12 }, (_, i) =>
      library(`H5P.Lib${i}`, '1.0.0', `https://github.com/h5p/lib-${i}`, 'refs/tags/1.0.0', '0'.repeat(40)),
    );
    const tags = new Map(libraries.slice(0, 11).map((lib) => [lib.repository, ['1.0.0', '1.0.1']]));
    // Act
    const facts = upstreamFacts(
      { ...PINS, libraries },
      { ...CURRENT, tags: new Map([...CURRENT.tags, ...tags]) },
    );
    // Assert
    expect(bySection(facts, 'watch')).toEqual([
      expect.stringMatching(
        /^11 of 12 H5P library pins .*H5P\.Lib9 1\.0\.0 → 1\.0\.1, H5P\.Lib10 1\.0\.0 → 1\.0\.1\.$/,
      ),
      'The releases of 1 source could not be read this week: https://github.com/h5p/lib-11.',
    ]);
  });
});
