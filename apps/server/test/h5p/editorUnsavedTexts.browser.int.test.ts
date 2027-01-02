/**
 * Browser test of the question about unsaved work after a click in a field for formatted text (D-248), in H5P's real
 * editor: CKEditor writes the stored HTML its own way when it opens the field, as it does for older and imported
 * activities, and that alone is no change. A change made with the toolbar's buttons alone is one, in the same texts.
 *
 * Spec: UD-006, H5P-006
 */
import { join } from 'node:path';
import type { Frame } from 'playwright-core';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { builtEditor } from '../learningDesign/patterns/skeletonCreationSettling.js';
import { describeWithBrowser } from '../support/browser.js';
import { SLOW } from '../support/columnForm.js';
import { openHttpTestbed, type HttpTestbed, type TestActor } from '../support/httpTestbed.js';
import { leave, reload } from '../support/leavingPage.js';
import { closeLoopbackServers, listenOnLoopback } from '../support/loopbackServers.js';
import { describeWithRealPackages, REAL_PACKAGES_DIR } from '../support/realPackages.js';
import { describeWithServices } from '../support/services.js';

/** How a text may be stored that CKEditor did not write. */
const STORED: readonly string[] = [
  '<p>Kva er det?</p>\n',
  '<p>Kva er det?</p>\n\n<p>Forklar.</p>\n',
  'Kva er det?',
  '<div>Kva er det?</div>',
  '<p><b>Kva</b> er <i>det</i>?</p>',
  '<h2>Kva?</h2>\n<ul>\n<li>Ein</li>\n<li>To</li>\n</ul>\n',
  '<p>Sjå <a target="_blank" href="https://www.hvl.no">hvl.no</a>.</p>\n<hr />\n<p>&nbsp;</p>\n',
];
type Params = { question: string; answers: { text: string }[] };
type Column = { content: { content: { library: string; params: { text: string } } }[] };

describeWithServices('[UD-006] formatted texts in the editor', () => {
  describeWithRealPackages('[UD-006] of a Multiple Choice and a Column', () => {
    let tb: HttpTestbed;
    let author: TestActor;
    let base: string;
    beforeAll(async () => {
      tb = await openHttpTestbed([], { seedFrom: REAL_PACKAGES_DIR });
      author = await tb.actor('author', { locale: 'nn' });
      base = await listenOnLoopback(tb.app);
    }, 180_000);
    afterAll(async () => {
      await closeLoopbackServers();
      await tb?.close();
    }, 120_000);

    describeWithBrowser('[UD-006] in Chromium', (browser) => {
      /** The editor of a new copy of the type's example, with what `change` has made of its stored values. */
      const opened = async <T>(type: string, change: (params: T) => T) => {
        const id = await tb.importPackage(author, join(REAL_PACKAGES_DIR, `${type}.h5p`));
        const { params } = await tb.db.h5PContent.findUniqueOrThrow({ where: { id } });
        const data = { params: change(params as T) as object };
        await tb.db.h5PContent.update({ where: { id }, data });
        const [name, value] = author.header;
        const context = await browser().newContext({ extraHTTPHeaders: { [name]: value } });
        context.setDefaultTimeout(SLOW);
        const page = await context.newPage();
        await page.goto(`${base}/h5p/edit/${id}`);
        return { page, form: await builtEditor(page) };
      };
      /** A Column with one piece of text for each of the stored ways. */
      const openedColumn = () =>
        opened<Column>('H5P.Column', ({ content, ...rest }) => {
          const [first] = content;
          if (!first) throw new Error('the example has no piece');
          const piece = (text: string) => ({ ...first, content: { ...first.content, params: { text } } });
          return { ...rest, content: STORED.map(piece) };
        });
      const texts = (form: Frame) => form.locator('.field-name-question, .field-name-text');
      /** Clicks in the text at `at` and waits until CKEditor has it. */
      const clickText = async (form: Frame, at: number) => {
        const field = texts(form).nth(at);
        await field.locator('.ckeditor').first().click();
        await field.locator('.ck-editor__editable.ck-focused').waitFor();
        return field;
      };

      it('[UD-006] no question after a click in each text of a Column, stored in seven ways', async () => {
        // Arrange
        const { page, form } = await openedColumn();
        // Act
        for (let at = 0; at < STORED.length; at++) await clickText(form, at);
        // Assert
        expect(await texts(form).count()).toBe(STORED.length);
        expect(await leave(page, reload(page))).toBe('left');
        await page.context().close();
      }, 400_000);

      it('[UD-006] no question where a question and its answers write the same text in different ways', async () => {
        // Arrange
        const { page, form } = await opened<Params>('H5P.MultiChoice', (params) => ({
          ...params,
          question: 'Kva er det?',
          answers: params.answers.map((answer) => ({ ...answer, text: 'Kva er det?' })),
        }));
        const count = await texts(form).count();
        // Act
        for (let at = 0; at < count; at++) await clickText(form, at);
        // Assert
        expect(count).toBeGreaterThan(2);
        expect(await leave(page, reload(page))).toBe('left');
        await page.context().close();
      }, 400_000);

      it.each([
        ['a bold word', 'Bold', 'strong'],
        ['a list', 'Bulleted List', 'li'],
      ])(
        '[UD-006] asks after %s made with the toolbar alone',
        async (_what, button, made) => {
          // Arrange
          const { page, form } = await openedColumn();
          const field = await clickText(form, 0);
          // Act
          // WHY: the word stands at the left of a paragraph that is as wide as the field.
          const word = { position: { x: 12, y: 10 } };
          await field.locator('.ck-editor__editable p').first().dblclick(word);
          await field.getByRole('button', { name: button }).first().click();
          await field.locator(`.ck-editor__editable ${made}`).first().waitFor();
          // Assert
          expect(await leave(page, reload(page))).toBe('asked');
          await page.context().close();
        },
        400_000,
      );
    });
  });
});
