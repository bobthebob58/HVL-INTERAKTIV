/**
 * Tests of what becomes of an upload whose deletion Lumi asks for (../../src/h5p/wholeSave.ts): a save deletes none,
 * because a form that is still open may name it again; outside a save the deletion happens at once.
 *
 * Spec: H5P-004, H5P-006
 */
import type { IUser } from '@lumieducation/h5p-server';
import { describe, expect, it } from 'vitest';
import { saveAsWhole, useWholeSaves } from '../../src/h5p/wholeSave.js';

type Editor = Parameters<typeof useWholeSaves>[0];
const USER = { id: 'author' } as IUser;

/** An editor's managers whose storage notes the uploads that are deleted, or fails with `error`. */
function editorThatNotesDeletions(error?: Error) {
  const deleted: string[] = [];
  const nothing = () => Promise.resolve();
  const contentManager = {
    createOrUpdateContent: nothing,
    addContentFile: nothing,
    contentFileExists: nothing,
    getContentFileStats: nothing,
    getContentFileStream: nothing,
    deleteContentFile: nothing,
  };
  const deleteFile = async (name: string, user: IUser) => {
    if (error) throw error;
    deleted.push(`${user.id}: ${name}`);
  };
  const uploads = { fileExists: nothing, getFileStream: nothing, deleteFile };
  const contentStorage = { addContent: nothing, deleteFile: nothing };
  const editor = { contentManager, temporaryFileManager: uploads, contentStorage };
  useWholeSaves(editor as unknown as Editor);
  return { uploads: (editor as unknown as Editor).temporaryFileManager, deleted };
}

describe('[H5P-004] the deletion of an upload', () => {
  it('[H5P-004] is left out in a save, and happens at once outside one, also while the save runs', async () => {
    // Arrange
    const { uploads, deleted } = editorThatNotesDeletions();
    let deletedOutside: () => void = () => undefined;
    const otherRequest = new Promise<void>((resolve) => (deletedOutside = resolve));
    // Act
    const save = saveAsWhole(
      () => Promise.resolve(),
      async () => {
        await uploads.deleteFile('images/lagra.png', USER);
        await otherRequest;
      },
    );
    await uploads.deleteFile('images/anna.png', USER);
    const outside = [...deleted];
    deletedOutside();
    await save;
    // Assert
    expect(outside).toEqual(['author: images/anna.png']);
    expect(deleted).toEqual(outside);
  });

  it('[H5P-004] outside a save passes its error on', async () => {
    const down = new Error('no answer');
    const { uploads } = editorThatNotesDeletions(down);
    await expect(uploads.deleteFile('images/a.png', USER)).rejects.toBe(down);
  });
});
