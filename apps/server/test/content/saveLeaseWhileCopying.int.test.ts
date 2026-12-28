/**
 * Integration tests of a save whose write lease goes to another holder while its files are copied (D-179, D-230), with
 * the real Redis lock: the save is 409 `hvl:content-changed` and changes nothing, and it leaves the files it copied,
 * because the other holder may be a second save of the same form, whose stored version names them.
 *
 * Spec: PROD-003, H5P-006
 */
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { writeLockKey } from '../../src/content/ContentWriteLock.js';
import { openSaveFaultBench, type SaveFaultBench } from '../support/saveFaultBench.js';
import { describeWithServices } from '../support/services.js';
import { refused, requestFor } from '../support/storageFaults.js';

describeWithServices('[PROD-003] a save whose write lease is lost while its files are copied', () => {
  let bench: SaveFaultBench;
  const ids: string[] = [];
  beforeAll(async () => {
    bench = await openSaveFaultBench();
  }, 60_000);
  afterEach(() => bench.faults.heal());
  afterAll(async () => {
    if (ids.length > 0) await bench.redis.del(ids.map(writeLockKey));
    await bench.close();
  });

  /** An activity with a picture, two uploads, and a lease that another holder takes while the first is written. */
  const lostWhileCopying = async () => {
    const id = await bench.activityWithPicture();
    ids.push(id);
    const names = await bench.upload(2);
    const before = await bench.everythingOf(id);
    const takeOver = () => bench.redis.set(writeLockKey(id), 'another holder', { PX: 60_000 });
    return { id, names, before, takeOver, params: bench.paramsWith(names, 'Ny tekst?') };
  };
  const filesOf = (all: Record<string, unknown>) =>
    (all.files as { filename: string }[]).map(({ filename }) => filename);

  it('[PROD-003] is 409 hvl:content-changed, changes nothing and leaves the copied files', async () => {
    // Arrange
    const { id, names, before, takeOver, params } = await lostWhileCopying();
    bench.faults.at(requestFor('PutObject', names[0]!), async (pass) => {
      await takeOver();
      return pass();
    });
    // Act
    const answer = await bench.save(params, id);
    // Assert
    expect(answer).toMatchObject({ status: 409, code: 'hvl:content-changed', errors: [] });
    const after = await bench.everythingOf(id);
    expect({ activity: after.activity, progress: after.progress }).toEqual({
      activity: before.activity,
      progress: before.progress,
    });
    expect(filesOf(after)).toEqual([...filesOf(before), ...names].sort());
    expect(await bench.uploadsLeft(names)).toEqual(names);
  });

  it('[H5P-006] leaves the copied files too when a later file cannot be copied', async () => {
    // Arrange
    const { id, names, before, takeOver, params } = await lostWhileCopying();
    bench.faults.at(requestFor('PutObject', names[1]!), async (pass, request) => {
      await takeOver();
      return refused(pass, request);
    });
    // Act
    const answer = await bench.save(params, id);
    bench.faults.heal();
    // Assert
    expect(answer).toMatchObject({ status: 500, code: 'internal' });
    const after = await bench.everythingOf(id);
    expect(after.activity).toEqual(before.activity);
    expect(filesOf(after)).toEqual([...filesOf(before), names[0]].sort());
  });
});
