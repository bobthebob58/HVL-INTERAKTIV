/**
 * Tests for what an author's .h5p package may name (D-195): the pieces its content holds, the libraries it
 * lists, the way it writes its version numbers, and the main library in its h5p.json. The patch, code and
 * archive cases are in ./HvlH5PEditor.upload.test.ts.
 *
 * Spec: SEC-003, H5P-002
 */
import { describe, it, expect, afterAll } from 'vitest';
import { editorTestbed, removeEditorTestbeds } from '../support/editorTestbed.js';
import { buildH5pPackage, removeBuiltPackages } from '../support/h5pPackageBuilder.js';
import { removeSyntheticLibraryDirs, type SyntheticLibrary } from '../support/syntheticLibraries.js';

afterAll(() => {
  removeEditorTestbeds();
  removeBuiltPackages();
  removeSyntheticLibraryDirs();
});

const MC: SyntheticLibrary = {
  machineName: 'H5P.MultiChoice',
  minorVersion: 16,
  patchVersion: 3,
  runnable: true,
  semantics: [{ name: 'question', type: 'text' }],
};
/** A set whose questions are pieces: H5P.MultiChoice 1.16 is offered. */
const SET: SyntheticLibrary = {
  machineName: 'H5P.QuestionSet',
  minorVersion: 21,
  runnable: true,
  semantics: [
    {
      name: 'questions',
      type: 'list',
      field: { name: 'q', type: 'library', options: ['H5P.MultiChoice 1.16'] },
    },
  ],
};
const PARAMS = { question: 'Kva er rett?' };

describe('[SEC-003] an author’s package names only what is installed', () => {
  it('[SEC-003] refuses a package whose content holds a piece that is not installed, and names each once', async () => {
    // Arrange: two pieces of a type that is not installed, one of an installed type in another minor version
    const { editor, user } = await editorTestbed([MC, SET]);
    const piece = (library: string) => ({ library, params: PARAMS, subContentId: 'a' });
    const questions = ['H5P.Ghost 1.0', 'H5P.MultiChoice 1.16', 'H5P.Ghost 1.0', 'H5P.MultiChoice 1.15'];
    const path = await buildH5pPackage({
      main: SET,
      omitMainFolder: true,
      params: { questions: questions.map(piece) },
    });
    // Act and assert
    await expect(editor.uploadPackage(path, user('author'))).rejects.toMatchObject({
      errorId: 'hvl:package-libraries-not-installed',
      httpStatusCode: 403,
      replacements: { libraries: 'H5P.Ghost 1.0, H5P.MultiChoice 1.15' },
    });
  });

  it('[SEC-003] refuses a piece whose library value cannot be read, and does not hand the value on', async () => {
    // Arrange
    const { editor, user } = await editorTestbed([MC, SET]);
    const questions = [{ library: '<b>H5P.MultiChoice</b> 1.16', params: PARAMS, subContentId: 'a' }];
    const path = await buildH5pPackage({ main: SET, omitMainFolder: true, params: { questions } });
    // Act
    const refusal: unknown = await editor
      .uploadPackage(path, user('author'))
      .catch((error: unknown) => error);
    // Assert: our own refusal, which names the place; Lumi's would quote the value in its message
    expect(refusal).toMatchObject({ errorId: 'hvl:invalid-params', httpStatusCode: 400 });
    expect(JSON.stringify((refusal as { replacements?: unknown }).replacements)).not.toContain('<b>');
  });

  it('[SEC-005] the walk ends once more pieces are missing than a refusal names', async () => {
    // Arrange
    const { editor, user } = await editorTestbed([MC, SET]);
    let asked = 0;
    const exists = editor.libraryManager.libraryExists.bind(editor.libraryManager);
    editor.libraryManager.libraryExists = (library) => {
      asked += 1;
      return exists(library);
    };
    const piece = (_: unknown, i: number) => ({ library: `H5P.Ghost${i} 1.0`, params: PARAMS });
    const questions = Array.from({ length: 300 }, piece);
    const path = await buildH5pPackage({ main: SET, omitMainFolder: true, params: { questions } });
    // Act and assert
    await expect(editor.uploadPackage(path, user('author'))).rejects.toMatchObject({
      errorId: 'hvl:package-libraries-not-installed',
    });
    expect(asked).toBeLessThan(20);
  });

  it('[SEC-003] a library named under a key the type does not describe is left out, not a reason to refuse', async () => {
    const { editor, user } = await editorTestbed([MC]);
    const stray = { library: 'H5P.Ghost 1.0', params: {} };
    const path = await buildH5pPackage({ main: MC, omitMainFolder: true, params: { ...PARAMS, stray } });
    const result = await editor.uploadPackage(path, user('author'));
    expect(result.parameters).toEqual(PARAMS);
  });

  it('[SEC-003] reads a package that writes its version numbers as text like any other', async () => {
    // Arrange
    const { editor, user } = await editorTestbed([MC]);
    const build = (params: Record<string, unknown>, libraries: SyntheticLibrary[] = []) =>
      buildH5pPackage({ main: { ...MC, patchVersion: 9 }, libraries, params, textVersions: true });
    // Act
    const result = await editor.uploadPackage(await build({ ...PARAMS, unknown: 'x' }), user('author'));
    const unreadable = editor.uploadPackage(await build({ question: ['ei liste'] }), user('author'));
    const missing = editor.uploadPackage(await build(PARAMS, [{ machineName: 'H5P.Evil' }]), user('author'));
    // Assert: fitted like any import; content that cannot be read and a library that is not installed are refused
    expect(result.parameters).toEqual(PARAMS);
    await expect(unreadable).rejects.toMatchObject({ errorId: 'hvl:invalid-params', httpStatusCode: 400 });
    await expect(missing).rejects.toMatchObject({
      errorId: 'hvl:package-libraries-not-installed',
      httpStatusCode: 403,
      replacements: { libraries: 'H5P.Evil 1.0' },
    });
  });

  it('[SEC-003] refuses a package whose h5p.json does not list its main library with a version, for everyone', async () => {
    // Arrange: the main library is named, and the dependencies list another installed library only
    const { editor, user } = await editorTestbed([MC, SET]);
    const h5pJson = {
      title: 'Pakke',
      language: 'nn',
      mainLibrary: 'H5P.MultiChoice',
      embedTypes: ['iframe'],
      preloadedDependencies: [{ machineName: 'H5P.QuestionSet', majorVersion: 1, minorVersion: 21 }],
    };
    const path = await buildH5pPackage({
      main: MC,
      omitMainFolder: true,
      params: PARAMS,
      files: { 'h5p.json': JSON.stringify(h5pJson) },
    });
    // Act and assert
    for (const role of ['author', 'admin'] as const) {
      await expect(editor.uploadPackage(path, user(role)), role).rejects.toMatchObject({
        messageKey: 'upload.package.notH5p',
      });
    }
  });
  it('[SEC-003] reads an h5p.json that states a patch version, and refuses a library only h5p.json lists', async () => {
    // Arrange: 1.16.3 is installed; the first file states patch 9, the second lists a library nobody has
    const { editor, user } = await editorTestbed([MC]);
    const stated = { machineName: 'H5P.MultiChoice', majorVersion: 1, minorVersion: 16, patchVersion: 9 };
    const build = (preloadedDependencies: object[]) => {
      const h5pJson = {
        title: 'Pakke',
        language: 'nn',
        mainLibrary: 'H5P.MultiChoice',
        embedTypes: ['iframe'],
      };
      const files = { 'h5p.json': JSON.stringify({ ...h5pJson, preloadedDependencies }) };
      return buildH5pPackage({ main: MC, omitMainFolder: true, params: PARAMS, files });
    };
    const ghost = { machineName: 'H5P.Ghost', majorVersion: 1, minorVersion: 0 };
    // Act
    const result = await editor.uploadPackage(await build([stated]), user('author'));
    const listedOnly = editor.uploadPackage(await build([stated, ghost]), user('author'));
    // Assert
    expect(result.parameters).toEqual(PARAMS);
    await expect(listedOnly).rejects.toMatchObject({
      errorId: 'hvl:package-libraries-not-installed',
      httpStatusCode: 403,
      replacements: { libraries: 'H5P.Ghost 1.0' },
    });
  });

  it('[SEC-003] a folder or a piece whose name or version Lumi cannot write is refused by name, not with a server fault', async () => {
    // Arrange: a library.json with a name no library has, and a piece with a version of 23 digits
    const { editor, user } = await editorTestbed([MC, SET]);
    const library = { machineName: 'bad name!', majorVersion: 1, minorVersion: 0, patchVersion: 0 };
    const folder = await buildH5pPackage({
      main: MC,
      params: PARAMS,
      files: { 'Evil-1.0/library.json': JSON.stringify(library) },
    });
    const piece = {
      library: 'H5P.MultiChoice 99999999999999999999999.16',
      params: PARAMS,
      subContentId: 'a',
    };
    const withPiece = await buildH5pPackage({
      main: SET,
      omitMainFolder: true,
      params: { questions: [piece] },
    });
    // Act and assert
    await expect(editor.uploadPackage(folder, user('author'))).rejects.toMatchObject({
      httpStatusCode: 403,
      replacements: { libraries: 'bad?name? 1.0' },
    });
    await expect(editor.uploadPackage(withPiece, user('author'))).rejects.toMatchObject({
      httpStatusCode: 403,
      replacements: { libraries: 'H5P.MultiChoice 1e+23.16' },
    });
  });
});
