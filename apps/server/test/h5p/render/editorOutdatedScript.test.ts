/**
 * Unit tests for the question to an author whose form is older than the stored activity
 * (src/h5p/render/client/editorOutdated.js, in the dialog of editorDialog.js) in a simulated document: what the dialog
 * holds in the portal and in Canvas (D-248, D-098). What the choices do: ./editorSaveAnswersScript.test.ts.
 *
 * Spec: PROD-013, UD-006
 */
import { describe, expect, it } from 'vitest';
import { saveOutdatedMessages } from '../../../src/learningDesign/safeEditing/saveOutdatedMessages.js';
import { loadQuestions } from './saveQuestions.js';

const PORTAL = saveOutdatedMessages('nn', false);
const CANVAS = saveOutdatedMessages('nn', true);
const built = (texts: object, inCanvas: boolean) => {
  const { run } = loadQuestions();
  return run.hvliBuildDialog(run.hvliOutdatedView(texts, inCanvas));
};

describe('[PROD-013] the dialog about a newer stored version', () => {
  it('[PROD-013] in the portal: the choice that keeps both comes first, and «Avbryt» is last and has focus first', () => {
    // Act
    const { dialog, buttons } = built(PORTAL, false);
    // Assert
    const text = (id: string | null | undefined) => dialog.querySelector(`#${id ?? ''}`)?.textContent;
    expect(text(dialog.getAttribute('aria-labelledby'))).toBe(PORTAL.title);
    expect(text(dialog.getAttribute('aria-describedby'))).toBe(PORTAL.body);
    expect(buttons.map((b) => [b.id, b.textContent])).toEqual([
      ['hvl-save-outdated-copy', PORTAL.saveAsCopy],
      ['hvl-save-outdated-anyway', PORTAL.saveAnyway],
      ['hvl-save-outdated-cancel', PORTAL.cancel],
    ]);
    expect(buttons.map((b) => b.hasAttribute('autofocus'))).toEqual([false, false, true]);
    expect(
      buttons.map((b) =>
        b.hasAttribute('aria-describedby') ? text(b.getAttribute('aria-describedby')) : undefined,
      ),
    ).toEqual([PORTAL.saveAsCopyHint, undefined, undefined]);
  });

  it('[PROD-013] in Canvas: no new version, and how to see the stored one is part of the description', () => {
    // Act
    const { dialog, buttons } = built(CANVAS, true);
    // Assert
    const described = (dialog.getAttribute('aria-describedby') ?? '').split(' ');
    expect(buttons.map((b) => b.value)).toEqual(['anyway', 'cancel']);
    expect(described.map((id) => dialog.querySelector(`#${id}`)?.textContent)).toEqual([
      CANVAS.body,
      CANVAS.canvasPointer,
    ]);
    expect(dialog.textContent).not.toContain(PORTAL.saveAsCopy);
  });
});
