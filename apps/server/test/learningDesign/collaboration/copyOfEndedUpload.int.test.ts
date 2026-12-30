/**
 * Integration tests of «Lagre som ny versjon» (Save as a new version) from a form of a «Kolonne» that names its picture
 * as an upload whose lifetime is over. The activity the form was opened from has the picture under the same name, in
 * use or removed a moment ago, so the new version has it too, and the original is as it was.
 *
 * Spec: PROD-007, PROD-013, H5P-004, H5P-006
 */
import { afterAll, beforeAll, expect, it } from 'vitest';
import { describeWithRealPackages } from '../../support/realPackages.js';
import { describeWithServices } from '../../support/services.js';
import { edited, type ColumnParams } from '../safeEditing/learnerStateAfterEditEdits.js';
import { openSafeEditingBench, type SafeEditingBench } from '../safeEditing/safeEditingBench.js';

describeWithServices('[PROD-007] a new version from a form whose upload is over', () => {
  describeWithRealPackages('[PROD-007] on a real activity', () => {
    let bench: SafeEditingBench;
    beforeAll(async () => {
      bench = await openSafeEditingBench();
    }, 240_000);
    afterAll(() => bench?.close());
    const picturesOf = async (contentId: string) =>
      bench.tb.db.h5PContentFile.findMany({
        where: { contentId, filename: { startsWith: 'images/' } },
        select: { filename: true, sha256: true, removedAt: true },
      });

    it.each([
      ['in use', false],
      ['removed and still kept', true],
    ])('[PROD-007] has the picture the original has: %s', async (_state, removed) => {
      // Arrange: nobody has an upload of this name; an import stores the file in the activity alone
      const column = await bench.importExample('H5P.Column');
      const [own] = await picturesOf(column.id);
      const asUpload = JSON.stringify(column.params).replace(`"${own?.filename}"`, `"${own?.filename}#tmp"`);
      const without = edited<ColumnParams>(column.params, (p) => void p.content.splice(1, 1));
      if (removed) expect((await bench.save(column, without)).status).toBe(200);
      const before = [await bench.stored(column.id), await picturesOf(column.id)];
      // Act
      const { status, body } = await bench.copy(column, JSON.parse(asUpload) as object);
      // Assert
      expect([status, Object.keys(body as object)]).toEqual([201, ['contentId']]);
      const { contentId } = body as { contentId: string };
      const [copied, ...more] = await picturesOf(contentId);
      expect([copied?.sha256, copied?.removedAt, more]).toEqual([own?.sha256, null, []]);
      const stored = JSON.stringify((await bench.stored(contentId)).params);
      expect(stored).toContain(`"${copied?.filename}"`);
      expect(stored).not.toContain('#tmp');
      expect([await bench.stored(column.id), await picturesOf(column.id)]).toEqual(before);
    });
  });
});
