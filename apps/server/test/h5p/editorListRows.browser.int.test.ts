/**
 * Browser test of the rows of a list in H5P's real editor (packages/hvl-h5p-theme/src/editorListRows.js): when the
 * author removes a row, the other rows stay on the page, and what the author does next reaches the item the row shows.
 * The clicks that lost an item without a message (remove a row, add one, remove the added one) lose none in the answers
 * of a «Fleirval» (multiple choice), alone and as a question of a «Spørsmålssett» (question set), in the pieces of a
 * «Kolonne» (column) and of a page of an «Interaktiv bok» (interactive book), and in the text blocks of «Fyll inn orda»
 * (fill in the blanks), whose rows are plain fields. A list inside a row of another list keeps its rows when a row of
 * the outer list goes, and the other way round, also after a row was dragged with the mouse. An author who removes rows
 * with the keyboard keeps the focus in the list. The page throws no error meanwhile.
 *
 * Spec: H5P-009, UD-006
 */
import type { Frame } from 'playwright-core';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { describeWithBrowser } from '../support/browser.js';
import { pressSave, SLOW } from '../support/columnForm.js';
import {
  addRow,
  confirmRemoval,
  dragAbove,
  listOf,
  nameIn,
  NAMES,
  namesOf,
  openChangedForm,
  pressRowButton,
  removeRow,
  rowOf,
  type ListBench,
} from '../support/editorLists.js';
import { openHttpTestbed } from '../support/httpTestbed.js';
import { closeLoopbackServers, listenOnLoopback } from '../support/loopbackServers.js';
import { describeWithRealPackages, REAL_PACKAGES_DIR } from '../support/realPackages.js';
import { describeWithServices } from '../support/services.js';
import { fourAnswers, KINDS, namesIn, type Params } from './support/editorListKinds.js';

/** What holds the focus in the form: a row's «remove» with the row's name, a list's add button with its text, or else. */
const focusedPlace = async (form: Frame): Promise<string> => {
  const [kind, text] = await form.evaluate(() => {
    const at = document.activeElement;
    if (at?.matches('li > .list-item-title-bar .remove'))
      return ['remove', at.closest('li')?.textContent ?? ''];
    if (at?.matches('ul.h5p-ul + [role="button"]')) return ['add', at.textContent ?? ''];
    return ['elsewhere', at?.tagName ?? 'nothing'];
  });
  return `${kind} ${kind === 'remove' ? nameIn(text!) : text}`;
};

describeWithServices('removing a row from a list', () => {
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
      it.each(KINDS)(
        '[H5P-009] a row added to and removed from $list again takes no other item with it',
        async ({ type, field, change, items }) => {
          // Arrange
          const { page, form, errors, stored } = await openChangedForm(bench, browser(), type, change);
          const list = listOf(form, field);
          const atStart = await namesOf(list);
          // Act
          await removeRow(form, list, 'Bravo');
          const afterRemoval = await namesOf(list);
          await addRow(page, list);
          await removeRow(form, list, 'ny');
          const atSave = await namesOf(list);
          await pressSave(page);
          // Assert: the stored items come first, because an item the author did not see is what was lost
          expect(atStart).toEqual(NAMES);
          expect(namesIn(items(await stored()))).toEqual(['Alfa', 'Charlie', 'Delta']);
          expect([afterRemoval, atSave]).toEqual([
            ['Alfa', 'Charlie', 'Delta'],
            ['Alfa', 'Charlie', 'Delta'],
          ]);
          expect(errors).toEqual([]);
          await page.close();
        },
        600_000,
      );

      it.each([KINDS[0]!, KINDS[2]!])(
        '[H5P-009][UD-006] a row of $list removed with the keyboard leaves the focus in the list',
        async ({ type, field, change }) => {
          // Arrange
          const { page, form, errors } = await openChangedForm(bench, browser(), type, change);
          const list = listOf(form, field);
          const removeByKeyboard = async (name: string) => {
            await rowOf(list, name).locator(':scope > .list-item-title-bar .remove').press('Enter');
            const confirm = form.locator('.h5p-confirmation-dialog-popup:visible');
            await confirm.getByRole('button', { name: 'Stadfest' }).press('Enter');
            await expect.poll(() => namesOf(list), { timeout: SLOW }).not.toContain(name);
            // WHY: a rich-text field takes the focus a moment after a click; the focus must stand when that has passed.
            await page.waitForTimeout(1_000);
            return focusedPlace(form);
          };
          // Act
          const places = [];
          for (const name of ['Bravo', 'Delta', 'Alfa', 'Charlie']) places.push(await removeByKeyboard(name));
          // Assert: the row that took the place, the row before the last, the next again, then the list's add button
          expect(places.slice(0, 3)).toEqual(['remove Charlie', 'remove Charlie', 'remove Charlie']);
          expect(places[3]).toMatch(/^add Legg til /);
          expect(errors).toEqual([]);
          await page.close();
        },
        600_000,
      );

      it('[H5P-009] keeps the rows of a list inside a row, and moves the row the author moves', async () => {
        // Arrange: a text, a picture and a multiple-choice question with four answers
        const { page, form, errors, stored } = await openChangedForm<Params>(
          bench,
          browser(),
          'Column',
          (params) => {
            const question = params.content!.find((piece) => piece.content.params.answers)!.content.params;
            question.answers = fourAnswers(question.answers!);
          },
        );
        const [pieces, answers] = [listOf(form, 'content'), listOf(form, 'answers')];
        const pieceCount = () => pieces.locator(':scope > li').count();
        const piecesAtStart = await pieceCount();
        // Act: remove Bravo, drag Delta to the top, move Charlie up; then remove the first piece, the text
        await removeRow(form, answers, 'Bravo');
        const piecesAfter = await pieceCount();
        // WHY: checked before the next row is used, so that a missing row shows as that and not as a wait that runs out
        expect(await namesOf(answers)).toEqual(['Alfa', 'Charlie', 'Delta']);
        await dragAbove(page, answers, 'Delta', 'Alfa');
        const dragged = await namesOf(answers);
        await pressRowButton(answers, 'Charlie', 'order-up');
        await pieces.locator(':scope > li > .list-item-title-bar .remove').first().click();
        await confirmRemoval(form);
        await expect.poll(pieceCount, { timeout: SLOW }).toBeLessThan(piecesAtStart);
        const left = [await pieceCount(), await namesOf(answers)];
        await pressSave(page);
        // Assert
        expect([piecesAtStart, piecesAfter]).toEqual([3, 3]);
        expect(dragged).toEqual(['Delta', 'Alfa', 'Charlie']);
        expect(left).toEqual([2, ['Delta', 'Charlie', 'Alfa']]);
        const { content } = await stored();
        expect(content).toHaveLength(2);
        expect(namesIn(content![1]!.content.params.answers)).toEqual(left[1]);
        expect(errors).toEqual([]);
        await page.close();
      }, 600_000);
    });
  });
});
