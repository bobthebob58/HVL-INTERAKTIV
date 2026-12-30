/**
 * Integration tests of who can still use a file that a save has removed, by naming it as a piece pasted from another
 * activity: whoever may copy that activity, for 24 hours, also a colleague who may not edit it; and nobody else.
 *
 * Spec: PROD-007, H5P-006, SEC-004
 */
import { afterAll, beforeAll, expect, it } from 'vitest';
import { fileRowsOf, HOUR, withRemovedPicture } from '../support/removedFiles.js';
import { openSaveFaultBench, type SaveFaultBench } from '../support/saveFaultBench.js';
import { describeWithServices } from '../support/services.js';
import { pictureAt, shownPictures, WITHOUT_PICTURE } from '../support/shownPictures.js';

describeWithServices('[PROD-007] a removed file in a piece pasted into another activity', () => {
  let bench: SaveFaultBench;
  beforeAll(async () => {
    bench = await openSaveFaultBench();
    // WHY: an activity can be copied from the content bank only while colleagues can find its owner.
    await bench.tb.db.user.update({
      where: { id: bench.owner.actor.accountId },
      data: { coAuthorSearchableAt: new Date() },
    });
  }, 60_000);
  afterAll(() => bench?.close());
  /** An activity whose picture was removed `ago`, and whether colleagues may copy it. */
  const removedFrom = async (ago: number, mayBeCopied: boolean) => {
    const activity = await withRemovedPicture(bench, ago);
    const data = {
      status: 'published',
      visibility: 'organisation',
      bankListedAt: mayBeCopied ? new Date() : null,
    } as const;
    await bench.tb.db.h5PContent.update({ where: { id: activity.id }, data });
    return activity;
  };

  it.each([
    ['is stored with the piece less than 24 hours after its removal', 23.5, true],
    ['is not found later, and the piece is stored without it', 24.5, false],
  ])(
    '[PROD-007] for a colleague who may copy the activity and not edit it %s',
    async (_what, hours, found) => {
      // Arrange
      const { id: source, name, hashes } = await removedFrom(hours * HOUR, true);
      const colleague = await bench.tb.actor('author');
      const edit = await bench.save(pictureAt(name), source, {}, colleague);
      // Act
      const { status, contentId = '' } = await bench.save(
        pictureAt(`../${source}/${name}`),
        undefined,
        {},
        colleague,
      );
      // Assert: the activity it was removed from stays without it
      expect([edit.status, status]).toEqual([403, 201]);
      expect(await shownPictures(bench, contentId)).toEqual(found ? hashes : []);
      expect(await fileRowsOf(bench, source)).toMatchObject([{ removedAt: expect.any(Date) }]);
    },
  );

  it('[PROD-007] is refused with 403 to one who may see the activity and not copy it, in a new activity and an old one', async () => {
    // Arrange
    const { id: source, name } = await removedFrom(HOUR, false);
    const colleague = await bench.tb.actor('author');
    const { contentId: own = '' } = await bench.save(WITHOUT_PICTURE, undefined, {}, colleague);
    const form = pictureAt(`../${source}/${name}`);
    // Act
    const answers = [
      await bench.save(form, undefined, {}, colleague),
      await bench.save(form, own, {}, colleague),
    ];
    // Assert
    const refused = { status: 403, code: 'hvl:paste-source-not-allowed' };
    expect(answers).toMatchObject([refused, refused]);
    expect(await fileRowsOf(bench, own)).toEqual([]);
  });
});
