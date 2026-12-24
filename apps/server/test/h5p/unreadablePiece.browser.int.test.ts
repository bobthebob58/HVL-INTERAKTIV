/**
 * Browser test of a piece of sub-content that names no content type but holds content (D-223), in H5P's real editor
 * and players and on the real content types. The rows are written straight to the database, since a save empties
 * such a piece. A chapter without a name in an «Interaktiv bok» shows nothing of its content in the editor's form,
 * and the author saves the book, whose chapter is then an empty «Kolonne» in the same place; played, the book
 * starts and shows its named pages. A «Kolonne» shows the pieces around one without a name. A «Spørsmålssett»
 * whose first entry has no name is answered to its result page. No page raises a script error.
 *
 * Spec: SEC-008, H5P-002
 */
import { afterAll, beforeAll, expect, it } from 'vitest';
import {
  builtEditor,
  LATE_ERROR_WINDOW_MS,
  settled,
} from '../learningDesign/patterns/skeletonCreationSettling.js';
import { describeWithFullChromium } from '../support/fullChromium.js';
import { describeWithRealPackages } from '../support/realPackages.js';
import { openRealTypesServer, type RealTypesServer } from '../support/realTypesPlayer.js';
import { describeWithServices } from '../support/services.js';
import {
  formContents,
  HIDDEN_TEXT,
  hiddenBookPage,
  hiddenTextParams,
  namelessPiece,
  storedParams,
  storeWithList,
} from './support/unreadablePieceActivities.js';
import { openXapiPlay } from './support/xapiCapture.js';
import { CHECK, rootSent, subSent } from './support/xapiLearnerQuestions.js';

/** The most one test takes; the page and statement waits inside it end before. */
const PAGE_MS = 180_000;
const SAVED = 'Lagra.';
/** The headings of the example book's two pages. */
const PAGES = ['Undervegsvurdering gjennom heile samlinga', 'Universell utforming av læringsressursar'];

type Piece = Record<string, unknown>;
/** The example's two pages, whatever an earlier test left in the row, with the hidden page between them. */
const withHiddenPage = (pages: Piece[]): Piece[] =>
  pages
    .filter((page) => PAGES.some((heading) => JSON.stringify(page).includes(heading)))
    .toSpliced(1, 0, hiddenBookPage());
const isMultiChoice = (piece: Piece) => String(piece.library).startsWith('H5P.MultiChoice ');

describeWithServices('[SEC-008] a piece without a content type in H5P’s own pages (D-223)', () => {
  describeWithRealPackages('[SEC-008] on the real content types', () => {
    let server: RealTypesServer;
    beforeAll(async () => {
      server = await openRealTypesServer();
    }, 240_000);
    afterAll(() => server?.close());

    describeWithFullChromium('[SEC-008] in full Chromium', (browser) => {
      it(
        '[SEC-008] an «Interaktiv bok» with a chapter without a name opens without its text, and the author saves it',
        async () => {
          // Arrange: between the example's two pages, a page with content and no `library` key
          const id = await storeWithList(server, 'H5P.InteractiveBook', 'chapters', withHiddenPage);
          // WHY: a learner's saved progress, which the test that plays the book can leave, would make this save ask.
          await server.tb.db.h5PUserData.deleteMany({ where: { contentId: id } });
          const page = await browser().newPage();
          try {
            page.setDefaultTimeout(60_000);
            const errors: string[] = [];
            page.on('pageerror', (error) => errors.push(error.message));
            await page.setExtraHTTPHeaders({ [server.author.header[0]]: server.author.header[1] });
            // Act
            await page.goto(`${server.base}/h5p/edit/${id}`);
            const form = await formContents(await builtEditor(page));
            const answer = page.waitForResponse(
              (r) => r.request().method() === 'PUT' && r.url().endsWith(id),
            );
            await page.click('#hvl-editor-save');
            expect((await answer).status(), 'the answer to the save').toBe(200);
            await page.getByText(SAVED, { exact: true }).waitFor();
            // WHY: only time can show that no script error follows the save; the constant says why one second.
            await page.waitForTimeout(LATE_ERROR_WINDOW_MS);
            // Assert: the form shows both named pages and nothing of the third (a failure does not print the form)
            expect(PAGES.filter((heading) => !form.includes(heading))).toEqual([]);
            expect(form.includes(HIDDEN_TEXT), 'the hidden text is in the form').toBe(false);
            expect(errors).toEqual([]);
            // Assert: H5P's editor names the emptied page itself and adds the one empty row a new page has
            const chapters = (await storedParams(server, id)).chapters as Piece[];
            expect(chapters).toHaveLength(3);
            expect(chapters[1]).toMatchObject({ library: expect.stringMatching(/^H5P\.Column /) as string });
            expect(chapters[1]?.params).toEqual({ content: [{ useSeparator: 'auto' }] });
            expect(JSON.stringify(chapters)).not.toContain(HIDDEN_TEXT);
            expect(JSON.stringify([chapters[0]])).toContain(PAGES[0]);
            expect(JSON.stringify([chapters[2]])).toContain(PAGES[1]);
          } finally {
            await page.close();
          }
        },
        PAGE_MS,
      );

      it(
        '[SEC-008] an «Interaktiv bok» with a chapter without a name starts, and its named pages follow each other',
        async () => {
          // Arrange: the same row; H5P's book stops with a script error on such a chapter as it is stored
          const id = await storeWithList(server, 'H5P.InteractiveBook', 'chapters', withHiddenPage);
          const p = await openXapiPlay(browser(), server, id);
          try {
            const f = p.frame();
            const shows = (heading: string) => f.getByText(heading).first().waitFor({ state: 'visible' });
            // Act: from the cover to the first page, then on to the next
            await f.getByRole('button', { name: 'Les' }).click();
            await shows(PAGES[0]!);
            await f.waitForFunction(() => !document.querySelector('.h5p-interactive-book-animate'));
            await f.getByRole('button', { name: 'Neste' }).filter({ visible: true }).first().click();
            // Assert: the next page is the example's second, and nothing of the page between is in the document
            await shows(PAGES[1]!);
            expect((await f.content()).includes(HIDDEN_TEXT), 'the hidden text is on the page').toBe(false);
            await p.quiet();
            expect(p.errors).toEqual([]);
          } finally {
            await p.close();
          }
        },
        PAGE_MS,
      );

      it(
        '[H5P-002] a «Kolonne» plays the pieces around one without a name, whose content is not on the page',
        async () => {
          // Arrange: after the example's text, a row whose piece has content and no `library` key
          const hidden = { content: namelessPiece(hiddenTextParams()), useSeparator: 'auto' };
          const id = await storeWithList(server, 'H5P.Column', 'content', (rows) =>
            rows.toSpliced(1, 0, hidden),
          );
          const p = await openXapiPlay(browser(), server, id);
          try {
            // Act
            const pieces = p.frame().locator('.h5p-column-content');
            const shown = await settled(() => pieces.allInnerTexts(), 'the «Kolonne»');
            // Assert: the text, the picture and the task of the example, in order
            expect(shown).toHaveLength(3);
            expect(shown[0]).toContain('Tre fasar i samlingsbasert undervisning');
            // WHY: the picture is fetched after the page; the wait fails the test if it never shows.
            await pieces.nth(1).locator('img').waitFor({ state: 'visible' });
            expect(shown[2]).toContain('Kvifor er det lurt å leggje førebuinga');
            // Assert: the document with the parameters H5P was given holds nothing of the piece without a name
            expect((await p.frame().content()).includes(HIDDEN_TEXT), 'the hidden text is on the page').toBe(
              false,
            );
            await p.quiet();
            expect(p.errors).toEqual([]);
          } finally {
            await p.close();
          }
        },
        PAGE_MS,
      );

      it(
        '[H5P-002] a «Spørsmålssett» whose first entry has no name is answered to its result page',
        async () => {
          // Arrange: an entry with parameters, a title and no `library` key, then the example's two MultiChoice
          const id = await storeWithList(server, 'H5P.QuestionSet', 'questions', (questions) => [
            namelessPiece({ question: `<p>${HIDDEN_TEXT}</p>` }),
            ...questions.filter(isMultiChoice),
          ]);
          const p = await openXapiPlay(browser(), server, id);
          try {
            const f = p.frame();
            const question = f.locator('.question-container:visible');
            // Act
            await f.getByRole('button', { name: 'Start' }).click();
            for (const n of [1, 2]) {
              p.step(`question ${n}`);
              await question.locator('.h5p-answer').first().click();
              await question.locator(CHECK).first().click();
              await p.until(`question ${n} answered`, subSent('answered'));
              // WHY: H5P.QuestionSet 1.21 js/questionset.js, `moveQuestion` and `_updateButtons`: the set ends
              // after the last question it started, but «Avslutt» waits for the last entry; so «Neste» ends this one.
              await f.locator('.h5p-theme-next:visible').click();
            }
            await p.until('the set completed', rootSent(p, 'completed'));
            await p.quiet();
            // Assert: the errors first, since one of them is what would keep the result page away
            expect(p.errors).toEqual([]);
            const result = f.locator('.questionset-results');
            await result.waitFor({ state: 'visible' });
            expect((await result.innerText()).replace(/\s+/g, ' ')).toContain('2 av 3 poeng');
            expect((await f.content()).includes(HIDDEN_TEXT), 'the hidden text is on the page').toBe(false);
          } finally {
            await p.close();
          }
        },
        PAGE_MS,
      );
    });
  });
});
