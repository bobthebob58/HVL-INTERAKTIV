/**
 * Tests of the rules a save follows to be stored whole or not at all, with managers and a storage that only note what
 * they are asked: what is held back, in which order it runs, and which operation removes a new activity that failed.
 *
 * Spec: H5P-004, H5P-006, PROD-003, PROD-007
 */
import { H5pError, type IUser } from '@lumieducation/h5p-server';
import { describe, expect, it, vi } from 'vitest';
import { activityFilesOverLimit } from '../../src/h5p/activityFileBudget.js';
import { withSaveLease } from '../../src/h5p/saveLease.js';
import { noteContentCreated, trackContentCreations } from '../../src/h5p/storage/contentCreations.js';
import { saveAsWhole, useWholeSaves } from '../../src/h5p/wholeSave.js';
import { authError } from '../../src/http/authErrors.js';
import { learningDesignError } from '../../src/http/learningDesignErrors.js';

type Editor = Parameters<typeof useWholeSaves>[0];
const USER = { id: 'author' } as IUser;
const META = {} as Parameters<Editor['contentManager']['createOrUpdateContent']>[0];
const STREAM = {} as Parameters<Editor['contentManager']['addContentFile']>[2];
const down = () => new Error('no answer');

/** An editor that notes each call; `fails` names the calls that reject. */
const editorThatNotes = (fails: readonly string[] = []) => {
  const calls: string[] = [];
  const noting =
    <R>(name: string, answer?: R) =>
    async (...args: unknown[]): Promise<R> => {
      calls.push([name, ...args.filter((arg) => typeof arg === 'string')].join(' '));
      if (fails.includes(name)) throw down();
      return answer as R;
    };
  const editor = {
    contentManager: {
      createOrUpdateContent: async (_meta: unknown, params: string, _user: IUser, id?: string) => {
        await noting('write')(params, id ?? 'new');
        if (id === undefined) noteContentCreated('n1');
        return id ?? 'n1';
      },
      addContentFile: async (id: string, name: string, stream: { refusal?: Error }) => {
        await noting('copy')(id, name);
        if (stream.refusal) throw stream.refusal;
      },
      contentFileExists: noting('look', true),
      getContentFileStats: noting('facts'),
      getContentFileStream: noting('open'),
      deleteContentFile: noting('delete unused'),
    },
    temporaryFileManager: {
      fileExists: noting('look', true),
      getFileStream: noting('open'),
      deleteFile: noting('delete upload'),
    },
    contentStorage: { addContent: noting('store'), deleteFile: noting('remove') },
  } as unknown as Editor;
  useWholeSaves(editor);
  return { ...editor, calls };
};
type Noted = ReturnType<typeof editorThatNotes>;

/** The calls of Lumi's save with one file, in Lumi's order; it goes on after a failed copy, as Lumi does. */
const lumiSave =
  ({ contentManager: content, temporaryFileManager: uploads }: Noted, id?: string) =>
  async () => {
    const saved = await content.createOrUpdateContent(META, 'first', USER, id);
    await content.addContentFile(saved, 'a.png', STREAM, USER).catch(() => undefined);
    if (id) await uploads.deleteFile('a.png', USER);
    await content.createOrUpdateContent(META, 'second', USER, saved);
    if (id) await content.deleteContentFile(id, 'old.png', USER);
    return saved;
  };
const noRemoval = () => Promise.resolve();

/** A save that copies one file which is refused with `error`, and goes on as Lumi does. */
const copyRefusedWith = ({ contentManager: content }: Noted, error: Error) =>
  content
    .addContentFile('c1', 'a.png', { refusal: error } as unknown as typeof STREAM, USER)
    .catch(() => undefined);

describe('[H5P-006] a save that is stored whole or not at all', () => {
  it('[H5P-006] writes an existing activity once, last, after its lease was asked, and deletes neither the unused file nor the upload', async () => {
    // Arrange
    const editor = editorThatNotes();
    const lease = async () => void editor.calls.push('lease');
    // Act
    const saved = await withSaveLease(lease, () => saveAsWhole(noRemoval, lumiSave(editor, 'c1')));
    // Assert
    expect(saved).toBe('c1');
    expect(editor.calls).toEqual(['copy c1 a.png', 'lease', 'write second c1']);
  });

  it('[H5P-006] after a fault writes and deletes nothing, and removes the file it copied', async () => {
    const editor = editorThatNotes(['copy']);
    await expect(saveAsWhole(noRemoval, lumiSave(editor, 'c1'))).rejects.toThrow('could not be stored');
    expect(editor.calls).toEqual(['copy c1 a.png', 'remove c1 a.png']);
  });

  it('[PROD-003] leaves the copied file when the lease cannot be confirmed', async () => {
    const editor = editorThatNotes(['copy']);
    const save = withSaveLease(
      () => Promise.reject(down()),
      () => saveAsWhole(noRemoval, lumiSave(editor, 'c1')),
    );
    await expect(save).rejects.toThrow('could not be stored');
    expect(editor.calls).toEqual(['copy c1 a.png']);
  });

  it('[SEC-005] answers the first of two faults, here a refusal before an outage', async () => {
    // Arrange
    const [editor, refusal] = [editorThatNotes(['look']), activityFilesOverLimit()];
    const { contentManager: content } = editor;
    // Act: the second fault is caught in the one save, and ends the other
    const saves = [
      saveAsWhole(noRemoval, async () => {
        await copyRefusedWith(editor, refusal);
        await content.contentFileExists('c1', 'b.png').catch(() => undefined);
      }),
      saveAsWhole(noRemoval, async () => {
        await copyRefusedWith(editor, refusal);
        await content.contentFileExists('c1', 'b.png');
      }),
    ];
    // Assert
    for (const save of saves) await expect(save).rejects.toBe(refusal);
  });

  it.each([
    ['a refusal of the routes', authError('hvl:content-changed'), '409'],
    ['a fault with the status of one', new H5pError('storage-down', {}, 500), 'the save could not be stored'],
  ] as [string, Error, string][])('[SEC-005] answers %s as that', async (_what, error, said) => {
    const editor = editorThatNotes();
    await expect(saveAsWhole(noRemoval, () => copyRefusedWith(editor, error))).rejects.toThrow(said);
  });

  it('[PROD-013] asks the last question once the files are in place, and a no changes nothing', async () => {
    // Arrange
    const editor = editorThatNotes();
    const no = learningDesignError('hvl:learner-state-reset-needed');
    const lastCheck = () => {
      editor.calls.push('question');
      return Promise.reject(no);
    };
    // Act
    const save = saveAsWhole(noRemoval, lumiSave(editor, 'c1'), lastCheck);
    // Assert
    await expect(save).rejects.toBe(no);
    expect(editor.calls).toEqual(['copy c1 a.png', 'question', 'remove c1 a.png']);
  });

  it('[H5P-004] a file whose deletion would fail changes nothing about a stored save, which asks for no deletion', async () => {
    const editor = editorThatNotes(['delete unused']);
    await expect(saveAsWhole(noRemoval, lumiSave(editor, 'c1'))).resolves.toBe('c1');
    expect(editor.calls.at(-1)).toBe('write second c1');
  });

  it('[NFR-006] an error Lumi raises by itself passes unchanged', async () => {
    const [editor, own] = [editorThatNotes(), down()];
    const save = saveAsWhole(noRemoval, async () => {
      await lumiSave(editor, 'c1')();
      throw own;
    });
    await expect(save).rejects.toBe(own);
    expect(editor.calls).toEqual(['copy c1 a.png', 'remove c1 a.png']);
  });

  it('[H5P-006] outside a save every method does at once what it did', async () => {
    const editor = editorThatNotes();
    await lumiSave(editor, 'c1')();
    expect(editor.calls).toEqual([
      'write first c1',
      'copy c1 a.png',
      'delete upload a.png',
      'write second c1',
      'delete unused c1 old.png',
    ]);
  });

  it.each([
    ['stored', [], noRemoval, ['n1']],
    ['not stored and removed', ['copy'], noRemoval, []],
    ['not stored and could not be removed', ['copy'], () => Promise.reject(down()), ['n1']],
  ] as [string, string[], () => Promise<void>, string[]][])(
    '[PROD-007] an outer operation is told of a new activity that is %s only when it is still there',
    async (_what, fails, removal, told) => {
      // Arrange
      const [editor, outer, remove] = [editorThatNotes(fails), [] as string[], vi.fn(removal)];
      // Act
      const save = trackContentCreations(outer, () => saveAsWhole(remove, lumiSave(editor)));
      await save.catch(() => undefined);
      // Assert
      expect(outer).toEqual(told);
      expect(remove.mock.calls).toEqual(fails.length > 0 ? [['n1']] : []);
    },
  );
});
