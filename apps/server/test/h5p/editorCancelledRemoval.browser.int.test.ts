/**
 * Browser test of a cancelled removal in a branching question («Forgreiningsspørsmål») of H5P's real editor
 * (packages/hvl-h5p-theme/src/editorBranchingChoices.js): the author starts to remove an alternative that alone leads
 * to a piece, answers «Avbryt» (cancel), gives the alternative another next step and confirms that the piece may go.
 * The piece goes, and the alternative stays with its new next step. Another piece stands behind the one that goes, so
 * H5P gives it a new number, and each alternative must still lead to its own. After the same «Avbryt», a removal the
 * author does confirm still removes its alternative, and only that one.
 *
 * Spec: H5P-009
 */
import { afterAll, beforeAll, expect, it } from 'vitest';
import {
  answerScenario,
  chooseEnd,
  chooseNextStep,
  closeQuestion,
  EXTRA,
  LAST,
  openScenario,
  shownNextSteps,
} from '../support/branchingForm.js';
import { describeWithBrowser } from '../support/browser.js';
import { pressSave, SLOW } from '../support/columnForm.js';
import { namesOf, pressRowButton, removeRow, type ListBench } from '../support/editorLists.js';
import { openHttpTestbed } from '../support/httpTestbed.js';
import { closeLoopbackServers, listenOnLoopback } from '../support/loopbackServers.js';
import { describeWithRealPackages, REAL_PACKAGES_DIR } from '../support/realPackages.js';
import { describeWithServices } from '../support/services.js';

const START = { Alfa: 0, Bravo: EXTRA.id, Charlie: LAST.id, Delta: -1 };
/** The number H5P gives `LAST` when `EXTRA` is deleted. */
const LAST_AFTER = EXTRA.id;

describeWithServices('a cancelled removal in a branching question', () => {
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
      it.each([
        { next: 'a piece that gets a new number', choice: LAST.id, bravo: LAST_AFTER, shownAs: LAST_AFTER },
        { next: 'an end', choice: -1, bravo: -1, shownAs: '-' },
      ])(
        '[H5P-009] is not carried out when the alternative gets $next as its next step',
        async ({ choice, bravo, shownAs }) => {
          // Arrange
          const { page, form, list, errors, stored } = await openScenario(bench, browser(), START, [
            EXTRA,
            LAST,
          ]);
          // Act
          await pressRowButton(list, 'Bravo', 'remove');
          await answerScenario(form, 'cancel');
          if (choice === -1) await chooseEnd(list, 'Bravo');
          else await chooseNextStep(list, 'Bravo', choice);
          const asked = await answerScenario(form, 'confirm');
          const shown = await shownNextSteps(list);
          await chooseNextStep(list, 'Delta', 2);
          await closeQuestion(form);
          await pressSave(page);
          // Assert
          const { alternatives, titles } = await stored();
          expect(asked).toContain(EXTRA.title);
          expect(shown).toEqual(['Alfa→0', `Bravo→${shownAs}`, `Charlie→${LAST_AFTER}`, 'Delta→-']);
          expect(alternatives).toEqual(['Alfa→0', `Bravo→${bravo}`, `Charlie→${LAST_AFTER}`, 'Delta→2']);
          expect(titles).toHaveLength(6);
          expect(titles[LAST_AFTER]).toBe(LAST.title);
          expect(titles).not.toContain(EXTRA.title);
          expect(errors).toEqual([]);
          await page.close();
        },
        600_000,
      );

      it('[H5P-009] leaves later removals as they are: each takes its own alternative away', async () => {
        // Arrange
        const { page, form, list, errors, stored } = await openScenario(bench, browser(), START, [
          EXTRA,
          LAST,
        ]);
        // Act
        await pressRowButton(list, 'Bravo', 'remove');
        await answerScenario(form, 'cancel');
        await removeRow(form, list, 'Delta');
        const kept = await shownNextSteps(list);
        await pressRowButton(list, 'Bravo', 'remove');
        await answerScenario(form, 'cancel');
        await pressRowButton(list, 'Bravo', 'remove');
        await answerScenario(form, 'confirm');
        await expect.poll(() => namesOf(list), { timeout: SLOW }).toEqual(['Alfa', 'Charlie']);
        await closeQuestion(form);
        await pressSave(page);
        // Assert
        const { alternatives, titles } = await stored();
        expect(kept).toEqual(['Alfa→0', `Bravo→${EXTRA.id}`, `Charlie→${LAST.id}`]);
        expect(alternatives).toEqual(['Alfa→0', `Charlie→${LAST_AFTER}`]);
        expect(titles).not.toContain(EXTRA.title);
        expect(errors).toEqual([]);
        await page.close();
      }, 600_000);
    });
  });
});
