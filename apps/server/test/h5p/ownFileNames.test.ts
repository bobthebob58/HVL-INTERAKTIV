/**
 * Tests of the names a save gives its activity's own files when the form names them as pasted ones, with Lumi's own
 * scanner: which paths are written as the file's name, wherever Lumi finds a file, and which are left. The same for an
 * upload whose lifetime is over.
 *
 * Spec: H5P-004, H5P-006
 */
import { ContentFileScanner } from '@lumieducation/h5p-server';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { nameOwnFiles } from '../../src/h5p/ownFileNames.js';
import { editorTestbed, removeEditorTestbeds } from '../support/editorTestbed.js';
import { removeSyntheticLibraryDirs, type SyntheticLibrary } from '../support/syntheticLibraries.js';

const OWN = '0192f0c4-0000-7000-8000-00000000000a';
const OTHER = '0192f0c4-0000-7000-8000-00000000000b';
const MAIN = { machineName: 'H5P.MultiChoice', majorVersion: 1, minorVersion: 16 };
const MC: SyntheticLibrary = {
  machineName: MAIN.machineName,
  minorVersion: MAIN.minorVersion,
  runnable: true,
  semantics: [
    { name: 'media', type: 'image', optional: true },
    { name: 'film', type: 'video', optional: true },
    { name: 'attachment', type: 'file', optional: true },
  ],
};
const has = async (file: string) => file === 'images/a.png';

describe('[H5P-006] the activity’s own files in a form that names them as pasted', () => {
  let scanner: ContentFileScanner;
  beforeAll(async () => {
    scanner = new ContentFileScanner((await editorTestbed([MC])).editor.libraryManager);
  });
  afterAll(() => {
    removeEditorTestbeds();
    removeSyntheticLibraryDirs();
  });
  /** The parameters after the names are written. */
  const named = async (params: object, contentId: string | undefined, hasFile = has): Promise<object> => {
    const written = structuredClone(params);
    await nameOwnFiles(await scanner.scanForFiles(written, MAIN), contentId, hasFile);
    return written;
  };

  it('[H5P-006] are written as their own names wherever Lumi finds a file', async () => {
    // Arrange
    const at = (path: string) => ({
      media: { path, mime: 'image/png', originalImage: { path, mime: 'image/png' } },
      film: [{ path, mime: 'video/mp4' }],
      attachment: { path },
    });
    // Act
    const written = [
      await named(at(`../${OWN}/images/a.png`), OWN),
      await named(at(`../content/${OWN}/images/a.png`), OWN.toUpperCase()),
      await named(at(`../${OWN.toUpperCase()}/images/a.png`), OWN),
    ];
    // Assert
    expect(written).toEqual(Array.from({ length: 3 }, () => at('images/a.png')));
  });

  it.each([
    ['the activity has no such file', `../${OWN}/images/b.png`, OWN],
    ['the file is another activity’s', `../${OTHER}/images/a.png`, OWN],
    ['the activity is new, as in «Lagre som ny versjon»', `../${OWN}/images/a.png`, undefined],
    ['the file is an upload', `../${OWN}/images/a.png#tmp`, OWN],
    ['it is the file’s own name already', 'images/a.png', OWN],
  ])('[H5P-006] keep the path when %s', async (_why, path, contentId) => {
    const params = { media: { path } };
    expect(await named(params, contentId)).toEqual(params);
  });

  it.each([
    ['is over and the activity has the file', 'images/a.png', false, 'images/a.png'],
    ['is over and the activity has no such file', 'images/b.png', false, 'images/b.png#tmp'],
    ['is there', 'images/a.png', true, 'images/a.png#tmp'],
  ])('[H5P-004] take the place of an upload only when it %s', async (_when, file, uploaded, path) => {
    const params = { media: { path: `${file}#tmp` } };
    const references = await scanner.scanForFiles(params, MAIN);
    await nameOwnFiles(references, OWN, has, () => Promise.resolve(uploaded));
    expect(params.media.path).toBe(path);
  });

  it('[H5P-004] [H5P-006] are looked for once each, however many places name them', async () => {
    // Arrange
    const [hasFile, hasUpload] = [vi.fn(has), vi.fn(() => Promise.resolve(false))];
    const at = (path: string) => ({ path, mime: 'image/png' });
    const film = [at('images/a.png#tmp'), at('images/a.png#tmp'), at(`../${OWN}/images/a.png`)];
    const references = await scanner.scanForFiles({ film }, MAIN);
    // Act
    await nameOwnFiles(references, OWN, hasFile, hasUpload);
    // Assert
    expect(film.map(({ path }) => path)).toEqual(['images/a.png', 'images/a.png', 'images/a.png']);
    expect([hasFile.mock.calls, hasUpload.mock.calls]).toEqual([[['images/a.png']], [['images/a.png']]]);
  });

  it('[H5P-006] end the save when the look for a file fails', async () => {
    const down = vi.fn(() => Promise.reject(new Error('no answer')));
    await expect(named({ media: { path: `../${OWN}/images/a.png` } }, OWN, down)).rejects.toThrow(
      'no answer',
    );
  });
});
