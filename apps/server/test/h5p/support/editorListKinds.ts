/**
 * The lists of rows that the browser tests of H5P's editor remove rows from: for each, the content type, the field,
 * how to fill it with four named items, and where its items are in the stored parameters.
 *
 * Why: every list of rows is removed from in the same way, and only these five things differ.
 * Spec: H5P-009, UD-006
 * Tests: apps/server/test/h5p/editorListRows.browser.int.test.ts
 */
import { nameIn, NAMES } from '../../support/editorLists.js';

interface Answer {
  text: string;
}
interface Piece {
  content: { params: { text?: string; answers?: Answer[] }; subContentId: string };
}
/** The parameters of an activity, or of a question or page in one, that hold a list. */
export interface Params {
  answers?: Answer[];
  content?: Piece[];
}

interface QuestionSet {
  questions: [{ params: Params }];
}
interface Book {
  chapters: [{ params: Params }];
}
interface Blanks {
  questions: string[];
}

/** Four answers with the test's names, made from the first one. */
export const fourAnswers = ([first]: Answer[]): Answer[] =>
  NAMES.map((name) => ({ ...first, text: `<div>${name}</div>` }));
const fourPieces = ([first]: Piece[]): Piece[] =>
  NAMES.map((name, i) => {
    const piece = structuredClone(first!);
    piece.content.params.text = `<p>${name}</p>`;
    piece.content.subContentId = `3f6a2c1e-8b4d-4e7f-9a1c-5d2e6f7a8c0${i}`;
    return piece;
  });
/** The names of stored items, in order. */
export const namesIn = (items: unknown[] = []): string[] => items.map((item) => nameIn(JSON.stringify(item)));

/** A kind of list: the field that holds it, the activity's type, how to fill it, and its items in the parameters. */
export interface Kind {
  list: string;
  type: string;
  field: 'answers' | 'content' | 'questions';
  change: (params: never) => void;
  items: (params: never) => unknown[] | undefined;
}
/** The lists of rows the tests use. */
export const KINDS: Kind[] = [
  {
    list: 'the answers of a «Fleirval»',
    type: 'MultiChoice',
    field: 'answers',
    change: (params: Params) => void (params.answers = fourAnswers(params.answers!)),
    items: ({ answers }: Params) => answers,
  },
  {
    list: 'the answers of a question in a «Spørsmålssett»',
    type: 'QuestionSet',
    field: 'answers',
    change: ({ questions: [{ params }] }: QuestionSet) =>
      void (params.answers = fourAnswers(params.answers!)),
    items: ({ questions: [{ params }] }: QuestionSet) => params.answers,
  },
  {
    list: 'the pieces of a «Kolonne»',
    type: 'Column',
    field: 'content',
    change: (params: Params) => void (params.content = fourPieces(params.content!)),
    items: ({ content }: Params) => content,
  },
  {
    list: 'the pieces of a page in an «Interaktiv bok»',
    type: 'InteractiveBook',
    field: 'content',
    change: ({ chapters: [{ params }] }: Book) => void (params.content = fourPieces(params.content!)),
    items: ({ chapters: [{ params }] }: Book) => params.content,
  },
  {
    list: 'the text blocks of «Fyll inn orda»',
    type: 'Blanks',
    field: 'questions',
    change: (params: Blanks) => void (params.questions = NAMES.map((name) => `<p>${name} *ord*</p>`)),
    items: ({ questions }: Blanks) => questions,
  },
];
