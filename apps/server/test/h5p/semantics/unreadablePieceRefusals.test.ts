/**
 * Unit tests of what a save still refuses around a piece of sub-content whose content type cannot be read (D-223):
 * only a piece without any `library` key is emptied. A `library` value that is no name, a named piece inside a
 * nameless one and an unsafe file path inside a nameless one refuse the save, and a refused save has fitted and
 * emptied nothing.
 *
 * Spec: H5P-002, SEC-008
 */
import { afterAll, describe, expect, it } from 'vitest';
import { SubContentPolicy } from '../../../src/h5p/semantics/SubContentPolicy.js';
import { removeSyntheticLibraryDirs } from '../../support/syntheticLibraries.js';
import { namedPiece, namelessPiece, SHELF, shelfLibraryManager } from '../support/unreadablePieceShelf.js';

afterAll(removeSyntheticLibraryDirs);

const policy = new SubContentPolicy(shelfLibraryManager());
const NOT_ALLOWED = { errorId: 'hvl:sub-content-not-allowed', httpStatusCode: 403 };
const UNSAFE_PATH = { errorId: 'hvl:unsafe-file-path', httpStatusCode: 400 };
/** The piece in each kind of place, after a nameless piece the save would have emptied. */
const placesOf = (piece: unknown): Record<string, unknown>[] => [
  { pieces: [namelessPiece('Ein'), piece] },
  { pieces: [namelessPiece('Ein')], chapters: [piece] },
  { pieces: [namelessPiece('Ein')], cover: piece },
  { pieces: [namelessPiece('Ein')], slides: [{ label: 'A', content: piece }] },
  { pieces: [namelessPiece('Ein')], media: piece },
];
/** Saves the piece in every place, and expects the same refusal each time and nothing fitted or emptied. */
async function expectRefusedEverywhere(piece: unknown, refusal: object): Promise<void> {
  for (const params of placesOf(piece)) {
    const before = structuredClone(params);
    await expect(policy.enforce(params, {}, SHELF)).rejects.toMatchObject(refusal);
    expect(params).toStrictEqual(before);
  }
}

describe('[H5P-002] what a save refuses around a piece that cannot be read', () => {
  it.each([null, '', 7, { name: 'H5P.Part 1.0' }, ['H5P.Part 1.0'], 'H5P.Part', 'H5P.Part 1'])(
    '[H5P-002] a library value that is no name is refused, not emptied: %j',
    async (library) => {
      await expectRefusedEverywhere({ ...namelessPiece('To'), library }, NOT_ALLOWED);
    },
  );

  it.each([null, '', 7, 'H5P.Part'])(
    '[H5P-002] such a value is refused for what it is, whatever the piece holds beside it: %j',
    async (library) => {
      // WHY: the walk reads the params of a named piece only, so a piece without a name is never «invalid» for them.
      await expectRefusedEverywhere({ library }, NOT_ALLOWED);
      await expectRefusedEverywhere({ library, params: 'tekst' }, NOT_ALLOWED);
      await expectRefusedEverywhere({ library, params: null }, NOT_ALLOWED);
    },
  );

  it('[H5P-002] a named piece inside a nameless one is refused, also of a type the field offers', async () => {
    const holder = { params: { question: 'To', inner: [namedPiece('Tre')] } };
    await expectRefusedEverywhere(holder, NOT_ALLOWED);
  });

  it.each(['javascript:alert(1)', 'images/a.png" onerror="x', ['images/a.png']])(
    '[SEC-008] an unsafe file path inside a nameless piece is refused: %j',
    async (path) => {
      const holder = { params: { question: 'To', image: { path, mime: 'image/png' } } };
      await expectRefusedEverywhere(holder, UNSAFE_PATH);
    },
  );
});
