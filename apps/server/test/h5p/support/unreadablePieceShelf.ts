/**
 * unreadablePieceShelf — a made-up content type that holds sub-content in every place a library field can sit, for
 * the unit tests of pieces that name no content type (D-223).
 *
 * Why: what happens to such a piece depends on where it sits. An item of a list keeps its place; a value under a
 *      key of an object is removed. The tests of a save and of what the editor and the player are handed need the
 *      same places, so they are described once.
 * Spec: SEC-008, H5P-002
 * Invariants: every library field offers `H5P.Part 1.0` only. `chapters` and `media` are groups with one field,
 *   which H5P stores as that field's value: a chapter is itself an item of the list (as in Interactive Book).
 *   A piece of `notes` may carry the key `aside` beside its own (the field's `extraAttributes`).
 * Collaborators: ../../support/syntheticLibraries.ts (writes the libraries; the test file removes them).
 * Tests: shared by apps/server/test/h5p/semantics/unreadablePiece.test.ts,
 *   apps/server/test/h5p/semantics/unreadablePieceRefusals.test.ts and
 *   apps/server/test/h5p/semantics/unreadablePieceShown.test.ts.
 */
import { LibraryManager, fsImplementations } from '@lumieducation/h5p-server';
import { syntheticLibraryDir } from '../../support/syntheticLibraries.js';

/** The main library of the content in these tests. */
export const SHELF = { machineName: 'H5P.Shelf', majorVersion: 1, minorVersion: 0 };

/** A valid sub-content ID. */
export const PIECE_ID = '5f1c2a3b-4d5e-4f60-8a7b-9c0d1e2f3a4b';

const pieceField = (name: string) => ({ name, type: 'library', options: ['H5P.Part 1.0'] });
const LIBRARIES = [
  {
    machineName: 'H5P.Shelf',
    runnable: true,
    semantics: [
      { name: 'title', type: 'text' },
      { name: 'pieces', type: 'list', field: pieceField('piece') },
      {
        name: 'slides',
        type: 'list',
        field: {
          name: 'slide',
          type: 'group',
          fields: [{ name: 'label', type: 'text' }, pieceField('content')],
        },
      },
      {
        name: 'chapters',
        type: 'list',
        field: { name: 'item', type: 'group', fields: [pieceField('chapter')] },
      },
      { name: 'notes', type: 'list', field: { ...pieceField('note'), extraAttributes: ['aside'] } },
      pieceField('cover'),
      { name: 'frame', type: 'group', fields: [{ name: 'label', type: 'text' }, pieceField('picture')] },
      { name: 'media', type: 'group', fields: [pieceField('type')] },
    ],
  },
  {
    machineName: 'H5P.Part',
    semantics: [
      { name: 'question', type: 'text' },
      { name: 'tries', type: 'number' },
      { name: 'image', type: 'image' },
    ],
  },
];

/**
 * A library manager over the synthetic libraries.
 * @returns The manager; call `removeSyntheticLibraryDirs` in `afterAll`.
 */
export const shelfLibraryManager = (): LibraryManager =>
  new LibraryManager(new fsImplementations.FileLibraryStorage(syntheticLibraryDir(LIBRARIES)));

/**
 * A piece with a readable name, as H5P's editor writes it.
 * @param question - The text of its question.
 * @returns A new piece.
 */
export const namedPiece = (question: string) => ({
  library: 'H5P.Part 1.0',
  params: { question },
  subContentId: PIECE_ID,
  metadata: { title: 'Del' },
});

/**
 * A piece with content and no `library` key.
 * @param question - The text of its question.
 * @returns A new piece.
 */
export const namelessPiece = (question: string) => ({
  params: { question },
  subContentId: PIECE_ID,
  metadata: { title: 'Del' },
});
