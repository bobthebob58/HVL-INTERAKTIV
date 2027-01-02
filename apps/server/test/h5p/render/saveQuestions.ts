/**
 * saveQuestions — runs the scripts that answer a refused save (src/h5p/render/client) in a simulated document (jsdom),
 * with a server and an author that answer as the test says, and records what the page was told.
 *
 * Why: the two questions at a save (learners' progress, D-093; a newer stored version, D-248) are built and answered by
 *      the same scripts, and their tests need the same page around them. jsdom has no `showModal`, so opening, focus,
 *      Tab and Escape are proven in Chromium (../../learningDesign/safeEditing/*.browser.int.test.ts).
 * Spec: PROD-013, UD-006
 * Invariants:
 *   - The texts are the real ones of the page (Nynorsk).
 *   - Every request and every announcement is kept in order, each announcement with the number of requests before it.
 * Collaborators: ./clientScripts.ts, ../../../src/learningDesign/safeEditing/saveChoiceMessages.ts and
 *   saveOutdatedMessages.ts.
 * Tests: used by ./editorSaveChoiceScript.test.ts, ./editorOutdatedScript.test.ts and ./editorSaveAnswersScript.test.ts.
 */
import { JSDOM } from 'jsdom';
import { saveChoiceMessages } from '../../../src/learningDesign/safeEditing/saveChoiceMessages.js';
import { saveOutdatedMessages } from '../../../src/learningDesign/safeEditing/saveOutdatedMessages.js';
import { runClientScripts } from './clientScripts.js';

/** A choice in either dialog. */
export type Choice = 'reset' | 'copy' | 'anyway' | 'cancel';

/** What a dialog shows (../../../src/h5p/render/client/editorDialog.js). */
export interface DialogView {
  readonly id: string;
  readonly title: string;
}

/** What the scripts define that the tests use. */
export interface QuestionScript {
  hvliBuildDialog(view: DialogView): { dialog: HTMLDialogElement; buttons: HTMLButtonElement[] };
  hvliSaveChoiceView(texts: object, inCanvas: boolean): DialogView;
  hvliOutdatedView(texts: object, inCanvas: boolean): DialogView;
  hvliAnswerRefusal(error: object, content: object, page: object, answers: object): Promise<void>;
  hvliAskInDialog: (view: DialogView) => Promise<Choice>;
  hvliSaveContent: (...args: unknown[]) => Promise<unknown>;
  hvliSaveAsCopy: (...args: unknown[]) => Promise<unknown>;
}

/** The refusal that asks about learners' progress. */
export const RESET_NEEDED = { resetNeeded: true };
/** The refusal of a form that is older than the version with this fingerprint. */
export const outdated = (stored: string) => ({ outdated: true, stored });

/** Loads the scripts into a fresh document; `posted` collects what they post to the framing page. */
export const loadQuestions = () => {
  const { document } = new JSDOM('<!doctype html><html lang="nn"><body></body></html>').window;
  const posted: unknown[] = [];
  const parent = { postMessage: (message: unknown) => posted.push(message) };
  const globals = { document, window: { parent }, location: { origin: 'https://x.test' } };
  const names = ['editorDialog.js', 'editorSaveChoice.js', 'editorOutdated.js', 'editorSaveAnswers.js'];
  return { posted, run: runClientScripts<QuestionScript>(names, globals) };
};

/** How a test lets a refused save go on. */
export interface Course {
  readonly inCanvas?: boolean;
  /** What the author chooses at each question, in order. */
  readonly choices: readonly Choice[];
  /** The refusals of the requests that follow, in order; a request without one is stored. */
  readonly refusals?: readonly object[];
}

/**
 * Lets the author answer a refused save, and records all that follows.
 * @param refusal - The refusal of the first save, which was sent with `basedOn: 'f1'`.
 * @param course - The author's choices and the server's answers.
 * @returns The questions asked (the dialogs' IDs), the requests with their answers, and what the page was told.
 */
export async function answerRefusal(refusal: object, course: Course) {
  const { posted, run } = loadQuestions();
  const inCanvas = course.inCanvas ?? false;
  const asked: string[] = [];
  const requests: unknown[] = [];
  const respond = (request: unknown) => {
    const refused = course.refusals?.[requests.length];
    requests.push(request);
    return refused ? Promise.reject(refused) : Promise.resolve({ contentId: 'copy-1', stored: 'f9' });
  };
  run.hvliAskInDialog = ({ id }) => Promise.resolve(course.choices[asked.push(id) - 1] ?? 'cancel');
  run.hvliSaveContent = (content, _id, _config, answers) => respond({ content, answers });
  run.hvliSaveAsCopy = () => respond('copy');
  const settled: unknown[][] = [];
  const saved: unknown[] = [];
  const announced: [string, number][] = [];
  const page = {
    config: {
      inCanvas,
      saveChoice: saveChoiceMessages('nn', inCanvas),
      saveOutdated: saveOutdatedMessages('nn', inCanvas),
      messages: { failed: 'Feil.' },
    },
    contentId: 'c1',
    saved: (result: unknown) => saved.push(result),
    copied: () => saved.push('as a new version'),
    settle: (...settledWith: unknown[]) => settled.push(settledWith),
    announce: (text: string) => announced.push([text, requests.length]),
    holdSave: () => announced.push(['held', requests.length]),
  };
  await run.hvliAnswerRefusal(refusal, CONTENT, page, { basedOn: 'f1' });
  return { asked, requests, settled, saved, posted, announced };
}

/** The editor's content of the refused save. */
export const CONTENT = { library: 'H5P.MultiChoice 1.16', params: '{}' };
