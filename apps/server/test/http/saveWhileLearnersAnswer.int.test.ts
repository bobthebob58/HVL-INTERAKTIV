/**
 * Integration tests of a structural save during which a learner begins on the activity, on the real routes and storages:
 * copying the files can take a while, so the author is asked about progress stored in the meantime as well, and only
 * the author's yes deletes it.
 *
 * Spec: PROD-013, H5P-006
 */
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { newLearner } from '../support/learnerStateFixtures.js';
import { openSaveFaultBench, type SaveFaultBench } from '../support/saveFaultBench.js';
import { describeWithServices } from '../support/services.js';
import { requestFor } from '../support/storageFaults.js';

describeWithServices('[PROD-013] a learner begins while a structural save copies its files', () => {
  let bench: SaveFaultBench;
  beforeAll(async () => {
    bench = await openSaveFaultBench();
  }, 60_000);
  afterEach(() => bench.faults.heal());
  afterAll(() => bench?.close());

  /** An activity nobody has begun on, a save that changes its structure and adds a picture, and the learner who begins. */
  const begunWhileCopying = async () => {
    const { contentId: id = '' } = await bench.save(bench.paramsWith([]));
    const [name = ''] = await bench.upload(1);
    const learnerKey = newLearner();
    const row = {
      contentId: id,
      learnerKey,
      dataType: 'state',
      contextId: 'course-1',
      data: '{"answers":[0]}',
    };
    bench.faults.at(requestFor('PutObject', name), async (pass) => {
      await bench.tb.db.h5PUserData.create({ data: row });
      return pass();
    });
    const params = { ...bench.paramsWith([name], 'Ny tekst?'), answers: ['Ja', 'Nei'] };
    return { id, name, params, before: await bench.everythingOf(id), learnerKey };
  };

  it('[PROD-013] the author is asked, and nothing but the learner’s progress is new', async () => {
    // Arrange
    const { id, name, params, before, learnerKey } = await begunWhileCopying();
    // Act
    const answer = await bench.save(params, id);
    // Assert
    expect(answer).toMatchObject({ status: 409, code: 'hvl:learner-state-reset-needed', errors: [] });
    expect(await bench.everythingOf(id)).toEqual({
      ...before,
      progress: [expect.objectContaining({ learnerKey })],
    });
    expect(await bench.uploadsLeft([name])).toEqual([name]);
  });

  it('[PROD-013] the author’s yes stores the new version with its picture and resets the progress', async () => {
    // Arrange
    const { id, name, params } = await begunWhileCopying();
    await bench.save(params, id);
    bench.faults.heal();
    // Act
    const answer = await bench.save(params, id, { confirmLearnerStateReset: true });
    // Assert
    expect(answer).toMatchObject({ status: 200, errors: [] });
    expect(await bench.everythingOf(id)).toMatchObject({
      activity: { version: 2 },
      files: [{ filename: name }],
      progress: [],
    });
  });
});
