/**
 * Integration tests of a piece that is pasted from another activity, copied once more in the same open form and pasted
 * again. H5P puts one more activity in front of the path each time, `../<activity>/../<activity>/<file>`. The save
 * stores the file of the innermost activity and asks the right to copy of that one. «Lagre som ny versjon» (Save as a
 * new version): ../learningDesign/collaboration/copyOfPasteOfPaste.int.test.ts.
 *
 * Spec: PROD-007, H5P-006, SEC-008
 */
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { openSaveFaultBench, type SaveFaultBench } from '../support/saveFaultBench.js';
import { describeWithServices } from '../support/services.js';
import {
  pictureAt,
  savedWithPicture,
  shownPictures,
  WITHOUT_PICTURE,
  type PictureActivity,
} from '../support/shownPictures.js';

describeWithServices('[H5P-006] a pasted piece that is copied and pasted again', () => {
  let bench: SaveFaultBench;
  /** The activity the picture comes from, and two others the piece has been pasted in on its way. */
  let inner: PictureActivity;
  let outer: string;
  let middle: string;
  const empty = async (as = bench.owner): Promise<string> =>
    (await bench.save(WITHOUT_PICTURE, undefined, {}, as)).contentId ?? '';
  beforeAll(async () => {
    bench = await openSaveFaultBench();
    inner = await savedWithPicture(bench);
    [outer, middle] = [await empty(), await empty()];
  }, 60_000);
  afterAll(() => bench?.close());

  it.each([
    ['through one activity', () => `../${outer}/../${inner.id}/`],
    ['through two', () => `../${outer}/../${middle}/../${inner.id}/`],
    ['first in an activity that was not stored yet', () => `../${outer}/../content/${inner.id}/`],
    ['through an activity that is deleted by now', () => `../${randomUUID()}/../${inner.id}/`],
  ])('[H5P-006] is stored with its picture, in a new activity and at every save: %s', async (_way, from) => {
    // Arrange
    const form = pictureAt(`${from()}${inner.name}`);
    // Act
    const first = await bench.save(form);
    const { contentId: id = '' } = first;
    const shown = [await shownPictures(bench, id)];
    const again = await bench.save(form, id);
    shown.push(await shownPictures(bench, id));
    // Assert
    expect([first.status, again.status]).toEqual([201, 200]);
    expect(inner.hashes).toHaveLength(1);
    expect(shown).toEqual([inner.hashes, inner.hashes]);
  });

  it('[H5P-006] uses the file the activity has when the piece has come back to where it was copied', async () => {
    // Arrange
    const own = await savedWithPicture(bench);
    // Act
    const { status } = await bench.save(pictureAt(`../${outer}/../${own.id}/${own.name}`), own.id);
    // Assert
    expect(status).toBe(200);
    expect(await shownPictures(bench, own.id)).toEqual(own.hashes);
    expect(await bench.tb.db.h5PContentFile.count({ where: { contentId: own.id } })).toBe(1);
  });

  it('[SEC-008] is refused with 403 when the person may not copy the innermost activity, and nothing is stored', async () => {
    // Arrange: a colleague's own activity stands in front
    const colleague = await bench.tb.actor('author');
    const own = await empty(colleague);
    const before = await bench.everythingOf(own);
    const count = () => bench.tb.db.h5PContent.count({ where: { ownerUserId: colleague.actor.accountId } });
    const form = pictureAt(`../${own}/../${inner.id}/${inner.name}`);
    // Act
    const answers = [
      await bench.save(form, undefined, {}, colleague),
      await bench.save(form, own, {}, colleague),
    ];
    // Assert
    const refused = { status: 403, code: 'hvl:paste-source-not-allowed' };
    expect(answers).toMatchObject([refused, refused]);
    expect(await count()).toBe(1);
    expect(await bench.everythingOf(own)).toEqual(before);
  });

  it('[SEC-008] asks nothing of the activities in front, whose files are not read', async () => {
    // Arrange
    const colleague = await bench.tb.actor('author');
    const own = await empty(colleague);
    // Act
    const { status } = await bench.save(
      pictureAt(`../${inner.id}/../${own}/${inner.name}`),
      own,
      {},
      colleague,
    );
    // Assert: the colleague's activity has no such file, so the piece is stored without one
    expect(status).toBe(200);
    expect(await shownPictures(bench, own)).toEqual([]);
  });

  it.each([
    ['its inner part is no activity', () => `../${outer}/../no-activity/${inner.name}`],
    ['a part in the middle is no activity', () => `../${outer}/../no-activity/../${inner.id}/${inner.name}`],
    ['its first part is no activity', () => `../no-activity/../${inner.id}/${inner.name}`],
    ['it leads out of the innermost activity', () => `../${outer}/../${inner.id}/images/../../x.png`],
    ['it has one step too many', () => `../${outer}/../../${inner.id}/${inner.name}`],
    ['it names no file', () => `../${outer}/../${inner.id}`],
    ['its file has a name Lumi does not copy', () => `../${outer}/../${inner.id}/images/på øya.png`],
    ['it is written as an upload', () => `../${outer}/../${inner.id}/${inner.name}#tmp`],
  ])('[SEC-008] is refused with 400 when %s', async (_why, path) => {
    const before = await bench.ownIds();
    const { status, code } = await bench.save(pictureAt(path()));
    expect([status, code]).toEqual([400, 'hvl:unsafe-file-name']);
    expect(await bench.ownIds()).toEqual(before);
  });
});
