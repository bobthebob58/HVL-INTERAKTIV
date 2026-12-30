/**
 * Tests of a save in which Lumi asks for the facts of a stored file and keeps a failed answer to itself: a fault stops
 * the save, a file that is not there does not (../../src/h5p/wholeSave.ts).
 *
 * Spec: H5P-004, H5P-006
 */
import { H5pError, type IUser } from '@lumieducation/h5p-server';
import { describe, expect, it, vi } from 'vitest';
import { SaveNotStoredError } from '../../src/h5p/SaveNotStoredError.js';
import { saveAsWhole, useWholeSaves } from '../../src/h5p/wholeSave.js';

type Editor = Parameters<typeof useWholeSaves>[0];
const USER = { id: 'author' } as IUser;
const META = {} as Parameters<Editor['contentManager']['createOrUpdateContent']>[0];
const down = new Error('no answer');
const gone = new H5pError('content-file-missing', {}, 404);

/** An editor whose question for a file's facts fails with `error`, and the writes its storage gets. */
function editorWhoseFactsFail(error: Error) {
  const write = vi.fn(async (_meta: unknown, _params: unknown, _user: IUser, id?: string) => id ?? 'n1');
  const nothing = () => Promise.resolve();
  const contentManager = {
    createOrUpdateContent: write,
    addContentFile: nothing,
    contentFileExists: nothing,
    getContentFileStats: () => Promise.reject(error),
    getContentFileStream: nothing,
    deleteContentFile: nothing,
  };
  const uploads = { fileExists: nothing, getFileStream: nothing, deleteFile: nothing };
  const contentStorage = { addContent: nothing, deleteFile: nothing };
  const editor = { contentManager, temporaryFileManager: uploads, contentStorage };
  useWholeSaves(editor as unknown as Editor);
  return { content: (editor as unknown as Editor).contentManager, write };
}

/** A save of an existing activity that asks for a file's facts and goes on whatever the answer is, as Lumi can. */
const save = ({ content }: ReturnType<typeof editorWhoseFactsFail>) =>
  saveAsWhole(
    () => Promise.resolve(),
    async () => {
      await content.getContentFileStats('c1', 'images/a.png', USER).catch(() => undefined);
      return content.createOrUpdateContent(META, {}, USER, 'c1');
    },
  );

describe('[H5P-006] a stored file’s facts asked for in a save', () => {
  it('[H5P-006] a fault that Lumi keeps to itself stops the save, and nothing is written', async () => {
    const editor = editorWhoseFactsFail(down);
    await expect(save(editor)).rejects.toBeInstanceOf(SaveNotStoredError);
    expect(editor.write).not.toHaveBeenCalled();
  });

  it('[H5P-004] a file that is not there is no fault, and the activity is written once', async () => {
    const editor = editorWhoseFactsFail(gone);
    await expect(save(editor)).resolves.toBe('c1');
    expect(editor.write).toHaveBeenCalledTimes(1);
  });

  it('[H5P-006] outside a save the answer passes unchanged', async () => {
    const { content } = editorWhoseFactsFail(down);
    await expect(content.getContentFileStats('c1', 'images/a.png', USER)).rejects.toBe(down);
  });
});
