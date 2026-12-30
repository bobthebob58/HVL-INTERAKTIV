/**
 * branchingForm — the clicks an author makes with the alternatives of a branching question («Forgreiningsspørsmål») in
 * the real editor of a Branching Scenario: open the question, choose the next step of an alternative, close it.
 *
 * Why: whether a choice of next step is stored on its own alternative depends on what H5P's own editor draws beside
 *      each alternative, which only real clicks reach; several tests make the same ones.
 * Spec: H5P-009
 * Invariants:
 *   - Every wait is for a state of the form, never a fixed time.
 *   - The scenario is the example package, whose last piece is a question that nothing follows, with one text added
 *     behind it (`EXTRA`); a next step is the number of a piece in it, or -1 for an end.
 * Collaborators: ./editorLists.ts (the rows and the opening of a form),
 *   ../learningDesign/patterns/skeletonCreationSettling.ts (when the form is built).
 * Tests: used by apps/server/test/h5p/editorBranchingChoices.browser.int.test.ts
 */
import type { Browser, Frame, Locator, Page } from 'playwright-core';
import { builtEditor } from '../learningDesign/patterns/skeletonCreationSettling.js';
import { listOf, nameIn, openChangedForm, rowOf, type ListBench } from './editorLists.js';

/** The number and the title of the text, which says its title, that only one alternative leads to.
 *  @spec H5P-009 */
export const EXTRA = { id: 5, title: 'Ekstratekst' };

interface Alternative {
  text: string;
  nextContentId?: number;
}
interface Scenario {
  branchingScenario: {
    content: {
      nextContentId?: number;
      type: {
        metadata: { title: string };
        subContentId: string;
        params: { text?: string; branchingQuestion?: { alternatives: Alternative[] } };
      };
    }[];
  };
}

const alternativesOf = (scenario: Scenario): Alternative[] =>
  scenario.branchingScenario.content[4]!.type.params.branchingQuestion!.alternatives;

/**
 * Imports the example scenario, gives its last question four alternatives and opens it in the editor.
 * @param bench - The test's server, author and address.
 * @param browser - The browser to open a page in.
 * @param nextSteps - Each alternative's name and next step.
 * @returns The page, H5P's editor frame, the list of alternatives, the errors the page threw, and `stored`, which
 *   reads the alternatives («Alfa→0») and the scenario's titles from the database.
 */
export async function openScenario(bench: ListBench, browser: Browser, nextSteps: Record<string, number>) {
  const { page, form, errors, stored } = await openChangedForm<Scenario>(
    bench,
    browser,
    'BranchingScenario',
    (scenario) => {
      const { content } = scenario.branchingScenario;
      const extra = structuredClone(content[0]!);
      extra.nextContentId = -1;
      extra.type.metadata.title = EXTRA.title;
      extra.type.params.text = `<p>${EXTRA.title}</p>`;
      extra.type.subContentId = '3f6a2c1e-8b4d-4e7f-9a1c-5d2e6f7a8c05';
      content.push(extra);
      content[4]!.type.params.branchingQuestion!.alternatives = Object.entries(nextSteps).map(
        ([text, nextContentId]) => ({ ...alternativesOf(scenario)[0], text, nextContentId }),
      );
    },
  );
  await form.locator('.tour-button').click();
  await openLastQuestion(page, form);
  return {
    page,
    form,
    errors,
    list: listOf(form, 'alternatives'),
    stored: async () => {
      const scenario = await stored();
      return {
        alternatives: alternativesOf(scenario).map((a) => `${a.text}→${a.nextContentId}`),
        titles: scenario.branchingScenario.content.map((piece) => piece.type.metadata.title),
      };
    },
  };
}

/**
 * Opens the form of the scenario's last question.
 * @param page - The page the scenario is on.
 * @param form - H5P's editor frame.
 */
export async function openLastQuestion(page: Page, form: Frame): Promise<void> {
  // WHY: H5P draws a scenario's last pieces first in the page.
  await form.locator('.canvas .branchingquestion.draggable .draggable-wrapper').first().dblclick();
  await form.locator('.editor-overlay').waitFor();
  await builtEditor(page);
}

/**
 * Closes the question's form with its own «Ferdig» (done).
 * @param form - H5P's editor frame.
 */
export async function closeQuestion(form: Frame): Promise<void> {
  await form.locator('.editor-overlay .button-blue').click();
  await form.locator('.editor-overlay').waitFor({ state: 'detached' });
}

/** H5P's own selects for the next step; the feedback's picture field has another one, for its licence. */
const choicesIn = (row: Locator): Locator =>
  row.locator('.editor-overlay-branching-options > fieldset > .content > .field > select');

/**
 * Chooses «hopp til ei anna grein» (jump to another branch) for an alternative, and the piece to jump to.
 * @param list - The question's alternatives.
 * @param name - The alternative's name.
 * @param id - The piece's number.
 */
export async function chooseNextStep(list: Locator, name: string, id: number): Promise<void> {
  const row = rowOf(list, name);
  const [action, target] = [choicesIn(row).nth(0), choicesIn(row).nth(1)];
  if (!(await action.isVisible()))
    await row.locator('.editor-overlay-branching-options > fieldset > .title').click();
  if ((await action.inputValue()) !== 'old-content') await action.selectOption('old-content');
  await target.selectOption(String(id));
}

/**
 * The next step each alternative shows on the page, in order.
 * @param list - The question's alternatives.
 * @returns «Alfa→0» for a jump, «Alfa→-» for an end.
 */
export async function shownNextSteps(list: Locator): Promise<string[]> {
  const rows = await list.locator(':scope > li').all();
  return Promise.all(
    rows.map(async (row) => {
      const jumps = (await choicesIn(row).count()) > 1;
      const target = jumps ? await choicesIn(row).nth(1).inputValue() : '-';
      return `${nameIn((await row.textContent()) ?? '')}→${target}`;
    }),
  );
}
