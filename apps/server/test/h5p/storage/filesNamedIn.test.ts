/**
 * Tests of the one question «which stored files do these parameters name».
 *
 * Spec: H5P-006
 */
import { describe, expect, it } from 'vitest';
import { filesNamedIn } from '../../../src/h5p/storage/filesNamedIn.js';

describe('[H5P-006] the files that parameters name', () => {
  it('[H5P-006] are those whose name is the whole of a text, at any depth and in any content type', () => {
    // Arrange
    const isNamed = filesNamedIn({
      media: { file: { path: 'images/one.png' } },
      pieces: [{ library: 'H5P.Video 1.6', params: { sources: [{ path: 'videos/two.mp4' }] } }],
      text: '<p>images/inside-a-text.png</p>',
      'images/a-field.png': 1,
      nothing: null,
    });
    const [stored, other] = [
      ['images/one.png', 'videos/two.mp4'],
      ['images/inside-a-text.png', 'images/a-field.png', 'one.png', ''],
    ];
    // Act
    const named = [...stored, ...other].filter(isNamed);
    // Assert
    expect(named).toEqual(stored);
  });

  it('[H5P-006] are none in parameters that are not there', () => {
    expect([undefined, null, {}, 7].map((params) => filesNamedIn(params)('images/one.png'))).toEqual([
      false,
      false,
      false,
      false,
    ]);
  });

  it('[H5P-006] are found however deep the parameters are nested', () => {
    let params: unknown = 'images/deep.png';
    for (let depth = 0; depth < 100_000; depth += 1) params = [params];
    expect(filesNamedIn(params)('images/deep.png')).toBe(true);
  });
});
