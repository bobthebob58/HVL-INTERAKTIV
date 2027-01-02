/**
 * Unit tests for the question about learners' progress (src/h5p/render/client/editorSaveChoice.js, in the dialog of
 * editorDialog.js) in a simulated document: what the dialog holds in the portal and in Canvas, what each choice does
 * after the 409 `hvl:learner-state-reset-needed`, and what the status region is told while its request runs (D-093,
 * D-098). Opening, focus, Tab and Escape: ../../learningDesign/safeEditing/saveChoiceRoundTrip.browser.int.test.ts.
 *
 * Spec: PROD-013, UD-006
 */
import { describe, expect, it } from 'vitest';
import { saveChoiceMessages } from '../../../src/learningDesign/safeEditing/saveChoiceMessages.js';
import { answerRefusal, CONTENT, loadQuestions, RESET_NEEDED, type Choice } from './saveQuestions.js';

const PORTAL = saveChoiceMessages('nn', false);
const CANVAS = saveChoiceMessages('nn', true);
const ID = 'hvl-save-choice';

const built = (texts: object, inCanvas: boolean) => {
  const { run } = loadQuestions();
  return run.hvliBuildDialog(run.hvliSaveChoiceView(texts, inCanvas));
};
const answer = (choice: Choice, inCanvas: boolean, refusals: object[] = []) =>
  answerRefusal(RESET_NEEDED, { inCanvas, choices: [choice], refusals });

describe('[PROD-013] the save choice dialog', () => {
  it('[PROD-013] in the portal: a named, described dialog with reset, copy and «Avbryt» last, which has focus first', () => {
    // Act
    const { dialog, buttons } = built(PORTAL, false);
    // Assert
    const text = (id: string | null) => dialog.querySelector(`#${id ?? ''}`)?.textContent;
    expect(dialog.id).toBe(ID);
    expect(text(dialog.getAttribute('aria-labelledby'))).toBe(PORTAL.title);
    expect(dialog.querySelector('h2')?.id).toBe('hvl-save-choice-title');
    expect(text(dialog.getAttribute('aria-describedby'))).toBe(PORTAL.body);
    expect(buttons.map((b) => [b.value, b.textContent])).toEqual([
      ['reset', PORTAL.reset],
      ['copy', PORTAL.saveAsCopy],
      ['cancel', PORTAL.cancel],
    ]);
    expect(buttons[2]?.hasAttribute('autofocus')).toBe(true);
    expect(text(buttons[1]?.getAttribute('aria-describedby') ?? null)).toBe(PORTAL.saveAsCopyHint);
    expect(dialog.querySelector('form')?.getAttribute('method')).toBe('dialog');
  });

  it('[PROD-013] in Canvas: reset or «Avbryt» only, and the pointer to the portal is part of the description', () => {
    // Act
    const { dialog, buttons } = built(CANVAS, true);
    // Assert
    expect(buttons.map((b) => b.value)).toEqual(['reset', 'cancel']);
    expect(dialog.getAttribute('aria-describedby')).toBe('hvl-save-choice-text hvl-save-choice-note');
    expect(dialog.querySelector('#hvl-save-choice-note')?.textContent).toBe(CANVAS.canvasPointer);
    expect(dialog.textContent).not.toContain(PORTAL.saveAsCopy);
  });

  it('[UD-006] writes every text as text, never as markup', () => {
    const { dialog } = built({ ...PORTAL, title: '<img src=x onerror=alert(1)>' }, false);
    expect(dialog.querySelector('img')).toBeNull();
    expect(dialog.querySelector('h2')?.textContent).toBe('<img src=x onerror=alert(1)>');
  });

  it('[PROD-013] «Nullstill framgangen og lagre» says it runs, resends the refused content confirmed and reports the reset', async () => {
    // Act
    const { asked, requests, settled, saved, announced } = await answer('reset', false);
    // Assert
    expect(asked).toEqual([ID]);
    expect(announced).toEqual([
      ['', 0],
      ['held', 0],
      [PORTAL.resetting, 0],
    ]);
    expect(requests).toEqual([
      { content: CONTENT, answers: { basedOn: 'f1', confirmLearnerStateReset: true } },
    ]);
    expect(saved).toEqual([{ contentId: 'copy-1', stored: 'f9' }]);
    expect(settled).toEqual([[PORTAL.resetAndSaved]]);
  });

  it('[PROD-013] «Lagre som ny versjon» says it runs, saves a copy and asks the framing page to open its editor', async () => {
    const { requests, settled, posted, announced } = await answer('copy', false);
    expect(announced).toEqual([
      ['', 0],
      ['held', 0],
      [PORTAL.copying, 0],
    ]);
    expect(requests).toEqual(['copy']);
    expect(settled).toEqual([[PORTAL.savedAsCopy]]);
    expect(posted).toEqual([{ type: 'hvli:content-copied', contentId: 'copy-1' }]);
  });

  it('[PROD-013] «Avbryt» sends nothing, and Canvas never sends a copy request', async () => {
    // Arrange and act
    const cancelled = await answer('cancel', false);
    const canvasCopy = await answer('copy', true);
    // Assert
    expect([cancelled.requests, cancelled.settled]).toEqual([[], [[PORTAL.cancelled]]]);
    expect([canvasCopy.requests, canvasCopy.settled]).toEqual([[], [[CANVAS.cancelled]]]);
    expect([cancelled.announced, canvasCopy.announced]).toEqual([[['', 0]], [['', 0]]]);
  });

  it('[UD-013] a refused retry settles with the server’s reason and the errors to list', async () => {
    const refusal = { statusText: 'Aktiviteten er publisert.', openErrors: [{ message: 'x' }] };
    const { settled } = await answer('reset', false, [refusal]);
    expect(settled).toEqual([[refusal.statusText, refusal.openErrors]]);
  });
});
