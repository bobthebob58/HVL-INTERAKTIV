/**
 * Integration tests of «Lagre som ny versjon» (Save as a new version) from a form of a «Kolonne» whose picture was
 * pasted from another activity, copied in the open form and pasted again, so that its path goes through both
 * activities. The new version has the picture of the innermost activity, and the right to copy is asked of that one.
 *
 * Spec: PROD-007, H5P-006, SEC-008
 */
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { describeWithRealPackages } from '../../support/realPackages.js';
import { describeWithServices } from '../../support/services.js';
import {
  openSafeEditingBench,
  type BenchActivity,
  type SafeEditingBench,
} from '../safeEditing/safeEditingBench.js';

describeWithServices('[PROD-007] a new version from a form with a paste of a paste', () => {
  describeWithRealPackages('[PROD-007] on a real activity', () => {
    let bench: SafeEditingBench;
    let column: BenchActivity;
    let other: BenchActivity;
    beforeAll(async () => {
      bench = await openSafeEditingBench();
      column = await bench.importExample('H5P.Column');
      other = await bench.importExample('H5P.Column');
    }, 240_000);
    afterAll(() => bench?.close());

    /** The column's form, whose picture has another path. */
    const formWith = (path: string) =>
      JSON.parse(JSON.stringify(column.params).replace(/"images\/[^"]+"/, JSON.stringify(path))) as object;
    const pictureOf = (params: unknown) => /images\/[^"]+/.exec(JSON.stringify(params))?.[0] ?? '';
    const hashOf = async (contentId: string, filename: string) =>
      (await bench.tb.db.h5PContentFile.findFirst({ where: { contentId, filename } }))?.sha256;
    const activities = async () => {
      const { h5PContent } = bench.tb.db;
      const { ownerUserId } = await h5PContent.findUniqueOrThrow({ where: { id: column.id } });
      return h5PContent.count({ where: { ownerUserId } });
    };

    it.each([
      ['another activity', () => ({ from: other, path: `../${column.id}/../${other.id}/` })],
      [
        'another activity, through two',
        () => ({ from: other, path: `../${column.id}/../${randomUUID()}/../${other.id}/` }),
      ],
      ['the activity itself', () => ({ from: column, path: `../${other.id}/../${column.id}/` })],
    ])('[PROD-007] has the picture, when it comes from %s', async (_which, how) => {
      // Arrange
      const { from, path } = how();
      const name = pictureOf(from.params);
      // Act
      const { status, body } = await bench.copy(column, formWith(`${path}${name}`));
      // Assert
      expect([status, Object.keys(body as object)]).toEqual([201, ['contentId']]);
      const { contentId } = body as { contentId: string };
      const copied = pictureOf((await bench.stored(contentId)).params);
      expect(await hashOf(contentId, copied)).toBe(await hashOf(from.id, name));
      expect(await hashOf(contentId, copied)).toEqual(expect.any(String));
    });

    it.each([
      [
        'the picture is gone',
        () => `../${column.id}/../${other.id}/images/borte.png`,
        409,
        'hvl:copy-files-gone',
      ],
      [
        'the person may not copy the innermost activity',
        () => `../${column.id}/../${randomUUID()}/images/a.png`,
        403,
        'hvl:paste-source-not-allowed',
      ],
      [
        'the innermost part is no activity',
        () => `../${column.id}/../no-activity/images/a.png`,
        400,
        'hvl:unsafe-file-name',
      ],
      [
        'a part in front is no activity',
        () => `../no-activity/../${other.id}/${pictureOf(other.params)}`,
        400,
        'hvl:unsafe-file-name',
      ],
    ])('[PROD-007] is refused and nothing is stored when %s', async (_why, pathOf, status, code) => {
      // Arrange
      const before = await activities();
      // Act
      const answer = await bench.copy(column, formWith(pathOf()));
      // Assert
      expect([answer.status, (answer.body as { errorCode: string }).errorCode]).toEqual([status, code]);
      expect(await activities()).toBe(before);
    });
  });
});
