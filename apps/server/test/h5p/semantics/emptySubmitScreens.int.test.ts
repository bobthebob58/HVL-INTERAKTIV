/**
 * Integration tests of the player page with the real content types (D-241): the page of a «Kolonne» (Column) carries its
 * video without the empty list of submit screens, the page of a book and of a presentation with it, and no stored row
 * is rewritten.
 *
 * Spec: LTI-012, H5P-004
 */
import { afterAll, beforeAll, expect, it } from 'vitest';
import { removeBuiltPackages } from '../../support/h5pPackageBuilder.js';
import { openHttpTestbed, type HttpTestbed, type TestActor } from '../../support/httpTestbed.js';
import { describeWithRealPackages, REAL_PACKAGES_DIR } from '../../support/realPackages.js';
import { requestAs } from '../../support/requestAs.js';
import { describeWithServices } from '../../support/services.js';
import { bookWithVideo, columnWithVideo, presentationWithVideo } from '../support/videoActivities.js';

describeWithServices('[LTI-012] the player page of an activity with a video without a submit screen', () => {
  describeWithRealPackages('[LTI-012] real content types', () => {
    let tb: HttpTestbed;
    let author: TestActor;
    let learner: TestActor;
    beforeAll(async () => {
      tb = await openHttpTestbed([], { seedFrom: REAL_PACKAGES_DIR });
      author = await tb.actor('author');
      learner = await tb.actor('learner');
    }, 240_000);
    afterAll(async () => {
      removeBuiltPackages();
      await tb?.close();
    });

    it.each([
      ['Kolonne', columnWithVideo, 0],
      ['Interaktiv bok', bookWithVideo, 1],
      ['Kurspresentasjon', presentationWithVideo, 1],
    ] as const)('[LTI-012] %s', async (_type, create, listsOnThePage) => {
      // Arrange
      const id = await create(tb, author);
      const stored = () => tb.db.h5PContent.findUniqueOrThrow({ where: { id } });
      const before = await stored();
      // Act
      const page = await requestAs(tb.app, learner, 'get', `/h5p/play/${id}`);
      // Assert: `jsonContent` is JSON text inside the page's JSON, so its quotes are escaped
      expect(page.status).toBe(200);
      expect(page.text).toContain('H5P.InteractiveVideo 1.28');
      expect(page.text.match(/\\"endscreens\\":\[\]/g) ?? []).toHaveLength(listsOnThePage);
      expect(await stored()).toEqual(before);
      expect(JSON.stringify(before.params)).toContain('"endscreens":[]');
    });
  });
});
