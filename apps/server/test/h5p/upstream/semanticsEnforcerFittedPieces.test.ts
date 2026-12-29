/**
 * Tests that Lumi's installed SemanticsEnforcer accepts what our fitting leaves of a piece of sub-content that names no
 * content type, in the order a save runs the two: SubContentPolicy first, then Lumi (D-223).
 *
 * Lumi alone refuses a save that holds such a piece with content in a list (`missing-library-name`); the last test
 * takes a kept piece for an answer too, since our fitting is needed for either.
 *
 * Spec: SEC-008, H5P-002
 */
import { afterAll, describe, expect, it } from 'vitest';
import { LibraryManager, fsImplementations } from '@lumieducation/h5p-server';
import { SemanticsEnforcer } from '../../../src/h5p/lumiInternals.js';
import { SubContentPolicy } from '../../../src/h5p/semantics/SubContentPolicy.js';
import { removeSyntheticLibraryDirs, syntheticLibraryDir } from '../../support/syntheticLibraries.js';

afterAll(removeSyntheticLibraryDirs);

const MAIN = { machineName: 'H5P.PieceProbe', majorVersion: 1, minorVersion: 0 };
const ID = '5f1c2a3b-4d5e-4f60-8a7b-9c0d1e2f3a4b';
const pieceField = (name: string) => ({ name, type: 'library', options: ['H5P.Allowed 1.0'] });

/** The places a piece can sit: an item of a list, a field of a list's group, a field of the library itself. */
const LIBRARIES = [
  {
    machineName: MAIN.machineName,
    runnable: true,
    semantics: [
      { name: 'items', type: 'list', field: pieceField('item') },
      {
        name: 'slides',
        type: 'list',
        field: {
          name: 'slide',
          type: 'group',
          fields: [{ name: 'title', type: 'text' }, pieceField('piece')],
        },
      },
      pieceField('single'),
    ],
  },
  { machineName: 'H5P.Allowed', semantics: [{ name: 'text', type: 'text' }] },
];

type Params = Record<string, unknown>;

const named = (text: string) => ({
  library: 'H5P.Allowed 1.0',
  params: { text },
  metadata: { title: text },
  subContentId: ID,
});
const nameless = () => ({ params: { text: 'Hidden' }, metadata: { title: 'Hidden' }, subContentId: ID });

const libraryManager = () =>
  new LibraryManager(new fsImplementations.FileLibraryStorage(syntheticLibraryDir(LIBRARIES)));

/** Runs our policy and then Lumi's enforcer, as a save does, and returns what each of them left. */
async function save(params: Params): Promise<{ fitted: Params; stored: Params }> {
  const manager = libraryManager();
  await new SubContentPolicy(manager).enforce(params, {}, MAIN);
  // WHY: kept apart, because Lumi itself removes a nameless piece under a key: only this shows our part.
  const fitted = structuredClone(params);
  await new SemanticsEnforcer(manager).enforceSemanticStructure(params, MAIN);
  return { fitted, stored: params };
}

describe('[SEC-008] upstream: Lumi accepts what our fitting leaves of a piece without a name', () => {
  it('[SEC-008] an item of a list is emptied in its place, and Lumi keeps the entry there', async () => {
    // Arrange
    const params = { items: [named('First'), nameless(), named('Last')] };
    const expected = {
      items: [named('First'), { params: {}, metadata: {}, subContentId: ID }, named('Last')],
    };
    // Act
    const { fitted, stored } = await save(params);
    // Assert: three items still, and the one after the emptied entry has kept its position
    expect(fitted).toEqual(expected);
    expect(stored).toEqual(expected);
  });

  it("[SEC-008] in a list's groups the piece is gone, and Lumi keeps every group with its other fields", async () => {
    // Arrange
    const params = {
      slides: [
        { title: 'One', piece: named('First') },
        { title: 'Two', piece: nameless() },
        { title: 'Three', piece: named('Last') },
      ],
    };
    const expected = {
      slides: [
        { title: 'One', piece: named('First') },
        { title: 'Two' },
        { title: 'Three', piece: named('Last') },
      ],
    };
    // Act
    const { fitted, stored } = await save(params);
    // Assert
    expect(fitted).toEqual(expected);
    expect(stored).toEqual(expected);
  });

  it('[SEC-008] a piece directly in the fields is gone before Lumi reads the parameters', async () => {
    // Arrange
    const params = { items: [named('First')], single: nameless() };
    const expected = { items: [named('First')] };
    // Act
    const { fitted, stored } = await save(params);
    // Assert
    expect(fitted).toEqual(expected);
    expect(stored).toEqual(expected);
  });

  it('[H5P-002] the empty entries the editor leaves in a list pass both unchanged', async () => {
    // Arrange: an entry without a chosen type, with and without its empty parts
    const entries = () => [{}, { params: {} }, { params: {}, metadata: {}, subContentId: ID }];
    // Act
    const { fitted, stored } = await save({ items: entries() });
    // Assert
    expect(fitted).toEqual({ items: entries() });
    expect(stored).toEqual({ items: entries() });
  });

  it('[SEC-008] upstream pin: the gap our fitting closes: Lumi alone refuses the save or keeps the content of a nameless list item', async () => {
    // Arrange
    const params: Params = { items: [nameless()] };
    const enforcer = new SemanticsEnforcer(libraryManager());
    // Act
    const outcome = await enforcer.enforceSemanticStructure(params, MAIN).then(
      () => ({ kept: params.items }),
      (error: { errorId?: string }) => ({ refused: error.errorId }),
    );
    // Assert
    // UPSTREAM: https://github.com/Lumieducation/H5P-Nodejs-library/blob/v11.0.40/packages/h5p-server/src/SemanticsEnforcer.ts
    // refuses it. When this fails after an upgrade, Lumi empties or removes the item itself:
    // read then whether ../../../src/h5p/semantics/unreadablePiece.ts is still needed.
    expect([{ kept: [nameless()] }, { refused: 'missing-library-name' }]).toContainEqual(outcome);
  });
});
