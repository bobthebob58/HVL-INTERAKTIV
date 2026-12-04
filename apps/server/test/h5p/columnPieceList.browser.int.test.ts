/**
 * Browser test of the piece list of a new «Kolonne» in the real editor, in Nynorsk (D-204). The list offers
 * «Minnespel», which the «Kolonne» seed package now carries. It leaves out «Tidslinje», «Innbygging med iframe» and
 * «Finn klikkpunktet», although the test installs them from their pinned folders, as an administrator could from
 * H5P's hub; «Bilete-dra-og-slepp» (DragQuestion) stays out too. When the teacher picks «Minnespel», its sound
 * fields offer upload and web address only: the «record audio» tab H5P adds for them is gone.
 *
 * Spec: H5P-002
 */
import { join, resolve } from 'node:path';
import type { Frame, Page } from 'playwright-core';
import type { IContentMetadata } from '@lumieducation/h5p-server';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { asAccountUser } from '../../src/h5p/HvlH5pUser.js';
import { describeWithBrowser } from '../support/browser.js';
import { closeLoopbackServers, listenOnLoopback } from '../support/loopbackServers.js';
import { openHttpTestbed, type HttpTestbed, type TestActor } from '../support/httpTestbed.js';
import { describeWithRealPackages, REAL_PACKAGES_DIR } from '../support/realPackages.js';
import { describeWithServices } from '../support/services.js';

/** The library folders `npm run h5p:fetch-libraries` writes beside the packages. */
const LIBRARIES_DIR = resolve(REAL_PACKAGES_DIR, '..', 'libraries');
/** The folders of the refused pieces an administrator could install, in install order (Timeline needs TimelineJS). */
const REFUSED_FOLDERS = [
  'H5P.IFrameEmbed-1.0',
  'TimelineJS-1.1',
  'H5P.Timeline-1.1',
  'H5P.ImageHotspotQuestion-1.8',
];
const REFUSED = ['H5P.Timeline', 'H5P.IFrameEmbed', 'H5P.ImageHotspotQuestion', 'H5P.DragQuestion'];
const MEMORY_GAME = 'H5P.MemoryGame 1.3';
const PIECE_SELECT = '.field.library select';

/** The options of the first piece's type list, as `machine name and version=title`. */
const pieceOptions = (editor: Frame) =>
  editor
    .locator(PIECE_SELECT)
    .first()
    .evaluate((select) =>
      [...(select as HTMLSelectElement).options].map((o) => `${o.value}=${o.text.trim()}`),
    );

describeWithServices('the piece list of a «Kolonne» (D-204)', () => {
  describeWithRealPackages('[H5P-002] in the real editor', () => {
    let tb: HttpTestbed;
    let base: string;
    let author: TestActor;
    let id: string;
    beforeAll(async () => {
      tb = await openHttpTestbed([], { seedFrom: REAL_PACKAGES_DIR });
      author = await tb.actor('author', { locale: 'nn' });
      // WHY: a refused piece that is not installed is absent anyway; installed, its absence shows the refusal works.
      for (const folder of REFUSED_FOLDERS)
        await tb.runtime.editor.libraryManager.installFromDirectory(join(LIBRARIES_DIR, folder));
      const metadata = { title: 'Ny kolonne', license: 'U', defaultLanguage: 'nn' } as IContentMetadata;
      const user = asAccountUser(author.actor);
      id = await tb.runtime.editor.saveOrUpdateContent(
        undefined,
        { content: [] },
        metadata,
        'H5P.Column 1.22',
        user,
      );
      base = await listenOnLoopback(tb.app);
    }, 180_000);
    afterAll(async () => {
      await closeLoopbackServers();
      await tb?.close();
    });

    /** Opens the new «Kolonne» in the editor; returns H5P's frame once the first piece's type list is filled. */
    async function openEditor(page: Page): Promise<Frame> {
      await page.setViewportSize({ width: 1280, height: 900 });
      await page.setExtraHTTPHeaders({ [author.header[0]]: author.header[1] });
      await page.goto(`${base}/h5p/edit/${id}`);
      const editor = await (await page.waitForSelector('iframe.h5p-editor-iframe')).contentFrame();
      if (!editor) throw new Error('the editor iframe has no document');
      // WHY: H5P draws the list with one «Loading...» option and adds the pieces when its library list arrives.
      await editor.waitForFunction(
        (selector) => {
          const select = document.querySelector<HTMLSelectElement>(selector);
          return [...(select?.options ?? [])].some((option) => / \d+\.\d+$/.test(option.value));
        },
        PIECE_SELECT,
        { timeout: 45_000 },
      );
      return editor;
    }

    describeWithBrowser('[H5P-002] in Chromium', (browser) => {
      it('[H5P-002] offers «Minnespel» and none of the refused pieces, although three of them are installed', async () => {
        // Arrange
        const installed = await tb.runtime.editor.libraryManager.listInstalledLibraries();
        const page = await browser().newPage();
        // Act
        const options = await pieceOptions(await openEditor(page));
        // Assert
        expect(REFUSED.slice(0, 3).every((name) => (installed[name] ?? []).length > 0)).toBe(true);
        expect(options).toContain(`${MEMORY_GAME}=Minnespel`);
        expect(options.filter((option) => REFUSED.some((name) => option.startsWith(`${name} `)))).toEqual([]);
        await page.close();
      }, 120_000);

      it('[H5P-002] «Minnespel» picked: its sound fields offer upload and web address, with no «record audio» tab', async () => {
        // Arrange
        const page = await browser().newPage();
        const editor = await openEditor(page);
        // Act
        await editor.locator(PIECE_SELECT).first().selectOption(MEMORY_GAME);
        const sound = editor.locator('.field-name-audio .h5p-add-file');
        await sound.first().waitFor({ state: 'attached', timeout: 45_000 });
        // Assert: the card's two sound fields are drawn, without the tab list the recorder needs
        expect(await editor.locator('.field.audio .h5p-add-file').count()).toBeGreaterThanOrEqual(2);
        expect(await editor.locator('.av-tablist').count()).toBe(0);
        await page.close();
      }, 120_000);
    });
  });
});
