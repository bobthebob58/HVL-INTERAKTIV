/**
 * Tests for the answer to the request H5P's editor sends after a package upload (`ajax?action=filter`, D-195):
 * the content is checked, fitted and cleaned as an upload's own answer is, so the form shows what the upload held.
 *
 * Spec: SEC-003, SEC-005, SEC-008
 */
import { describe, it, expect, afterAll } from 'vitest';
import { fitUploadedContent } from '../../src/h5p/editorFormReads.js';
import { editorTestbed, removeEditorTestbeds } from '../support/editorTestbed.js';
import { removeSyntheticLibraryDirs, type SyntheticLibrary } from '../support/syntheticLibraries.js';

afterAll(() => {
  removeEditorTestbeds();
  removeSyntheticLibraryDirs();
});

const MC: SyntheticLibrary = {
  machineName: 'H5P.MultiChoice',
  minorVersion: 16,
  runnable: true,
  semantics: [
    { name: 'question', type: 'text' },
    { name: 'answers', type: 'list', field: { name: 'answer', type: 'text' } },
  ],
};
/** Installed, and offered by no field of the deck below. */
const TRUE_FALSE: SyntheticLibrary = {
  machineName: 'H5P.TrueFalse',
  minorVersion: 8,
  runnable: true,
  semantics: [{ name: 'q', type: 'text' }],
};
/** A type whose piece sits in a group, as an element of a Course Presentation slide does. */
const DECK: SyntheticLibrary = {
  machineName: 'H5P.CoursePresentation',
  minorVersion: 26,
  runnable: true,
  semantics: [
    {
      name: 'slide',
      type: 'group',
      fields: [
        { name: 'x', type: 'number' },
        { name: 'action', type: 'library', options: ['H5P.MultiChoice 1.16'] },
      ],
    },
  ],
};
const metadata = () => ({ title: 'Celler "1"', license: 'U' });
const piece = (library: string) => ({ library, params: { q: 'Sant?' }, subContentId: 'a' });
const deck = (library: string) => ({
  library: 'H5P.CoursePresentation 1.26',
  params: { slide: { x: 1, action: piece(library) } },
  metadata: metadata(),
});

describe('[SEC-003] the content the editor sends back after an upload', () => {
  it('[SEC-008] is fitted and cleaned as an upload’s answer is: an unknown setting left out, quotation marks in the form’s own form', async () => {
    // Arrange
    const { editor } = await editorTestbed([MC]);
    const params = { question: 'Kva er "rett"?', answers: ["Det er 'ho'"], notInThisVersion: 'x' };
    // Act
    const fitted = await fitUploadedContent(editor, {
      library: 'H5P.MultiChoice 1.16',
      params,
      metadata: metadata(),
    });
    // Assert
    expect(fitted).toEqual({
      library: 'H5P.MultiChoice 1.16',
      params: { question: 'Kva er &quot;rett&quot;?', answers: ['Det er &#039;ho&#039;'] },
      metadata: { title: 'Celler &quot;1&quot;', license: 'U' },
    });
  });

  it('[SEC-003] keeps a piece its field does not offer, as an upload does, so the author sees it and the save refuses it', async () => {
    const { editor } = await editorTestbed([MC, TRUE_FALSE, DECK]);
    const fitted = await fitUploadedContent(editor, deck('H5P.TrueFalse 1.8'));
    expect(fitted.params).toMatchObject({ slide: { x: 1, action: { library: 'H5P.TrueFalse 1.8' } } });
  });

  it('[SEC-005] content that cannot be read as its type describes is 400, not a server fault', async () => {
    const { editor } = await editorTestbed([MC]);
    for (const params of [{ answers: {} }, { question: { a: 1 } }]) {
      const sent = { library: 'H5P.MultiChoice 1.16', params, metadata: metadata() };
      await expect(fitUploadedContent(editor, sent), JSON.stringify(params)).rejects.toMatchObject({
        errorId: 'hvl:invalid-params',
        httpStatusCode: 400,
      });
    }
  });

  it('[SEC-003] a library or a piece that is not installed is refused by name; a name that cannot be read is 400', async () => {
    // Arrange
    const { editor } = await editorTestbed([MC, DECK]);
    const refused = { errorId: 'hvl:package-libraries-not-installed', httpStatusCode: 403 };
    // Act and assert
    await expect(fitUploadedContent(editor, deck('H5P.Ghost 1.0'))).rejects.toMatchObject({
      ...refused,
      replacements: { libraries: 'H5P.Ghost 1.0' },
    });
    const ghost = { library: 'H5P.MultiChoice 1.15', params: {}, metadata: metadata() };
    await expect(fitUploadedContent(editor, ghost)).rejects.toMatchObject({
      ...refused,
      replacements: { libraries: 'H5P.MultiChoice 1.15' },
    });
    const unreadable = { ...ghost, library: 'H5P.MultiChoice' };
    await expect(fitUploadedContent(editor, unreadable)).rejects.toMatchObject({ httpStatusCode: 400 });
  });

  it('[SEC-003] a piece whose library value cannot be read is 400, as an upload of the same content is', async () => {
    const { editor } = await editorTestbed([MC, DECK]);
    const asList = ['H5P.MultiChoice 1.16'];
    for (const library of ['H5P.MultiChoice', '<b>H5P.MultiChoice</b> 1.16', '', 5, null, {}, asList]) {
      const sent = deck(library as string);
      await expect(fitUploadedContent(editor, sent), JSON.stringify(library)).rejects.toMatchObject({
        errorId: 'hvl:invalid-params',
        httpStatusCode: 400,
      });
    }
  });

  it('[H5P-002] a type outside the ten is refused, as an upload of it is', async () => {
    const { editor } = await editorTestbed([MC, TRUE_FALSE]);
    const sent = { library: 'H5P.TrueFalse 1.8', params: { q: 'Sant?' }, metadata: metadata() };
    await expect(fitUploadedContent(editor, sent)).rejects.toMatchObject({
      errorId: 'hvl:content-type-not-allowed',
      httpStatusCode: 403,
    });
  });
});
