/**
 * Unit tests of the look for lost files after a stored save: what counts as lost, and a look that fails, which leaves
 * the save's answer as it is and is reported by its kind alone.
 *
 * Spec: H5P-006, DATA-009
 */
import { describe, expect, it, vi } from 'vitest';
import { findLostFiles, noteLostFiles, trackLostFiles, type LostFile } from '../../src/h5p/lostFiles.js';
import type { FileReference } from '../../src/h5p/savedFilePathGuard.js';

/** A place as Lumi's scanner gives it, whose parameters now hold `path`. */
const place = (path: string, jsonPath = '$.media', mimeType = 'image/png') =>
  ({ context: { params: { path }, jsonPath }, mimeType }) as unknown as FileReference;
const lostAt = (...places: FileReference[]) =>
  findLostFiles(places, {}, ['images/a.png']).map(({ jsonPath }) => jsonPath);

describe('[H5P-006] the look for lost files', () => {
  it('[H5P-006] finds an emptied place and a name no file has, and no web address', () => {
    expect(
      lostAt(
        place('images/a.png', '$.kept'),
        place('', '$.emptied'),
        place('images/b.png', '$.named'),
        place('https://example.org/a.png', '$.web'),
        place('youtu.be/abc', '$.short'),
        place('abc', '$.youtube', 'video/YouTube'),
      ),
    ).toEqual(['$.emptied', '$.named']);
  });

  it('[H5P-006] passes over the unedited original of a cropped picture', () => {
    expect(lostAt(place('', '$.media.originalImage'), place('', '$.media'))).toEqual(['$.media']);
  });

  it.each([null, 7, {}])('[H5P-006] takes a type that is no text as unknown: %s', (type) => {
    const places = [place('', '$.emptied', type as unknown as string)];
    expect(findLostFiles(places, {}, [])).toEqual([
      { jsonPath: '$.emptied', mimeType: undefined, params: {} },
    ]);
  });

  it('[H5P-006] [DATA-009] that fails tells nothing, ends no save and reports the kind of failure only', async () => {
    // Arrange
    const lost: LostFile[] = [];
    const failed = vi.fn();
    const list = () => Promise.reject(new RangeError('images/Kari.png'));
    // Act
    const saved = await trackLostFiles(lost, async () => {
      await noteLostFiles([place('')], {}, list, failed);
      return 'saved';
    });
    // Assert
    expect([saved, lost, failed.mock.calls]).toEqual(['saved', [], [['RangeError']]]);
  });

  it('[H5P-006] is not made for a save nobody asks about, or one that names no file', async () => {
    // Arrange
    const list = vi.fn(() => Promise.resolve([]));
    // Act
    await noteLostFiles([place('')], {}, list);
    await trackLostFiles([], () => noteLostFiles([], {}, list));
    // Assert
    expect(list).not.toHaveBeenCalled();
  });
});
