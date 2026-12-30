/**
 * Browser test of the rows of a list in H5P's real editor (packages/hvl-h5p-theme/src/editorListRows.js): when the
 * author removes a row, the other rows stay on the page, and what the author does next reaches the item the row shows.
 * The clicks that lost an item without a message (remove a row, add one, remove the added one) lose none in the answers
 * of a «Fleirval» (multiple choice), alone and as a question of a «Spørsmålssett» (question set), in the pieces of a
 * «Kolonne» (column) and of a page of an «Interaktiv bok» (interactive book), and in the text blocks of «Fyll inn orda»
 * (fill in the blanks), whose rows are plain fields. A list inside a row of another list keeps its rows when a row of
 * the outer list goes, and the other way round, also after a row was dragged with the mouse. The page throws no error
 * meanwhile.
 *
 * Spec: H5P-009
 */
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
  type ListBench,
} from '../support/editorLists.js';
import { openHttpTestbed } from '../support/httpTestbed.js';
import { closeLoopbackServers, listenOnLoopback } from '../support/loopbackServers.js';
import { describeWithRealPackages, REAL_PACKAGES_DIR } from '../support/realPackages.js';
import { describeWithServices } from '../support/services.js';

interface Answer {
  text: string;
}
interface Piece {
  content: { params: { text?: string; answers?: Answer[] }; subContentId: string };
}
interface Params {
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

const fourAnswers = ([first]: Answer[]): Answer[] =>
  NAMES.map((name) => ({ ...first, text: `<div>${name}</div>` }));
const fourPieces = ([first]: Piece[]): Piece[] =>
  NAMES.map((name, i) => {
    const piece = structuredClone(first!);
    piece.content.params.text = `<p>${name}</p>`;
    piece.content.subContentId = `3f6a2c1e-8b4d-4e7f-9a1c-5d2e6f7a8c0${i}`;
    return piece;
  });
const namesIn = (items: unknown[] = []): string[] => items.map((item) => nameIn(JSON.stringify(item)));

/** A kind of list: the field that holds it, the activity's type, how to fill it, and its items in the parameters. */
interface Kind {
  list: string;
  type: string;
  field: 'answers' | 'content' | 'questions';
  change: (params: never) => void;
  items: (params: never) => unknown[] | undefined;
}
const KINDS: Kind[] = [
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
