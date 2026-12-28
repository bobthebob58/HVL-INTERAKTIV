/**
 * Tests of how long an upload that is not saved yet is kept: as long as a login lasts at most, so an author who is
 * still at work finds it when they save, and the clean-up removes it then. Lumi's own temporary-file manager stores it
 * and cleans up, by a set clock.
 *
 * Spec: H5P-004, AUTH-003
 */
import type { ReadStream } from 'node:fs';
import { Readable } from 'node:stream';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import { SESSION_ABSOLUTE_MS } from '../../src/auth/session/SessionStore.js';
import { UPLOAD_LIFETIME_MS } from '../../src/h5p/H5pConfigFactory.js';
import { editorTestbed, removeEditorTestbeds } from '../support/editorTestbed.js';
import { removeSyntheticLibraryDirs } from '../support/syntheticLibraries.js';

const MINUTE = 60_000;

describe('[H5P-004] how long an upload is kept', () => {
  afterEach(() => void vi.restoreAllMocks());
  afterAll(() => {
    removeEditorTestbeds();
    removeSyntheticLibraryDirs();
  });

  it('[H5P-004] [AUTH-003] is as long as a login lasts at most', () => {
    expect(UPLOAD_LIFETIME_MS).toBe(SESSION_ABSOLUTE_MS);
  });

  it('[H5P-004] the clean-up keeps an upload after two hours and removes it after twelve', async () => {
    // Arrange
    const { editor, user } = await editorTestbed([]);
    const author = user('author');
    const uploads = editor.temporaryFileManager;
    const start = Date.now();
    const clock = vi.spyOn(Date, 'now').mockReturnValue(start);
    const name = await uploads.addFile('bilete.png', Readable.from([Buffer.alloc(3)]) as ReadStream, author);
    const keptAfter = async (elapsed: number): Promise<boolean> => {
      clock.mockReturnValue(start + elapsed);
      await uploads.cleanUp();
      return uploads.fileExists(name, author);
    };
    // Act
    const kept = [
      await keptAfter(121 * MINUTE),
      await keptAfter(SESSION_ABSOLUTE_MS - MINUTE),
      await keptAfter(SESSION_ABSOLUTE_MS + MINUTE),
    ];
    // Assert
    expect(kept).toEqual([true, true, false]);
  });
});
