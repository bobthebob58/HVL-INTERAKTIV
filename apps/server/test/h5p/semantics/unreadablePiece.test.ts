/**
 * Unit tests of what a save does with a piece of sub-content that names no content type (D-223): as an item of a
 * list it is emptied in its place, under a key of an object it is removed whole, an entry that is empty already is
 * left as it is, and no text inside it is stored uncleaned; and which `library` values read as a name.
 *
 * Spec: SEC-008, H5P-002
 */
import { afterAll, describe, expect, it } from 'vitest';
import { readableLibraryName } from '../../../src/h5p/semantics/paramsWalker.js';
import { SubContentPolicy } from '../../../src/h5p/semantics/SubContentPolicy.js';
import { unreadablePieceFixes } from '../../../src/h5p/semantics/unreadablePiece.js';
import { removeSyntheticLibraryDirs } from '../../support/syntheticLibraries.js';
import { MARKUP } from '../../support/undeclaredKeys.js';
import {
  namedPiece,
  namelessPiece,
  PIECE_ID,
  SHELF,
  shelfLibraryManager,
} from '../support/unreadablePieceShelf.js';

afterAll(removeSyntheticLibraryDirs);

const policy = new SubContentPolicy(shelfLibraryManager());
const save = (params: Record<string, unknown>) => policy.enforce(params, {}, SHELF);
const EMPTIED = { params: {}, subContentId: PIECE_ID, metadata: {} };

describe('[SEC-008] a save of a piece without a library key', () => {
  it('[SEC-008] an item of a list is emptied in its place, and the items around it keep theirs', async () => {
    // Arrange
    const [first, last] = [namedPiece('Ein'), namedPiece('Tre')];
    const params = { pieces: [first, namelessPiece('To'), last] };
    // Act
    const changed = await save(params);
    // Assert: one fix for the params and one for the metadata
    expect(changed).toBe(2);
    expect(params.pieces).toEqual([namedPiece('Ein'), EMPTIED, namedPiece('Tre')]);
    expect(params.pieces[2]).toBe(last);
  });

  it('[SEC-008] the only field of a group in a list is itself the item, so it is emptied in its place', async () => {
    // Arrange: H5P stores a group with one field as that field's value
    const params = { chapters: [namelessPiece('Ein'), namedPiece('To')] };
    // Act
    const changed = await save(params);
    // Assert
    expect(changed).toBe(2);
    expect(params.chapters).toEqual([EMPTIED, namedPiece('To')]);
  });

  it.each([
    ['a field of the library', { cover: namelessPiece('x') }, {}],
    ['a field of a group', { frame: { label: 'A', picture: namelessPiece('x') } }, { frame: { label: 'A' } }],
    [
      'a field of a group in a list',
      { slides: [{ label: 'A', content: namelessPiece('x') }, { content: namedPiece('To') }] },
      { slides: [{ label: 'A' }, { content: namedPiece('To') }] },
    ],
    ['the only field of a group', { media: namelessPiece('x') }, {}],
    [
      'with a key no piece has and an ID that is none',
      { cover: { ...namelessPiece('x'), junk: 1, subContentId: 'ikkje-ein-id' } },
      {},
    ],
  ])('[SEC-008] a piece under a key is removed whole: %s', async (_place, params, expected) => {
    // Act
    const changed = await save(params);
    // Assert: one fix, and toStrictEqual also tells a missing key from one set to undefined
    expect(changed).toBe(1);
    expect(params).toStrictEqual(expected);
  });

  it('[SEC-008] an ID that is none is taken from an emptied entry, as from a named piece', async () => {
    // Arrange
    const params = { pieces: [{ ...namelessPiece('To'), subContentId: MARKUP }] };
    // Act
    await save(params);
    // Assert
    expect(params).toStrictEqual({ pieces: [{ params: {}, metadata: {} }] });
  });

  it('[H5P-002] an entry in a list that is empty already is not changed, and not counted as a change', async () => {
    // Arrange: what H5P's editor leaves when no type is chosen
    const params = {
      pieces: [{}, { params: {} }, { params: {}, metadata: {} }, { params: {}, subContentId: PIECE_ID }],
      chapters: [{}, { params: {} }],
    };
    const before = structuredClone(params);
    // Act
    const changed = await save(params);
    // Assert
    expect(changed).toBe(0);
    expect(params).toStrictEqual(before);
  });

  it('[SEC-008] markup inside such a piece is not stored, wherever the piece sits', async () => {
    // Arrange
    const piece = () => ({ ...namelessPiece(MARKUP), metadata: { title: 'Del', extra: MARKUP } });
    const params = { title: 'Celler', pieces: [piece()], slides: [{ content: piece() }], cover: piece() };
    // Act
    await save(params);
    // Assert
    expect(JSON.stringify(params)).not.toContain('onerror');
    expect(params).toStrictEqual({ title: 'Celler', pieces: [EMPTIED], slides: [{}] });
  });

  it.each([
    ['text', MARKUP],
    ['a list', [{ question: MARKUP }]],
    ['an empty list', []],
    ['null', null],
    ['a number', 7],
    ['a boolean', true],
    ['empty text', ''],
  ])('[SEC-008] params and metadata that are no object become empty objects: %s', async (_kind, value) => {
    // Arrange
    const params = { pieces: [{ params: value, metadata: value }] };
    // Act
    const changed = await save(params);
    // Assert
    expect(changed).toBe(2);
    expect(params).toStrictEqual({ pieces: [{ params: {}, metadata: {} }] });
  });

  it('[SEC-008] a key its field lets a named piece carry is taken from an emptied entry', async () => {
    // Arrange
    const params = {
      notes: [
        { ...namedPiece('Ein'), aside: 'ved sida av' },
        { ...namelessPiece('To'), aside: MARKUP },
      ],
    };
    // Act
    await save(params);
    // Assert
    expect(params.notes).toEqual([{ ...namedPiece('Ein'), aside: 'ved sida av' }, EMPTIED]);
  });
});

describe('[SEC-008] the fixes of a piece, and the names that can be read', () => {
  it('[SEC-008] a piece with a readable name gets none', () => {
    const piece = namedPiece('Ein');
    expect(unreadablePieceFixes(piece, [piece], 0)).toBeUndefined();
    expect(unreadablePieceFixes(piece, { cover: piece }, 'cover')).toBeUndefined();
  });

  it('[SEC-008] the fixes are returned, not made: the piece and its container are as they came', () => {
    // Arrange
    const piece = { library: 'H5P.Part', params: { question: 'x' }, metadata: {} };
    const [list, object] = [[piece], { cover: piece }];
    const before = structuredClone(piece);
    // Act
    const inList = unreadablePieceFixes(piece, list, 0);
    const underKey = unreadablePieceFixes(piece, object, 'cover');
    // Assert
    expect(inList).toEqual([
      { remove: 'library', from: piece },
      { set: 'params', on: piece, to: {} },
    ]);
    expect(underKey).toEqual([{ remove: 'cover', from: object }]);
    expect([list, object]).toEqual([[before], { cover: before }]);
    expect(unreadablePieceFixes({}, [{}], 0)).toEqual([]);
  });

  it('[H5P-002] a name with a version is read', () => {
    expect(readableLibraryName('H5P.Name 1.2')).toMatchObject({
      machineName: 'H5P.Name',
      majorVersion: 1,
      minorVersion: 2,
    });
  });

  // WHY: Lumi's own reader turns a list that holds one name into text and reads the name; this one does not.
  it.each([undefined, null, '', 7, { name: 'H5P.Name 1.2' }, ['H5P.Name 1.2'], 'H5P.Name', 'H5P.Name 1'])(
    '[H5P-002] anything else is no name: %j',
    (value) => {
      expect(readableLibraryName(value)).toBeUndefined();
    },
  );
});
