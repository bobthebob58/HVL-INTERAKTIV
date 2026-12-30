/**
 * Browser test of the choice of next step in a branching question («Forgreiningsspørsmål») of H5P's real editor
 * (packages/hvl-h5p-theme/src/editorBranchingChoices.js): after the author removed an alternative, or moved one with
 * its arrow or with the mouse, a choice is shown and stored on the alternative it was made for, and a choice made
 * before is still there. H5P's own question before it removes an alternative that leads to a piece names that piece,
 * and «Avbryt» (cancel) keeps the alternative. A question that lost all its alternatives takes new ones with choices.
 *
 * Spec: H5P-009
 */
import { afterAll, beforeAll, expect, it } from 'vitest';
import {
  chooseNextStep,
  closeQuestion,
  EXTRA,
  openLastQuestion,
  openScenario,
  shownNextSteps,
} from '../support/branchingForm.js';
import { describeWithBrowser } from '../support/browser.js';
import { pressSave, SLOW } from '../support/columnForm.js';
import {
  addRow,
  dragAbove,
  namesOf,
  pressRowButton,
  removeRow,
  rowOf,
  type ListBench,
} from '../support/editorLists.js';
import { openHttpTestbed } from '../support/httpTestbed.js';
import { closeLoopbackServers, listenOnLoopback } from '../support/loopbackServers.js';
import { describeWithRealPackages, REAL_PACKAGES_DIR } from '../support/realPackages.js';
import { describeWithServices } from '../support/services.js';

describeWithServices('the choice of next step in a branching question', () => {
  describeWithRealPackages('[H5P-009] in the real editor', () => {
    let bench: ListBench;
    beforeAll(async () => {
      const tb = await openHttpTestbed([], { seedFrom: REAL_PACKAGES_DIR });
      const author = await tb.actor('author', { locale: 'nn' });
      bench = { tb, author, base: await listenOnLoopback(tb.app) };
    }, 180_000);
    afterAll(async () => {
      await closeLoopbackServers();
      await bench?.tb.close();
    });

    describeWithBrowser('[H5P-009] in Chromium', (browser) => {
      it('[H5P-009] stays with its alternative after another one is removed', async () => {
        // Arrange
        const start = { Alfa: 0, Bravo: -1, Charlie: -1, Delta: -1 };
        const { page, form, list, errors, stored } = await openScenario(bench, browser(), start);
        // Act
        await removeRow(form, list, 'Bravo');
        const afterRemoval = await shownNextSteps(list);
        await chooseNextStep(list, 'Delta', 3);
        await chooseNextStep(list, 'Charlie', 2);
        const shown = await shownNextSteps(list);
        await closeQuestion(form);
        await pressSave(page);
        // Assert
        expect(afterRemoval).toEqual(['Alfa→0', 'Charlie→-', 'Delta→-']);
        expect(shown).toEqual(['Alfa→0', 'Charlie→2', 'Delta→3']);
        expect((await stored()).alternatives).toEqual(shown);
        expect(errors).toEqual([]);
        await page.close();
      }, 600_000);

      it('[H5P-009] stays with its alternative after one is moved, with the arrow or with the mouse', async () => {
        // Arrange
        const start = { Alfa: 0, Bravo: -1, Charlie: -1, Delta: -1 };
        const { page, form, list, errors, stored } = await openScenario(bench, browser(), start);
        // Act
        await pressRowButton(list, 'Bravo', 'order-down');
        await chooseNextStep(list, 'Bravo', 2);
        await dragAbove(page, list, 'Delta', 'Bravo');
        await chooseNextStep(list, 'Delta', 3);
        const shown = await shownNextSteps(list);
        await closeQuestion(form);
        await pressSave(page);
        // Assert
        expect((await stored()).alternatives).toEqual(['Alfa→0', 'Charlie→-1', 'Delta→3', 'Bravo→2']);
        expect(shown).toEqual(['Alfa→0', 'Charlie→-', 'Delta→3', 'Bravo→2']);
        expect(errors).toEqual([]);
        await page.close();
      }, 600_000);

      it('[H5P-009] H5P asks about the right piece when a moved alternative that leads to it is removed', async () => {
        // Arrange
        const start = { Alfa: 0, Bravo: EXTRA.id, Charlie: -1, Delta: -1 };
        const { page, form, list, errors, stored } = await openScenario(bench, browser(), start);
        await pressRowButton(list, 'Bravo', 'order-down');
        const question = form.locator('.confirmation-details');
        const dialog = form.locator('.confirmation-dialog').filter({ has: question });
        // Act: cancel the first time, confirm the second
        await pressRowButton(list, 'Bravo', 'remove');
        const asked = await question.textContent();
        await dialog.locator('.dialog-cancel').click();
        const kept = await shownNextSteps(list);
        await pressRowButton(list, 'Bravo', 'remove');
        await dialog.locator('[class^="dialog-confirm"]').click();
        await expect.poll(() => namesOf(list), { timeout: SLOW }).not.toContain('Bravo');
        await chooseNextStep(list, 'Delta', 3);
        await closeQuestion(form);
        await pressSave(page);
        // Assert
        const { alternatives, titles } = await stored();
        expect(asked).toContain(EXTRA.title);
        expect(kept).toEqual(['Alfa→0', 'Charlie→-', `Bravo→${EXTRA.id}`, 'Delta→-']);
        expect(alternatives).toEqual(['Alfa→0', 'Charlie→-1', 'Delta→3']);
        expect(titles).toHaveLength(5);
        expect(titles).not.toContain(EXTRA.title);
        expect(errors).toEqual([]);
        await page.close();
      }, 600_000);

      it('[H5P-009] is stored for alternatives added after all were removed, and kept when it is opened again', async () => {
        // Arrange
        const start = { Alfa: 0, Bravo: -1 };
        const { page, form, list, errors, stored } = await openScenario(bench, browser(), start);
        const addNamed = async (name: string) => {
          await addRow(page, list);
          const field = rowOf(list, 'ny').locator('.field-name-text input');
          await field.fill(name);
          // WHY: H5P stores a field, and gives its row the name, when the field is left.
          await field.press('Tab');
        };
        await removeRow(form, list, 'Bravo');
        await removeRow(form, list, 'Alfa');
        // Act
        await addNamed('Charlie');
        await addNamed('Delta');
        await chooseNextStep(list, 'Delta', 3);
        await closeQuestion(form);
        await openLastQuestion(page, form);
        await addNamed('Bravo');
        await chooseNextStep(list, 'Bravo', 2);
        const shown = await shownNextSteps(list);
        await closeQuestion(form);
        await pressSave(page);
        // Assert
        expect((await stored()).alternatives).toEqual(['Charlie→-1', 'Delta→3', 'Bravo→2']);
        expect(shown).toEqual(['Charlie→-', 'Delta→3', 'Bravo→2']);
        expect(errors).toEqual([]);
        await page.close();
      }, 600_000);
    });
  });
});
