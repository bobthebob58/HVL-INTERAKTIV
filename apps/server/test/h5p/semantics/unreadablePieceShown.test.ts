/**
 * Unit tests of what H5P's editor and players are handed when a piece of sub-content has a `library` value that
 * cannot be read as a name (D-223): in a list it is emptied in its place, under a key it is removed, nothing is
 * refused, content that needs no fix keeps its exact text, and the readable pieces beside it are still fitted.
 *
 * Spec: SEC-008, H5P-002
 */
import type { IPlayerModel } from '@lumieducation/h5p-server';
import { afterAll, describe, expect, it } from 'vitest';
import { EditorFormParams } from '../../../src/h5p/semantics/editorFormParams.js';
import { withFittedContents } from '../../../src/h5p/semantics/playedParams.js';
import { removeSyntheticLibraryDirs } from '../../support/syntheticLibraries.js';
import { MARKUP, UNDECLARED_KEY } from '../../support/undeclaredKeys.js';
import {
  namedPiece,
  namelessPiece,
  PIECE_ID,
  SHELF,
  shelfLibraryManager,
} from '../support/unreadablePieceShelf.js';

afterAll(removeSyntheticLibraryDirs);

const manager = shelfLibraryManager();
const form = new EditorFormParams(manager);
/** The JSON text the player page carries for the parameters. */
async function playedText(jsonContent: string): Promise<string> {
  const contents = { 'cid-c1': { library: 'H5P.Shelf 1.0', jsonContent } };
  const model = { contentId: 'c1', integration: { contents } } as unknown as IPlayerModel;
  const fitted = await withFittedContents(model, (library) => manager.getSemantics(library));
  return (fitted.integration.contents as unknown as typeof contents)['cid-c1'].jsonContent;
}
type Params = Record<string, unknown>;
/** The two ways out of the store, each giving back the parameters handed on. */
const READERS = {
  editor: async (params: Params): Promise<Params> => {
    const handed = structuredClone(params);
    await form.clean(handed, {}, SHELF);
    return handed;
  },
  player: async (params: Params): Promise<Params> =>
    JSON.parse(await playedText(JSON.stringify(params))) as Params,
};
const UNREADABLE = [
  ['absent', {}],
  ['null', { library: null }],
  ['empty text', { library: '' }],
  ['a number', { library: 7 }],
  ['a name in a list', { library: ['H5P.Part 1.0'] }],
  ['a name without a version', { library: 'H5P.Part' }],
] as const;
const CASES = (['editor', 'player'] as const).flatMap((reader) =>
  UNREADABLE.map(([kind, named]) => ({ reader, kind, named })),
);
const EMPTIED = { params: {}, subContentId: PIECE_ID, metadata: {} };
const UNSAFE_IMAGE = { path: 'images/a.png" onerror="x', mime: 'image/png' };

describe('[SEC-008] a piece the walk cannot enter, on its way to the editor and the player', () => {
  it.each(CASES)('[SEC-008] $reader: in a list it is emptied, library $kind', async ({ reader, named }) => {
    // Arrange
    const piece = { ...namelessPiece(MARKUP), ...named };
    const params = { pieces: [namedPiece('Ein'), piece, namedPiece('Tre')], chapters: [piece] };
    // Act
    const handed = await READERS[reader](params);
    // Assert
    expect(handed).toStrictEqual({
      pieces: [namedPiece('Ein'), EMPTIED, namedPiece('Tre')],
      chapters: [EMPTIED],
    });
  });

  it.each(CASES)('[SEC-008] $reader: under a key it is removed, library $kind', async ({ reader, named }) => {
    // Arrange
    const piece = { ...namelessPiece(MARKUP), ...named };
    const params = {
      slides: [{ label: 'A', content: piece }],
      cover: piece,
      frame: { label: 'B', picture: piece },
      media: piece,
    };
    // Act
    const handed = await READERS[reader](params);
    // Assert
    expect(handed).toStrictEqual({ slides: [{ label: 'A' }], frame: { label: 'B' } });
  });

  it.each(CASES)(
    '[SEC-008] $reader: a named piece and a file path inside it stop nothing, library $kind',
    async ({ reader, named }) => {
      // Arrange
      const piece = { ...named, params: { image: UNSAFE_IMAGE, inner: namedPiece('To') } };
      // Act
      const handed = await READERS[reader]({ pieces: [piece], cover: piece });
      // Assert
      expect(handed).toStrictEqual({ pieces: [{ params: {} }] });
    },
  );

  it('[SEC-008] the editor still refuses the same file path inside a named piece beside it', async () => {
    // Arrange: an unreadable piece with the path alone opens, so the refusal is about the named one
    const unreadable = { params: { image: UNSAFE_IMAGE } };
    const named = { ...namedPiece('To'), params: { image: UNSAFE_IMAGE } };
    // Act
    const opened = await READERS.editor({ pieces: [unreadable] });
    const refused = READERS.editor({ pieces: [unreadable, named] });
    // Assert
    expect(opened).toStrictEqual({ pieces: [{ params: {} }] });
    await expect(refused).rejects.toMatchObject({ errorId: 'hvl:unsafe-file-path', httpStatusCode: 400 });
  });

  it('[H5P-002] played parameters with only empty entries keep their exact text', async () => {
    // Arrange: spacing that writing the JSON again would lose
    const entries = { pieces: [{}, { params: {} }, { params: {}, metadata: {} }], chapters: [{}] };
    const spaced = JSON.stringify(entries, null, 2);
    const filled = JSON.stringify({ pieces: [...entries.pieces, namelessPiece('x')] }, null, 2);
    // Act
    const [untouched, fitted] = [await playedText(spaced), await playedText(filled)];
    // Assert
    expect(untouched).toBe(spaced);
    expect(fitted).toBe(JSON.stringify({ pieces: [...entries.pieces, EMPTIED] }));
  });

  it.each([
    ['editor', 'Kva er &quot;celle&quot;?'],
    ['player', 'Kva er "celle"?'],
  ] as const)('[SEC-008] %s: a readable piece beside it is fitted and cleaned', async (reader, question) => {
    // Arrange
    const readable = {
      ...namedPiece('x'),
      params: { question: `Kva er "celle"?${MARKUP}`, tries: '2', [UNDECLARED_KEY]: MARKUP },
    };
    // Act
    const handed = await READERS[reader]({ pieces: [namelessPiece(MARKUP), readable], cover: readable });
    // Assert
    const fitted = { ...namedPiece('x'), params: { question, tries: 2 } };
    expect(handed).toStrictEqual({ pieces: [EMPTIED, fitted], cover: fitted });
  });

  it.each(['editor', 'player'] as const)(
    '[SEC-008] %s: params that are no object are emptied too, whatever stands under library',
    async (reader) => {
      // Arrange
      const params = { pieces: UNREADABLE.map(([, named]) => ({ ...named, params: MARKUP })) };
      // Act
      const handed = await READERS[reader](params);
      // Assert
      expect(handed).toStrictEqual({ pieces: UNREADABLE.map(() => ({ params: {} })) });
    },
  );
});
