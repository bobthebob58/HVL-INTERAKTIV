/**
 * Integration tests of failed saves of an activity that has removed a file: no mark, no row and no bytes change, also
 * when the save had stored the removed file's upload again, and a write whose answer was lost has changed all or nothing.
 *
 * Spec: H5P-004, H5P-006, SEC-005
 */
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { ACTIVITY_FILE_LIMITS } from '../../src/h5p/activityFileBudget.js';
import { fileRowsOf, withRemovedPicture } from '../support/removedFiles.js';
import { openSaveFaultBench, type SaveFaultBench } from '../support/saveFaultBench.js';
import { describeWithServices } from '../support/services.js';
import { pictureAt, shownPictures } from '../support/shownPictures.js';
import { refused, requestFor } from '../support/storageFaults.js';

describeWithServices('[H5P-006] a failed save of an activity that has removed a file', () => {
  let bench: SaveFaultBench;
  beforeAll(async () => {
    bench = await openSaveFaultBench();
  }, 60_000);
  const heal = (): void => {
    bench.faults.heal();
    vi.restoreAllMocks();
  };
  afterEach(heal);
  afterAll(() => bench?.close());

  /** An activity that shows one picture and has removed another. */
  const withTwo = async () => {
    const { id, name: removed, hashes } = await withRemovedPicture(bench);
    const [shown = '', next = ''] = await bench.upload(2);
    await bench.save(pictureAt(`${shown}#tmp`), id);
    return { id, removed, hashes, shown, next };
  };

  it('[H5P-006] changes nothing when a file cannot be copied, although it had stored the removed one again', async () => {
    // Arrange: the picture's upload is stored first, under its earlier name; the attachment cannot be read
    const { id, removed, hashes, next } = await withTwo();
    const before = await bench.everythingOf(id);
    let storedAgain = 0;
    bench.faults.at((asked) => {
      if (requestFor('PutObject', removed)(asked)) storedAgain += 1;
      return requestFor('GetObject', next)(asked);
    }, refused);
    // Act
    const attachment = { path: `${next}#tmp`, mime: 'image/png' };
    const failed = await bench.save({ ...pictureAt(`${removed}#tmp`, 'Ny?'), attachment }, id);
    heal();
    // Assert
    expect([failed.status, storedAgain]).toEqual([500, 1]);
    expect(await bench.everythingOf(id)).toEqual(before);
    expect((await bench.save(pictureAt(removed), id)).status).toBe(200);
    expect(await shownPictures(bench, id)).toEqual(hashes);
  });

  it('[SEC-005] changes nothing when the removed file is stored again and the activity has no room for all of it', async () => {
    // Arrange: a film leaves room for the upload to begin, and not for its 2000 bytes
    const { id, name } = await withRemovedPicture(bench);
    const film = { contentId: id, filename: 'full.mp4', s3Key: `full/${id}`, sha256: '' };
    await bench.tb.db.h5PContentFile.create({ data: { ...film, size: ACTIVITY_FILE_LIMITS.bytes - 1000 } });
    const before = await bench.everythingOf(id);
    // Act
    const { status } = await bench.save(pictureAt(`${name}#tmp`), id);
    // Assert
    expect(status).toBe(413);
    expect(await bench.everythingOf(id)).toEqual(before);
  });

  it('[H5P-006] whose last write stops halfway changes nothing', async () => {
    // Arrange: the database takes the new parameters, and stops when the files are marked
    const { id, removed } = await withTwo();
    const before = await bench.everythingOf(id);
    const { db } = bench.tb;
    const inTransaction = db.$transaction.bind(db) as (work: (tx: object) => unknown) => unknown;
    let markings = 0;
    vi.spyOn(db, '$transaction').mockImplementation(((work: unknown) =>
      typeof work !== 'function'
        ? (inTransaction as (steps: unknown) => unknown)(work)
        : inTransaction((tx) => {
            const files = (tx as typeof db).h5PContentFile;
            const updateMany = async (): Promise<never> => {
              markings += 1;
              throw new Error('stopped');
            };
            const stopping = { findMany: files.findMany.bind(files), updateMany };
            return (work as (on: object) => unknown)({
              h5PContent: (tx as typeof db).h5PContent,
              h5PContentFile: stopping,
            });
          })) as never);
    // Act
    const failed = await bench.save(pictureAt(removed, 'Ny?'), id);
    heal();
    // Assert
    expect([failed.status, markings]).toEqual([500, 1]);
    expect(await bench.everythingOf(id)).toEqual(before);
  });

  it('[H5P-006] whose last write was stored although its answer was lost has changed the marks with the parameters', async () => {
    // Arrange
    const { id, removed, hashes, shown } = await withTwo();
    const { contentStorage } = bench.tb.runtime.editor;
    const write = contentStorage.addContent.bind(contentStorage);
    vi.spyOn(contentStorage, 'addContent').mockImplementationOnce(async (...args) => {
      await write(...args);
      throw Object.assign(new Error('the connection was dropped'), { code: 'P1017' });
    });
    const marks = async () =>
      (await fileRowsOf(bench, id)).map(({ filename, removedAt }) => [filename, removedAt !== null]);
    // Act
    const failed = await bench.save(pictureAt(removed), id);
    // Assert
    expect([failed.status, await shownPictures(bench, id)]).toEqual([500, hashes]);
    expect(Object.fromEntries(await marks())).toEqual({ [removed]: false, [shown]: true });
  });
});
