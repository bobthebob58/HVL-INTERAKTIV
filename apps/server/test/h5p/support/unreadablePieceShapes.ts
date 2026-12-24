/**
 * unreadablePieceShapes — pieces of sub-content whose `library` names no content type, and where they sit in the
 * example activities of three real content types.
 *
 * Why: opening, uploading and playing an activity are to show the same thing of such a piece (D-223), so their
 *      tests put the same pieces in the same places and expect the same places emptied.
 * Spec: SEC-008, H5P-002
 * Invariants:
 *   - `withPieces` copies the example; the first piece stands before the named ones, the others after them, so a
 *     moved or dropped item shows.
 *   - Every filled piece carries `NAMELESS_TEXT` in its parameters and in its metadata, with markup.
 * Collaborators: ../../support/realPackages.ts (the examples).
 * Tests: shared by apps/server/test/http/unreadablePieceShown.int.test.ts.
 */

/** A JSON object. */
export type Params = Record<string, unknown>;

/** The content types `withPieces` knows. */
export type PieceType = 'H5P.QuestionSet' | 'H5P.Column' | 'H5P.InteractiveBook';

/** A name for test output, and the part of the piece that should have named its content type. */
export type PieceShape = readonly [name: string, library: { library?: unknown }];

/** A piece with no `library` key. */
export const ABSENT: PieceShape = ['no library key', {}];

/** A name inside a list: Lumi's package reader turns it into text and reads the name, the walk does not. */
export const NAME_IN_LIST: PieceShape = ['a name in a list', { library: ['H5P.MultiChoice 1.16'] }];

/** Pieces whose `library` is set and names no content type for any reader. */
export const NO_NAME: readonly PieceShape[] = [
  ['library null', { library: null }],
  ['library empty', { library: '' }],
  ['a name without a version', { library: 'H5P.MultiChoice' }],
];

/** Every shape above. */
export const SHAPES: readonly PieceShape[] = [ABSENT, NAME_IN_LIST, ...NO_NAME];

/** A word that stands only in the pieces made here. */
export const NAMELESS_TEXT = 'hvl-nameless-piece-text';

const MARKUP = `${NAMELESS_TEXT}<img src=x onerror=1>`;
const subContentId = (at: number): string => `a1b2c3d4-0000-4000-8000-00000000000${at}`;

/** One piece as an item of a list, and as the value of a key; `underKey` undefined: the key is not there. */
export interface PlacedPiece {
  readonly item: Params;
  readonly underKey: Params | undefined;
}

/**
 * Pieces with parameters and metadata that hold text and markup.
 * @param shapes - One piece for each.
 * @returns The pieces, for `withPieces`.
 */
export function filledPieces(shapes: readonly PieceShape[]): PlacedPiece[] {
  return shapes.map(([, library], at) => {
    const piece = {
      ...library,
      params: { question: MARKUP, text: MARKUP, nested: [{ path: MARKUP }] },
      subContentId: subContentId(at),
      metadata: { title: MARKUP, license: 'U', contentType: 'Text' },
    };
    return { item: piece, underKey: piece };
  });
}

/**
 * What the fitting is to leave of the pieces `filledPieces` makes.
 * @param shapes - The same shapes.
 * @returns The emptied pieces, for `withPieces`.
 */
export function emptiedPieces(shapes: readonly PieceShape[]): PlacedPiece[] {
  return shapes.map((_, at) => ({
    item: { params: {}, subContentId: subContentId(at), metadata: {} },
    underKey: undefined,
  }));
}

const around = (named: unknown, extra: readonly unknown[]): unknown[] => [
  extra[0],
  ...(named as unknown[]),
  ...extra.slice(1),
];

/** A Column's parameters with each piece under the `content` key of one more row. */
const columnRows = (params: Params, pieces: readonly PlacedPiece[]): Params => ({
  ...params,
  content: around(
    params.content,
    pieces.map(({ underKey }) => ({ ...(underKey && { content: underKey }), useSeparator: 'auto' })),
  ),
});

/**
 * An example activity with pieces added wherever its type holds sub-content: the questions of a Question Set, the
 * rows of a Column, and in an Interactive Book the pages, the rows of the first page and the cover's medium.
 * @param type - The example's type.
 * @param example - Its parameters; not changed.
 * @param pieces - The pieces, at least one.
 * @returns The parameters with the pieces in place.
 */
export function withPieces(type: PieceType, example: Params, pieces: readonly PlacedPiece[]): Params {
  const params = structuredClone(example);
  const items = pieces.map(({ item }) => item);
  if (type === 'H5P.QuestionSet') return { ...params, questions: around(params.questions, items) };
  if (type === 'H5P.Column') return columnRows(params, pieces);
  const [first, ...rest] = params.chapters as (Params & { params: Params })[];
  if (!first) throw new Error('the example book has no page');
  const { coverMedium: _named, ...cover } = params.bookCover as Params;
  const medium = pieces.at(-1)?.underKey;
  return {
    ...params,
    bookCover: { ...cover, ...(medium && { coverMedium: medium }) },
    chapters: around([{ ...first, params: columnRows(first.params, pieces) }, ...rest], items),
  };
}
