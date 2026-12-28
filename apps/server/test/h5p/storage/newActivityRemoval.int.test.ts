/**
 * Integration tests of the removal of a new activity whose save failed, on the real database and file storage: whole when
 * the file storage answers, the row alone when it does not, and never a row that a file belongs to.
 *
 * Spec: H5P-006
 */
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { newActivityRemoval } from '../../../src/h5p/storage/newActivityRemoval.js';
import { openSaveFaultBench, type SaveFaultBench } from '../../support/saveFaultBench.js';
import { describeWithServices } from '../../support/services.js';
import { refused } from '../../support/storageFaults.js';

describeWithServices('[H5P-006] the removal of a new activity', () => {
  let bench: SaveFaultBench;
  beforeAll(async () => {
    bench = await openSaveFaultBench();
  }, 60_000);
  afterEach(() => {
    bench.faults.heal();
    vi.restoreAllMocks();
  });
  afterAll(() => bench?.close());

  const remove = (id: string) => newActivityRemoval(bench.tb.runtime.editor.contentStorage, bench.tb.db)(id);
  const isLeft = async (id: string) => (await bench.ownIds()).includes(id);
  const withoutFiles = async () => (await bench.save({ question: 'Kva?', answers: ['Ja'] })).contentId!;

  it('[H5P-006] takes the row and the files', async () => {
    // Arrange
    const id = await bench.activityWithPicture();
    // Act
    await remove(id);
    // Assert
    expect(await bench.everythingOf(id)).toMatchObject({
      activity: null,
      files: [],
      objects: { whole: [], unfinished: [] },
    });
  });

  it('[H5P-006] takes the row alone when the file storage does not answer and no file belongs to it', async () => {
    const id = await withoutFiles();
    bench.faults.at(() => true, refused);
    await remove(id);
    expect(await isLeft(id)).toBe(false);
  });

  it('[H5P-006] leaves an activity that a file belongs to, and passes on what the file storage answered', async () => {
    const id = await bench.activityWithPicture();
    bench.faults.at(() => true, refused);
    await expect(remove(id)).rejects.toMatchObject({ name: 'InternalError' });
    expect(await isLeft(id)).toBe(true);
  });

  it('[H5P-006] passes on what the file storage answered when the database does not answer either', async () => {
    // Arrange
    const id = await withoutFiles();
    bench.faults.at(() => true, refused);
    const lost = Object.assign(new Error('no answer'), { code: 'P1001' });
    vi.spyOn(bench.tb.db.h5PContent, 'deleteMany').mockRejectedValueOnce(lost);
    // Act
    const removal = remove(id);
    // Assert
    await expect(removal).rejects.toMatchObject({ name: 'InternalError' });
    expect(await isLeft(id)).toBe(true);
  });
});
