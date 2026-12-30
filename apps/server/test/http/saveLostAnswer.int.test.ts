/**
 * Integration tests of an editor save whose last write ends in an error, at the two ends of that write. When the
 * database has stored the write and only its answer to the commit is lost, the stored version names the files the save
 * copied, so they stay. When the look-up of the person's rights fails just before the write, the database was never asked
 * to store anything, so the copied files are taken away again.
 *
 * Spec: H5P-004, H5P-006
 */
import { ContentPermission } from '@lumieducation/h5p-server';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { openSaveFaultBench, type SaveFaultBench } from '../support/saveFaultBench.js';
import { describeWithServices } from '../support/services.js';
import { pictureAt, savedWithPicture, shownPictures } from '../support/shownPictures.js';
import { requestFor } from '../support/storageFaults.js';

describeWithServices('[H5P-006] a save whose last write ends in an error', () => {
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

  it('[H5P-006] keeps the copied picture when only the answer to the commit is lost, because the stored version names it', async () => {
    // Arrange: the database client ends the write's own transaction, and its answer is replaced by an error
    const { id, hashes } = await savedWithPicture(bench);
    const [next = ''] = await bench.upload(1);
    const { db } = bench.tb;
    const inTransaction = db.$transaction.bind(db) as (...args: unknown[]) => Promise<unknown>;
    let stored: unknown;
    vi.spyOn(db, '$transaction').mockImplementation((async (...args: unknown[]) => {
      const answer = await inTransaction(...args);
      const { params } = await db.h5PContent.findUniqueOrThrow({ where: { id } });
      if (!JSON.stringify(params).includes(next)) return answer;
      stored = params;
      throw Object.assign(new Error('the connection was dropped'), { code: 'P1017' });
    }) as never);
    // Act
    const failed = await bench.save(pictureAt(`${next}#tmp`, 'Ny?'), id);
    heal();
    const between = await shownPictures(bench, id);
    const again = await bench.save(pictureAt(`${next}#tmp`, 'Ny?'), id);
    // Assert
    expect([failed.status, again.status]).toEqual([500, 200]);
    expect(stored).toMatchObject({ question: 'Ny?', media: { path: next } });
    expect(between).toHaveLength(1);
    expect(between).not.toEqual(hashes);
    expect(await shownPictures(bench, id)).toEqual(between);
  });

  it('[H5P-006] changes nothing when the look-up of the person’s rights fails just before the write', async () => {
    // Arrange: the look-up fails the first time the save asks it after the upload is copied
    const { id } = await savedWithPicture(bench);
    const [next = ''] = await bench.upload(1);
    const before = await bench.everythingOf(id);
    const { permissionSystem } = bench.tb.runtime.editor['policy'];
    const ask = permissionSystem.checkForContent.bind(permissionSystem);
    let [copied, failures] = [false, 0];
    bench.faults.at(requestFor('PutObject', next), async (pass) => {
      const answer = await pass();
      copied = true;
      return answer;
    });
    vi.spyOn(permissionSystem, 'checkForContent').mockImplementation(async (user, permission, contentId) => {
      if (!copied || failures > 0 || permission !== ContentPermission.Edit)
        return ask(user, permission, contentId);
      failures += 1;
      throw new Error('no answer');
    });
    // Act
    const failed = await bench.save(pictureAt(`${next}#tmp`, 'Ny?'), id);
    heal();
    // Assert
    expect([failed.status, failures]).toEqual([500, 1]);
    expect(await bench.everythingOf(id)).toEqual(before);
    expect((await bench.save(pictureAt(`${next}#tmp`, 'Ny?'), id)).status).toBe(200);
  });
});
