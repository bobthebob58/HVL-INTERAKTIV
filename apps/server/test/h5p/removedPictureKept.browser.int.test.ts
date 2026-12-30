/**
 * Browser test of a stored picture that one save removes and an open form still has, in H5P's real editor. An author
 * copies the picture of a «Kolonne», removes it, saves, pastes it and saves. Two authors have one activity open: one
 * removes the picture and saves, and then the other saves. An author pastes a picture from one activity into another,
 * saves, removes the picture where it came from, and saves the other form again. The player shows the picture after each.
 *
 * Spec: H5P-006, PROD-007
 */
import { join } from 'node:path';
import type { Frame, Page } from 'playwright-core';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { builtEditor } from '../learningDesign/patterns/skeletonCreationSettling.js';
import { describeWithBrowser } from '../support/browser.js';
import {
  copyPicture,
  pastePictureInNewRow,
  pictureWidthInPlayer,
  pressSave,
  removeFirstPicture,
  SLOW,
} from '../support/columnForm.js';
import { openHttpTestbed, type HttpTestbed, type TestActor } from '../support/httpTestbed.js';
import { closeLoopbackServers, listenOnLoopback } from '../support/loopbackServers.js';
import { describeWithRealPackages, REAL_PACKAGES_DIR } from '../support/realPackages.js';
import { describeWithServices } from '../support/services.js';

/** The width of the picture in the example package, in pixels. */
const WIDTH = 960;

describeWithServices('a picture that a save has removed', () => {
  describeWithRealPackages('[H5P-006] in the real editor', () => {
    let tb: HttpTestbed;
    let author: TestActor;
    let coAuthor: TestActor;
    let base: string;
    beforeAll(async () => {
      tb = await openHttpTestbed([], { seedFrom: REAL_PACKAGES_DIR });
      author = await tb.actor('author', { locale: 'nn' });
      coAuthor = await tb.actor('author', { locale: 'nn' });
      base = await listenOnLoopback(tb.app);
    }, 180_000);
    afterAll(async () => {
      await closeLoopbackServers();
      await tb?.close();
    });
    const newColumn = () => tb.importPackage(author, join(REAL_PACKAGES_DIR, 'H5P.Column.h5p'));
    /** Whether the activity has its picture in use. */
    const pictureInUse = async (contentId: string): Promise<boolean> =>
      (await tb.db.h5PContentFile.count({
        where: { contentId, filename: { startsWith: 'images/' }, removedAt: null },
      })) === 1;

    describeWithBrowser('[H5P-006] in Chromium', (browser) => {
      /** Opens the activity's form in a browser of the person's own. */
      const formOf = async (person: TestActor, id: string): Promise<{ page: Page; form: Frame }> => {
        const [name, value] = person.header;
        const context = await browser().newContext({ extraHTTPHeaders: { [name]: value } });
        context.setDefaultTimeout(SLOW);
        const page = await context.newPage();
        await page.goto(`${base}/h5p/edit/${id}`);
        return { page, form: await builtEditor(page) };
      };

      it('[H5P-006] is shown again when the author pastes it back after the save', async () => {
        // Arrange
        const id = await newColumn();
        const { page, form } = await formOf(author, id);
        await copyPicture(form);
        await removeFirstPicture(form);
        await pressSave(page);
        const afterRemoval = await pictureInUse(id);
        // Act
        await pastePictureInNewRow(page, form);
        await pressSave(page);
        // Assert
        expect([afterRemoval, await pictureInUse(id)]).toEqual([false, true]);
        expect(await pictureWidthInPlayer(page, `${base}/h5p/play/${id}`)).toBe(WIDTH);
        await page.context().close();
      }, 400_000);

      it('[H5P-006] is shown when a co-author whose form still has it saves after the removal', async () => {
        // Arrange: both have the activity open
        const id = await newColumn();
        await tb.db.contentCollaborator.create({ data: { contentId: id, userId: coAuthor.actor.accountId } });
        const [one, other] = [await formOf(author, id), await formOf(coAuthor, id)];
        // Act
        await removeFirstPicture(one.form);
        await pressSave(one.page);
        const afterRemoval = await pictureInUse(id);
        await pressSave(other.page);
        // Assert
        expect([afterRemoval, await pictureInUse(id)]).toEqual([false, true]);
        expect(await pictureWidthInPlayer(one.page, `${base}/h5p/play/${id}`)).toBe(WIDTH);
        for (const { page } of [one, other]) await page.context().close();
      }, 600_000);

      it('[PROD-007] is shown in the activity it was pasted into, when its own activity has removed it', async () => {
        // Arrange: both forms are open in two tabs of one browser, and the picture is pasted from the first into the other
        const [from, into] = [await newColumn(), await newColumn()];
        const { page: one, form } = await formOf(author, from);
        const other = await one.context().newPage();
        await other.goto(`${base}/h5p/edit/${into}`);
        const otherForm = await builtEditor(other);
        await one.bringToFront();
        await copyPicture(form);
        await other.bringToFront();
        await pastePictureInNewRow(other, otherForm);
        await removeFirstPicture(otherForm);
        await pressSave(other);
        // Act
        await one.bringToFront();
        await removeFirstPicture(form);
        await pressSave(one);
        await other.bringToFront();
        await pressSave(other);
        // Assert
        expect([await pictureInUse(from), await pictureInUse(into)]).toEqual([false, true]);
        expect(await pictureWidthInPlayer(other, `${base}/h5p/play/${into}`)).toBe(WIDTH);
        await one.context().close();
      }, 600_000);
    });
  });
});
