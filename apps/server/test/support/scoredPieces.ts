/**
 * scoredPieces — builds the scored pieces a «Kolonne» can hold (MultiChoice, Single Choice Set, Summary, QuestionSet,
 * Course Presentation) with short Nynorsk texts, and saves and publishes an activity that holds them.
 *
 * Why: whether a Column's score is right depends on which pieces it holds, in which order, and which of them were
 *      finished before a break (LTI-012). The browser tests and the end-to-end test of that score need the same
 *      pieces in many orders, so they build them here.
 * Spec: LTI-012, H5P-009
 * Invariants:
 *   - Every piece, question and group of statements has a UUID as its `subContentId`, as H5P's editor gives it.
 *   - The first alternative (statement) stored is the right one, as the libraries' own rule is; MultiChoice keeps
 *     the stored order on screen.
 *   - The activity is saved through the editor's own save, with the libraries' Nynorsk defaults filled in, so the
 *     server's checks run on it.
 * Collaborators: ./scoredPiecePlay.ts (plays them), ../../src/learningDesign/patterns/semanticDefaults.ts.
 * Tests: apps/server/test/h5p/columnResults.browser.int.test.ts,
 *   apps/server/test/h5p/columnResultsResumed.browser.int.test.ts,
 *   apps/server/test/h5p/columnWholePieces.browser.int.test.ts,
 *   apps/server/test/h5p/summaryRestore.browser.int.test.ts, apps/server/e2e/columnScoreToCanvas.e2e.test.ts,
 *   apps/server/test/h5p/videoWithoutSubmitScreen.browser.int.test.ts,
 *   apps/server/test/h5p/columnWithPresentation.browser.int.test.ts
 */
import { randomUUID } from 'node:crypto';
import type { Readable } from 'node:stream';
import type { IContentMetadata, IUser } from '@lumieducation/h5p-server';
import type { H5pRuntime } from '../../src/h5p/createH5pRuntime.js';
import type { Database } from '../../src/infra/prismaClient.js';
import { withSemanticDefaults } from '../../src/learningDesign/patterns/semanticDefaults.js';

/** A piece inside an activity: its library, its parameters and its ID. */
export interface Piece {
  readonly library: string;
  readonly subContentId: string;
  readonly metadata: { readonly title: string; readonly license: string; readonly contentType: string };
  readonly params: Record<string, unknown>;
}

const piece = (library: string, contentType: string, params: Record<string, unknown>): Piece => ({
  library,
  subContentId: randomUUID(),
  metadata: { title: contentType, license: 'U', contentType },
  params,
});
const paragraph = (text: string) => `<p>${text}</p>`;

/**
 * A MultiChoice worth one point; the first option is right.
 * @param autoCheck - Whether it checks itself when an option is picked (off by default, as in the library).
 */
export const multiChoice = (autoCheck = false): Piece =>
  piece('H5P.MultiChoice 1.16', 'Multiple Choice', {
    question: paragraph('Kva er rett?'),
    behaviour: { randomAnswers: false, autoCheck },
    answers: [
      { text: '<div>Rett</div>', correct: true },
      { text: '<div>Gale</div>', correct: false },
    ],
  });

/** A text with no score. */
export const text = (words: string): Piece =>
  piece('H5P.AdvancedText 1.1', 'Text', { text: paragraph(words) });

/** The names of a set's questions and of a Summary's groups, in order. */
const NAMES = ['ein', 'to', 'tre'];

/**
 * A Single Choice Set: question «Spørsmål ein» has the alternatives «rett ein» and «gale ein», and so on.
 * @param questions - How many questions (at most three).
 * @param autoContinue - Whether the set moves on by itself after an answer (its default) or by its own button.
 */
export const singleChoiceSet = (questions: number, autoContinue = true): Piece =>
  piece('H5P.SingleChoiceSet 1.11', 'Single Choice Set', {
    choices: NAMES.slice(0, questions).map((name) => ({
      subContentId: randomUUID(),
      question: paragraph(`Spørsmål ${name}`),
      answers: [paragraph(`rett ${name}`), paragraph(`gale ${name}`)],
    })),
    behaviour: { autoContinue, timeoutCorrect: 500, timeoutWrong: 500, soundEffectsEnabled: false },
  });

/**
 * A Summary: its first group has the statements «rett ein», «gale ein» and «feil ein», and so on.
 * @param groups - How many groups (at most three).
 */
export const summary = (groups: number): Piece =>
  piece('H5P.Summary 1.10', 'Summary', {
    intro: paragraph('Vel rett påstand'),
    summaries: NAMES.slice(0, groups).map((name) => ({
      subContentId: randomUUID(),
      summary: ['rett', 'gale', 'feil'].map((word) => paragraph(`${word} ${name}`)),
      tip: '',
    })),
  });

/** A QuestionSet of these questions, without a start page. */
export const questionSet = (questions: readonly Piece[]): Piece =>
  piece('H5P.QuestionSet 1.21', 'Question Set', {
    introPage: { showIntroPage: false },
    progressType: 'dots',
    questions,
  });

/**
 * A Course Presentation, in the version H5P.Column 1.22 offers, with one of these pieces on each slide; H5P adds the
 * summary slide. Its `params` also make an activity of H5P.CoursePresentation 1.28.
 */
export const presentation = (slides: readonly Piece[]): Piece =>
  piece('H5P.CoursePresentation 1.27', 'Course Presentation', {
    presentation: {
      slides: slides.map((action) => ({
        slideBackgroundSelector: {},
        elements: [{ x: 3, y: 5, width: 94, height: 90, action, displayAsButton: false, invisible: false }],
      })),
      keywordListEnabled: true,
      globalBackgroundSelector: {},
      keywordListAlwaysShow: false,
      keywordListAutoHide: false,
      keywordListOpacity: 90,
    },
    override: { activeSurface: false, hideSummarySlide: false, enablePrintButton: false },
  });

/** The parameters of a «Kolonne» that holds these pieces. */
export const columnParams = (pieces: readonly Piece[]): Record<string, unknown> => ({
  content: pieces.map((content) => ({ content, useSeparator: 'auto' })),
});

/** The parts of a testbed the save needs; the HTTP and the app testbed both have them. */
export interface SavingTestbed {
  readonly runtime: H5pRuntime;
  readonly db: Database;
}

/**
 * Saves an activity through the editor's save and publishes it to everyone at HVL.
 * @param tb - The running server's testbed.
 * @param author - The teacher who owns it.
 * @param library - The main library, e.g. `H5P.Column 1.22`.
 * @param params - Its parameters; missing fields get the libraries' Nynorsk defaults.
 * @param files - Files the parameters name, by path, e.g. a video's clip.
 * @returns The activity's ID.
 */
export async function publishActivity(
  tb: SavingTestbed,
  author: IUser,
  library: string,
  params: Record<string, unknown>,
  files: Readonly<Record<string, Readable>> = {},
): Promise<string> {
  const { editor } = tb.runtime;
  const metadata = { title: 'Poeng', license: 'U', defaultLanguage: 'nn' } as unknown as IContentMetadata;
  const filled = await withSemanticDefaults(params, library, editor.libraryManager, 'nn');
  let id: string | undefined;
  if (Object.keys(files).length > 0) {
    // WHY: a file belongs to an activity, so the activity exists before its files are stored and used.
    id = String(
      await editor.saveOrUpdateContent(undefined, { content: [] }, metadata, 'H5P.Column 1.22', author),
    );
    for (const [path, stream] of Object.entries(files))
      await editor.contentStorage.addFile(id, path, stream, author);
  }
  id = String(await editor.saveOrUpdateContent(id, filled, metadata, library, author));
  await tb.db.h5PContent.update({ where: { id }, data: { status: 'published', visibility: 'organisation' } });
  return id;
}
