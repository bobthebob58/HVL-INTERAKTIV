/**
 * Browser test of HVL's Nynorsk for the content types' fields and the H5P server library's texts (D-168), in the real
 * editor with a real MultiChoice activity (D-078): a Nynorsk author sees the field names, the group names, the
 * licence and metadata form and the content-type list in Nynorsk where H5P leaves them English or Bokmål, and a
 * Bokmål or English author sees what H5P gives them.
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

const PACKAGE = join(REAL_PACKAGES_DIR, 'H5P.MultiChoice.h5p');
const TYPES = '.h5p-hub-content-type-list li[role="button"] .h5p-hub-media-heading';
type Locale = 'nn' | 'nb' | 'en';

/** What each author sees: the answers' field name, a group name, a metadata field and a type's name. */
const EXPECTED: Record<Locale, readonly string[]> = {
  nn: ['Svaralternativ', 'Innstillingar for åtferd', 'Namnet til forfattaren', 'Fleirval'],
  nb: ['Tilgjengelige valg', 'Behavioural settings', 'Forfatterens navn', 'Multiple Choice'],
  en: ['Available options', 'Behavioural settings', 'Author’s name', 'Multiple Choice'],
};

describeWithServices('HVL’s Nynorsk for the content types’ fields and the H5P server library', () => {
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

    /** Opens `path` as the author; returns H5P's frame once `ready` is in it. */
    async function openAs(page: Page, locale: Locale, path: string, ready: string): Promise<Frame> {
      const { actor } = authors[locale];
      await page.setExtraHTTPHeaders({ [actor.header[0]]: actor.header[1] });
      await page.goto(`${base}${path}`);
      const editor = await (await page.waitForSelector('iframe.h5p-editor-iframe')).contentFrame();
      if (!editor) throw new Error('the editor iframe has no document');
      await editor.locator(ready).first().waitFor({ state: 'attached', timeout: 45_000 });
      return editor;
    }

    describeWithBrowser('[H5P-008] in Chromium', (browser) => {
      it.each(['nn', 'nb', 'en'] as const)(
        '[H5P-008] an author in %s sees the fields, the metadata form and the type list in that language (D-168)',
        async (locale) => {
          // Arrange
          const page = await browser().newPage();
          const [answers, group, author, type] = EXPECTED[locale];
          // Act
          const editor = await openAs(
            page,
            locale,
            `/h5p/edit/${authors[locale].id}`,
            '.field-name-question',
          );
          // WHY: H5P builds the licence and metadata form when its button is first pressed.
          await editor.locator('.h5p-metadata-button-wrapper').first().click();
          await editor
            .locator('.h5p-metadata-wrapper')
            .first()
            .waitFor({ state: 'attached', timeout: 45_000 });
          const form = (await editor.locator('body').textContent()) ?? '';
          const list = await openAs(page, locale, '/h5p/new', TYPES);
          const types = (await list.locator(TYPES).allTextContents()).map((title) => title.trim());
          // Assert
          expect(form).toContain(answers);
          expect(form).toContain(group);
          expect(form.replaceAll("'", '’')).toContain(author);
          expect(types).toContain(type);
          await page.close();
        },
        120_000,
      );
    });
  });
});
