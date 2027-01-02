/**
 * emptyQuestions — leaves the entries without a content type out of the questions a played «Sett med spørsmål»
 * (`H5P.QuestionSet`) is given.
 *
 * Why: an author who sets a question's type back to «-» leaves an entry without a content type in the list. H5P's
 *      player makes no question of it, but still counts it. Its result page then reads the title of every question at
 *      the wrong place and stops with a script error when the entry stands before the last question, so the learner
 *      gets a blank page. It saves the answers by counting the real questions and reads them back by place in the
 *      list, so a learner who comes back also loses the answers after the empty entry (D-245).
 * Spec: SEC-008, H5P-005
 * Invariants:
 *   - Only a list `questions` of an H5P.QuestionSet, any version, wherever the set lies in the activity. An entry goes
 *     when its `library` cannot be read as a name (./paramsWalker.ts), which is also what the fitting has emptied.
 *   - When every entry is empty the list is empty, and H5P shows its own text for a set without questions.
 *   - Changes the parameters it is given: ./playedParams.ts hands it the player page's copy. The stored row, the
 *     editor's form and a downloaded package keep the entry, so the author's choice is not changed.
 *   - Nothing of ours pairs a played question with a stored one by its place. «Innsikt» (Insight) and the xAPI
 *     statements name a question by its `subContentId`. The rule for when an edit resets learners' progress
 *     (../../learningDesign/safeEditing/structureSignature.ts) reads the stored list: moving or removing an empty entry
 *     in front of a question counts there as a change, so it can ask the author once too often, never too seldom.
 * Collaborators: ./playedParams.ts (the only caller), ./paramsWalker.ts (the reading of a name).
 * Tests: apps/server/test/h5p/semantics/emptyQuestions.test.ts,
 *   apps/server/test/h5p/questionSetEmptyQuestion.browser.int.test.ts
 */
import { isObject } from '../../learningDesign/safeEditing/subContentNodes.js';
import { readableLibraryName } from './paramsWalker.js';

const isRealQuestion = (entry: unknown): boolean =>
  isObject(entry) && readableLibraryName(entry.library) !== undefined;

/**
 * Takes the entries without a content type out of a Question Set's questions.
 * @param library - The library of the activity or of one piece in it, e.g. `H5P.QuestionSet 1.21`.
 * @param params - Its parameters; changed in place.
 * @returns How many entries were taken out; 0 for any other library.
 * @example
 * leaveOutEmptyQuestions('H5P.QuestionSet 1.21', { questions: [first, {}, second] }); // 1; questions: [first, second]
 * @spec SEC-008
 */
export function leaveOutEmptyQuestions(library: unknown, params: unknown): number {
  if (readableLibraryName(library)?.machineName !== 'H5P.QuestionSet') return 0;
  if (!isObject(params) || !Array.isArray(params.questions)) return 0;
  const all: unknown[] = params.questions;
  // UPSTREAM: https://github.com/h5p/h5p-question-set/blob/1.21.14/js/questionset.js#L673 reads the list by the real questions' places, no issue is filed.
  // This file can go when the release in use skips such an entry there and where it reads the saved answers back: the
  // browser test named above then passes without it.
  const real = all.filter(isRealQuestion);
  if (real.length < all.length) params.questions = real;
  return all.length - real.length;
}
