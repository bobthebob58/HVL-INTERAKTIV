/**
 * Tests the H5P libraries' part of the weekly facts: every pinned line is compared, a newer minor version is named as
 * not confirmed, tags of a repository whose library is pinned without one do not count, and a held library is not
 * offered again and is left out of the counts. The releases are passed in, so these tests need no network.
 *
 * Spec: NFR-009
 */
import { describe, expect, it } from 'vitest';
import { libraryFacts } from '../libraryReleases.mjs';

const pin = (machineName, version, ref = `refs/tags/${version}`) => ({
  machineName,
  version,
  repository: `https://github.com/h5p/${machineName}`,
  ref,
  commit: 'a'.repeat(40),
});
const LIBRARIES = [
  pin('H5P.CoursePresentation', '1.27.27'),
  pin('H5P.CoursePresentation', '1.28.25'),
  pin('H5P.Question', '1.5.47'),
  pin('H5P.RowColumn', '1.3.0', 'HEAD'),
  pin('H5P.Collage', '0.3.25'),
  pin('H5P.Essay', '1.5.20'),
];
const HELD = [
  { machineName: 'H5P.Question', line: '1.5', keep: '1.5.47', readUpTo: '1.5.57', decision: 'D-078' },
];
const tagsOf = (extra = {}) => {
  const added = { 'H5P.Collage': ['1.3.17'], 'H5P.RowColumn': ['1.18.1'], ...extra };
  return new Map(
    LIBRARIES.map(({ machineName, repository }) => [
      repository,
      [
        ...LIBRARIES.filter((l) => l.machineName === machineName).map((l) => l.version),
        ...(added[machineName] ?? []),
      ],
    ]),
  );
};
/** What is said when the five libraries that are not held have no newer release. */
const CURRENT = 'No newer release for the 5 H5P library pins that are not held back.';
const heads = new Map([['https://github.com/h5p/H5P.RowColumn', 'a'.repeat(40)]]);
const texts = (tags, section) =>
  libraryFacts({ libraries: LIBRARIES, held: HELD }, { heads, tags }, [])
    .filter((fact) => fact.section === section)
    .map((fact) => fact.text);

describe('[NFR-009] newer releases of the H5P libraries', () => {
  it('[NFR-009] a new release of an older pinned line is listed beside the library’s newest pin', () => {
    // Act
    const watch = texts(tagsOf({ 'H5P.CoursePresentation': ['1.27.28'] }), 'watch');
    // Assert
    expect(watch).toEqual([
      '1 of 5 H5P library pins that are not held back have a newer release (D-078): H5P.CoursePresentation 1.27.27 → 1.27.28.',
    ]);
  });

  it('[NFR-009] the tags of a library pinned without one, and a stray major, are left out', () => {
    // Act and assert
    expect(texts(tagsOf(), 'watch')).toEqual([]);
    expect(texts(tagsOf(), 'fine')).toEqual([CURRENT]);
  });

  it('[NFR-009] a newer minor version is named apart, as not confirmed', () => {
    expect(texts(tagsOf({ 'H5P.Essay': ['1.6.3', '1.6.4'] }), 'watch')).toEqual([
      'A newer minor version may be out (read from the tag’s name, not confirmed): H5P.Essay 1.5.20 → 1.6.4.',
    ]);
  });

  it('[NFR-009] a held library is fine until a release newer than the one the hold was decided on is out', () => {
    // Act and assert
    const read = tagsOf({ 'H5P.Question': ['1.5.57'] });
    expect(texts(read, 'watch')).toEqual([]);
    expect(texts(read, 'fine')).toEqual([
      CURRENT,
      'Held back on purpose (tools/h5p-libraries/held-libraries.json): H5P.Question 1.5.47 (D-078).',
    ]);
    expect(texts(tagsOf({ 'H5P.Question': ['1.5.57', '1.5.58'] }), 'watch')).toEqual([
      'A held H5P library has a newer release than the one its hold was decided on: ' +
        'H5P.Question 1.5.47 → 1.5.58 (held after 1.5.57, D-078).',
    ]);
    expect(texts(tagsOf({ 'H5P.Question': ['1.5.57', '1.5.58'] }), 'fine')).toEqual([CURRENT]);
  });

  it('[NFR-009] a tag with four numbers is no release: it is not listed, and hides neither a release nor a hold', () => {
    // Arrange
    const four = { 'H5P.Question': ['1.5.57', '1.5.57.1'], 'H5P.Essay': ['1.5.20.1'] };
    // Act and assert
    expect(texts(tagsOf(four), 'watch')).toEqual([]);
    expect(texts(tagsOf(four), 'fine')).toEqual([
      CURRENT,
      expect.stringMatching(/^Held back on purpose .*: H5P\.Question 1\.5\.47 \(D-078\)\.$/),
    ]);
    expect(texts(tagsOf({ 'H5P.Essay': ['1.5.21', '1.5.21.1'] }), 'watch')).toEqual([
      expect.stringMatching(/: H5P\.Essay 1\.5\.20 → 1\.5\.21\.$/),
    ]);
  });
});
