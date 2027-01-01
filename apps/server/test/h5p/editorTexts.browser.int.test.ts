/**
 * Browser test of HVL's texts for H5P's editor itself (D-166), in the real editor with a real Column activity
 * (D-078): an author whose interface is Nynorsk sees the editor's own words in Nynorsk where the editor's `nn.js`
 * leaves them English («Fald saman alt innhald», a paste button's «Lim inn og erstatt», the title's help text), a
 * Bokmål author sees the Bokmål text where `nb.js` is English, and an English author keeps the editor's English. On the
 * upload tab, the sentence below the button is HVL's in Nynorsk and Bokmål, and the button that closes a message is
 * called what the editor calls closing in all three languages (D-245).
 *
 * Spec: H5P-008
 */
import { join } from 'node:path';
import type { Frame, Page } from 'playwright-core';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { describeWithBrowser } from '../support/browser.js';
import { closeLoopbackServers, listenOnLoopback } from '../support/loopbackServers.js';
import { openHttpTestbed, type HttpTestbed, type TestActor } from '../support/httpTestbed.js';
import { describeWithRealPackages, REAL_PACKAGES_DIR } from '../support/realPackages.js';
import { describeWithServices } from '../support/services.js';

const PACKAGE = join(REAL_PACKAGES_DIR, 'H5P.Column.h5p');
const COLLAPSE = ':not(.offsite) > .h5p-editor-flex-wrapper > button.h5peditor-button-collapse > .label';
type Locale = 'nn' | 'nb' | 'en';

describeWithServices('HVL’s texts for H5P’s editor itself', () => {
  describeWithRealPackages('[H5P-008] in the real editor', () => {
    let tb: HttpTestbed;
    let base: string;
    const authors = {} as Record<Locale, { actor: TestActor; id: string }>;
    beforeAll(async () => {
      tb = await openHttpTestbed([], { seedFrom: REAL_PACKAGES_DIR });
      for (const locale of ['nn', 'nb', 'en'] as const) {
        const actor = await tb.actor('author', { locale });
        authors[locale] = { actor, id: await tb.importPackage(actor, PACKAGE) };
      }
      base = await listenOnLoopback(tb.app);
    }, 180_000);
    afterAll(async () => {
      await closeLoopbackServers();
      await tb?.close();
    });

    /** Opens the author's Column editor; returns H5P's frame once the list's collapse button is built. */
    async function openEditor(page: Page, locale: Locale): Promise<Frame> {
      const { actor, id } = authors[locale];
      await page.setExtraHTTPHeaders({ [actor.header[0]]: actor.header[1] });
      await page.goto(`${base}/h5p/edit/${id}`);
      const editor = await (await page.waitForSelector('iframe.h5p-editor-iframe')).contentFrame();
      if (!editor) throw new Error('the editor iframe has no document');
      await editor.locator(COLLAPSE).first().waitFor({ state: 'attached', timeout: 45_000 });
      return editor;
    }

    /** The editor's words this test reads: the collapse button, the paste buttons, the title's help text. */
    async function wordsOf(editor: Frame) {
      const text = async (selector: string) =>
        ((await editor.locator(selector).first().textContent()) ?? '').trim();
      const pastes = await editor.locator('button.h5peditor-paste-button').allTextContents();
      return {
        collapse: await text(COLLAPSE),
        paste: pastes.map((paste) => paste.trim()),
        titleHelp: await text('.field-name-extraTitle .h5peditor-field-description'),
      };
    }

    /** The upload tab of a new activity: its sentence, and the close button's name once a file is refused. */
    async function uploadTabOf(page: Page, locale: Locale) {
      const { actor } = authors[locale];
      await page.setExtraHTTPHeaders({ [actor.header[0]]: actor.header[1] });
      await page.goto(`${base}/h5p/new`);
      const editor = await (await page.waitForSelector('iframe.h5p-editor-iframe')).contentFrame();
      if (!editor) throw new Error('the editor iframe has no document');
      await editor.locator('a#h5p-hub-upload').click({ timeout: 45_000 });
      const sentence = await editor.locator('.h5p-hub-upload-instruction-description').textContent();
      const file = { name: 'notat.txt', mimeType: 'text/plain', buffer: Buffer.from('notat') };
      await editor.locator('.h5p-hub-upload-form input[type="file"]').setInputFiles(file);
      const close = editor.locator('.h5p-hub-upload-wrapper .h5p-hub-message-close');
      return { sentence, close: await close.getAttribute('aria-label') };
    }

    describeWithBrowser('[H5P-008] in Chromium', (browser) => {
      it.each([
        ['nn', /^På hjelpesida står det korleis du lastar ned ei slik fil/, 'Lukk'],
        ['nb', /^På hjelpesiden står det hvordan du laster ned en slik fil/, 'Lukk'],
        ['en', /^You may start with examples from H5P\.org/, 'Close'],
      ] as const)(
        '[H5P-008] the upload tab in %s has its sentence, and a message’s close button its name (D-245)',
        async (locale, sentence, close) => {
          // Arrange
          const page = await browser().newPage();
          // Act
          const tab = await uploadTabOf(page, locale);
          // Assert
          expect(tab.sentence).toMatch(sentence);
          expect(tab.close).toBe(close);
          await page.close();
        },
        120_000,
      );

      it.each([
        [
          'nn',
          {
            collapse: 'Fald saman alt innhald',
            paste: 'Lim inn og erstatt',
            titleHelp: 'Blir brukt til søk, rapportar og informasjon om opphavsrett',
          },
        ],
        ['nb', { collapse: 'Fold sammen alt innhold' }],
        [
          'en',
          {
            collapse: 'Collapse all content',
            paste: 'Paste & Replace',
            titleHelp: 'Used for searching, reports and copyright information',
          },
        ],
      ] as const)(
        '[H5P-008] an author in %s sees the editor’s own words in that language (D-166)',
        async (locale, expected) => {
          // Arrange
          const page = await browser().newPage();
          // Act
          const words = await wordsOf(await openEditor(page, locale));
          // Assert
          const { paste, ...rest } = expected as { paste?: string; collapse: string; titleHelp?: string };
          expect(words).toMatchObject(rest);
          if (paste) expect(words.paste).toContain(paste);
          await page.close();
        },
        120_000,
      );
    });
  });
});
