/**
 * Integration tests of copies of a «Kolonne» whose picture a save has removed: «Lagre som ny versjon» (Save as a new
 * version) from a form that still names the picture has it, and «Lag ein kopi» (Make a copy) of the stored activity
 * does not. Lumi copies the files whose names it knows how to read; the service itself copies one with a space or æøå.
 *
 * Spec: PROD-007, H5P-006
 */
import { randomBytes } from 'node:crypto';
import request from 'supertest';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { putActivityFile } from '../../support/largeStoredFiles.js';
import { describeWithRealPackages } from '../../support/realPackages.js';
import { describeWithServices } from '../../support/services.js';
import { edited, type ColumnParams } from '../safeEditing/learnerStateAfterEditEdits.js';
import { openSafeEditingBench, type SafeEditingBench } from '../safeEditing/safeEditingBench.js';

describeWithServices('[PROD-007] a copy of an activity that has removed a file', () => {
  describeWithRealPackages('[PROD-007] on a real activity', () => {
    let bench: SafeEditingBench;
    beforeAll(async () => {
      bench = await openSafeEditingBench();
    }, 240_000);
    afterAll(() => bench?.close());

    /** The example, whose picture has the given name as an imported package can give it, or its own. */
    const columnWithPicture = async (name?: string) => {
      const column = await bench.importExample('H5P.Column');
      if (name === undefined) return column;
      const { db, runtime } = bench.tb;
      const where = { contentId: column.id, filename: { startsWith: 'images/' } };
      const { id, filename } = await db.h5PContentFile.findFirstOrThrow({ where });
      await db.h5PContentFile.delete({ where: { id } });
      await putActivityFile({ editor: runtime.editor, db }, column.id, name, randomBytes(2000));
      const params = JSON.parse(JSON.stringify(column.params).replaceAll(filename, name)) as ColumnParams;
      expect((await bench.save(column, params)).status).toBe(200);
      return { ...column, params: params as unknown as typeof column.params };
    };

    it.each([
      ['its own name', undefined],
      ['a name with a space and æøå', 'images/kart på øya.png'],
    ])(
      '[PROD-007] has the file when the open form still names it, and not otherwise: %s',
      async (_how, name) => {
        // Arrange: the second piece of the example is its picture
        const column = await columnWithPicture(name);
        const pictures = async (id: string) =>
          (
            await bench.tb.db.h5PContentFile.findMany({
              where: { contentId: id, filename: { startsWith: 'images/' } },
            })
          ).map(({ sha256, filename }) => ({ sha256, filename }));
        const [picture] = await pictures(column.id);
        const without = edited<ColumnParams>(column.params, (p) => void p.content.splice(1, 1));
        expect((await bench.save(column, without)).status).toBe(200);
        if (name) expect(picture?.filename).toBe(name);
        // Act
        const asNewVersion = await bench.copy(column, column.params);
        const asStored = await request(bench.tb.app)
          .post(`/api/content/${column.id}/duplicate`)
          .set('Cookie', bench.author.cookie)
          .set('X-CSRF-Token', bench.author.csrf);
        // Assert
        expect([asNewVersion.status, asStored.status]).toEqual([201, 201]);
        const [copied, ...more] = await pictures((asNewVersion.body as { contentId: string }).contentId);
        expect([copied?.sha256, more]).toEqual([picture?.sha256, []]);
        const { params } = await bench.stored((asNewVersion.body as { contentId: string }).contentId);
        expect(JSON.stringify(params)).toContain(JSON.stringify(copied?.filename));
        expect(await pictures((asStored.body as { contentId: string }).contentId)).toEqual([]);
      },
    );
  });
});
