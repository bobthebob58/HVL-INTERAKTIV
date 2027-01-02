/**
 * Unit tests of the questions a played «Sett med spørsmål» (Question Set) is given: an entry without a content type is
 * left out, also where the set lies inside a «Kolonne» (Column) or an «Interaktiv bok» (Interactive Book). Other lists
 * keep their empty entries, parameters without an empty question keep their exact text, and the model handed in is
 * not changed.
 *
 * Spec: SEC-008
 */
import { LibraryManager, fsImplementations, type IPlayerModel } from '@lumieducation/h5p-server';
import { afterAll, describe, expect, it } from 'vitest';
import { withFittedContents } from '../../../src/h5p/semantics/playedParams.js';
import { removeSyntheticLibraryDirs, syntheticLibraryDir } from '../../support/syntheticLibraries.js';
import { MARKUP } from '../../support/undeclaredKeys.js';

afterAll(removeSyntheticLibraryDirs);

const list = (name: string, field: unknown) => ({ name, type: 'list', field });
const piece = (name: string, library: string) => ({ name, type: 'library', options: [`${library} 1.0`] });
/** The parts of the real types' semantics that decide where a Question Set can lie. */
const LIBRARIES = [
  { machineName: 'H5P.Part', semantics: [{ name: 'text', type: 'text' }] },
  {
    machineName: 'H5P.QuestionSet',
    runnable: true,
    semantics: [list('questions', piece('question', 'H5P.Part')), { name: 'poolSize', type: 'number' }],
  },
  {
    machineName: 'H5P.Column',
    runnable: true,
    semantics: [
      list('content', {
        name: 'content',
        type: 'group',
        fields: [piece('content', 'H5P.QuestionSet'), { name: 'useSeparator', type: 'text' }],
      }),
    ],
  },
  {
    machineName: 'H5P.InteractiveBook',
    runnable: true,
    semantics: [list('chapters', { name: 'item', type: 'group', fields: [piece('chapter', 'H5P.Column')] })],
  },
  {
    machineName: 'H5P.OtherList',
    runnable: true,
    semantics: [list('questions', piece('question', 'H5P.Part'))],
  },
];
const manager = new LibraryManager(new fsImplementations.FileLibraryStorage(syntheticLibraryDir(LIBRARIES)));

/** The text the player page carries for an activity's parameters (JSON text). */
async function playedText(library: string, jsonContent: string): Promise<string> {
  const contents = { 'cid-c1': { library: `${library} 1.0`, jsonContent } };
  const model = { contentId: 'c1', integration: { contents } } as unknown as IPlayerModel;
  const fitted = await withFittedContents(model, (name) => manager.getSemantics(name));
  expect(contents['cid-c1'].jsonContent, 'the model handed in').toBe(jsonContent);
  return (fitted.integration.contents as unknown as typeof contents)['cid-c1'].jsonContent;
}
const played = async (library: string, params: unknown): Promise<unknown> =>
  JSON.parse(await playedText(library, JSON.stringify(params)));

const question = (text: string) => ({ library: 'H5P.Part 1.0', params: { text }, metadata: { title: text } });
const [ONE, TWO] = [question('Ein'), question('To')];
const inColumn = (set: unknown) => ({
  content: [{ content: { library: 'H5P.QuestionSet 1.0', params: set }, useSeparator: 'auto' }],
});
const inBook = (set: unknown) => ({ chapters: [{ library: 'H5P.Column 1.0', params: inColumn(set) }] });

describe('[SEC-008] the questions a played Question Set is given', () => {
  it.each([
    ['first', [{}, ONE, TWO]],
    ['between', [ONE, {}, TWO]],
    ['last', [ONE, TWO, {}]],
    ['between, with the empty keys a fitting leaves', [ONE, { params: {}, metadata: {} }, TWO]],
    ['between, with content but no name', [ONE, { params: { text: MARKUP }, metadata: { title: 'x' } }, TWO]],
  ])('[SEC-008] hold no entry without a content type: %s', async (_where, questions) => {
    // Act
    const shown = await played('H5P.QuestionSet', { questions, poolSize: 1 });
    // Assert
    expect(shown).toStrictEqual({ questions: [ONE, TWO], poolSize: 1 });
  });

  it.each([
    ['a «Kolonne»', 'H5P.Column', inColumn],
    ['a page of an «Interaktiv bok»', 'H5P.InteractiveBook', inBook],
  ] as const)('[SEC-008] also where the set lies in %s', async (_place, library, around) => {
    // Act
    const shown = await played(library, around({ questions: [ONE, {}, TWO] }));
    // Assert
    expect(shown).toStrictEqual(around({ questions: [ONE, TWO] }));
  });

  it('[SEC-008] are none when every entry is empty, so H5P shows its own text for an empty set', async () => {
    expect(await played('H5P.QuestionSet', { questions: [{}, {}] })).toStrictEqual({ questions: [] });
  });

  it('[SEC-008] another type’s list with the same name keeps its empty entry', async () => {
    const params = { questions: [ONE, {}, TWO] };
    expect(await played('H5P.OtherList', params)).toStrictEqual(params);
  });

  it('[SEC-008] a set without an empty entry keeps its exact text', async () => {
    // Arrange: spacing that writing the JSON again would lose
    const spaced = JSON.stringify({ questions: [ONE, TWO] }, null, 2);
    // Act and assert
    expect(await playedText('H5P.QuestionSet', spaced)).toBe(spaced);
  });
});
