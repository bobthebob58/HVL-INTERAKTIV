/**
 * Integration tests of the limit on the removed files one activity keeps, and of removed files that count again when a
 * save names them.
 *
 * Spec: H5P-006, SEC-005
 */
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { ACTIVITY_FILE_LIMITS } from '../../../src/h5p/activityFileBudget.js';
import {
  deletionOf,
  fileRowsOf,
  HOUR,
  objectKeysOf,
  runCleanUp,
  withRemovedPicture,
} from '../../support/removedFiles.js';
import { openSaveFaultBench, type SaveFaultBench } from '../../support/saveFaultBench.js';
import { describeWithServices } from '../../support/services.js';
import { pictureAt, savedWithPicture, shownPictures, WITHOUT_PICTURE } from '../../support/shownPictures.js';
import { refused } from '../../support/storageFaults.js';

const { bytes: ALL } = ACTIVITY_FILE_LIMITS;
const confirmed = () => Promise.resolve();

const lost = () => Promise.reject(new Error('the activity is held by another save'));

describeWithServices('[SEC-005] the removed files one activity keeps', () => {
  let bench: SaveFaultBench;
  beforeAll(async () => {
    bench = await openSaveFaultBench();
  }, 60_000);
  afterEach(() => bench.faults.heal());
  afterAll(() => bench?.close());

  const sizeAll = (id: string, size: number) =>
    bench.tb.db.h5PContentFile.updateMany({ where: { contentId: id }, data: { size } });
  /** Shows a new picture in the activity and removes it; `size` is the size its row gives. */
  const removeAnother = async (id: string, size: number) => {
    const [name = ''] = await bench.upload(1);
    await bench.save(pictureAt(`${name}#tmp`), id);
    await sizeAll(id, size);
    return { name, answer: await bench.save(WITHOUT_PICTURE, id) };
  };

  it('[SEC-005] are at most as large as the files it may have in use; a save deletes the oldest at once', async () => {
    // Arrange: a removed file of 90 MB, and one more
    const { id } = await withRemovedPicture(bench, 3 * HOUR);
    const second = await removeAnother(id, 0.45 * ALL);
    const [between] = [await fileRowsOf(bench, id)];
    // Act: the third is one too many
    const third = await removeAnother(id, 0.45 * ALL);
    // Assert
    expect([second.answer.status, between.length, third.answer.status]).toEqual([200, 2, 200]);
    const kept = [second.name, third.name].sort();
    expect((await fileRowsOf(bench, id)).map(({ filename }) => filename)).toEqual(kept);
    expect(await objectKeysOf(bench, id)).toEqual(kept.map((name) => `content/${id}/${name}`));
  });

  it('[SEC-005] are at most as many as the files it may have in use, and the newest of them', async () => {
    // Arrange
    const { id } = await withRemovedPicture(bench, 3 * HOUR);
    const { name: newer } = await removeAnother(id, 10);
    // Act
    const counts = await deletionOf(bench, { files: 1, bytes: ALL })(id, new Date(), confirmed);
    // Assert
    expect(counts).toEqual({ deleted: 1, kept: 0 });
    expect((await fileRowsOf(bench, id)).map(({ filename }) => filename)).toEqual([newer]);
  });

  it('[H5P-006] stay as they are when the deletion no longer holds the activity', async () => {
    // Arrange
    const { id } = await withRemovedPicture(bench, 26 * HOUR);
    const before = await bench.everythingOf(id);
    // Act
    const deletion = deletionOf(bench)(id, new Date(), lost);
    // Assert
    await expect(deletion).rejects.toThrow('held by another save');
    expect(await bench.everythingOf(id)).toEqual(before);
  });

  it('[SEC-005] never include a file the stored version names, however old its mark and however many there are', async () => {
    // Arrange: a server that does not know the marks has stored a version that names the file, and left the mark
    const { id, name, hashes } = await savedWithPicture(bench);
    await bench.tb.db.h5PContentFile.updateMany({
      where: { contentId: id },
      data: { removedAt: new Date(Date.now() - 26 * HOUR) },
    });
    // Act
    const counts = await deletionOf(bench, { files: 0, bytes: 0 })(id, new Date(), confirmed);
    // Assert
    expect(counts).toEqual({ deleted: 0, kept: 1 });
    expect(await fileRowsOf(bench, id)).toMatchObject([{ filename: name, removedAt: null }]);
    expect(await shownPictures(bench, id)).toEqual(hashes);
  });

  it('[H5P-006] a save stays stored when the oldest cannot be deleted, and the clean-up deletes them later', async () => {
    // Arrange
    const { id, name } = await withRemovedPicture(bench, 3 * HOUR);
    bench.faults.at(({ name: request }) => request === 'DeleteObjects', refused);
    // Act
    const { name: newer, answer } = await removeAnother(id, 0.9 * ALL);
    const left = (await fileRowsOf(bench, id)).map(({ filename }) => filename);
    bench.faults.heal();
    const counts = await runCleanUp(bench);
    // Assert
    expect(answer).toMatchObject({ status: 200, errors: [] });
    expect(left).toEqual([name, newer].sort());
    expect(counts).toMatchObject({ failed: 0 });
    expect((await fileRowsOf(bench, id)).map(({ filename }) => filename)).toEqual([newer]);
  });

  it('[SEC-005] count again before the save copies a file', async () => {
    // Arrange: the removed picture fills the activity; the upload has room without it
    const { id, name } = await withRemovedPicture(bench, HOUR);
    await sizeAll(id, ALL);
    const [upload = ''] = await bench.upload(1);
    const copies = bench.faults.at(
      ({ name: request }) => request === 'PutObject',
      (pass) => pass(),
    );
    // Act
    const attachment = { path: `${upload}#tmp`, mime: 'image/png' };
    const { status } = await bench.save({ ...pictureAt(name), attachment }, id);
    // Assert
    expect([status, copies()]).toEqual([413, 0]);
  });

  it.each([1, 24.5])(
    '[SEC-005] count again: a save that would pass the limit with one removed %s hours ago is refused and changes nothing',
    async (hours) => {
      // Arrange: a film fills the activity
      const { id, name } = await withRemovedPicture(bench, hours * HOUR);
      const film = { contentId: id, filename: 'full.mp4', s3Key: `full/${id}`, sha256: '', size: ALL };
      await bench.tb.db.h5PContentFile.create({ data: film });
      const attachment = { path: film.filename, mime: 'video/mp4' };
      expect((await bench.save({ ...WITHOUT_PICTURE, attachment }, id)).status).toBe(200);
      const before = await bench.everythingOf(id);
      // Act
      const answer = await bench.save({ ...pictureAt(name, 'Ny?'), attachment }, id);
      // Assert
      expect(answer).toMatchObject({ status: 413, code: 'hvl:activity-files-over-limit', errors: [] });
      expect(await bench.everythingOf(id)).toEqual(before);
    },
  );
});
