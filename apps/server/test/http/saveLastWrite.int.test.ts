/**
 * Integration tests of what a save does last and what it does not count as a fault, on the real routes and storages: an
 * existing activity's parameters are written once, after its files; what the learners have goes only with that write;
 * its uploads are still there afterwards, for the next save that names them.
 *
 * Spec: H5P-004, H5P-006, PROD-013, SEC-005
 */
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { ACTIVITY_FILE_LIMITS } from '../../src/h5p/activityFileBudget.js';
import { openSaveFaultBench, type SaveFaultBench } from '../support/saveFaultBench.js';
import { describeWithServices } from '../support/services.js';
import { gone, refused, requestFor } from '../support/storageFaults.js';

const NEW_TEXT = 'Ny tekst?';

describeWithServices('[H5P-006] the last write of a save', () => {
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

  const withStored = (names: readonly string[]) => ({
    activity: { params: { question: NEW_TEXT, media: { path: names[0] } } },
    files: names.map((filename) => ({ filename })),
  });

  it('[H5P-006] when its answer is lost although the database stored it, the files stay and the next save is whole', async () => {
    // Arrange
    const id = await bench.activityWithPicture();
    const names = await bench.upload(1);
    const { contentStorage } = bench.tb.runtime.editor;
    const write = contentStorage.addContent.bind(contentStorage);
    vi.spyOn(contentStorage, 'addContent').mockImplementationOnce(async (...args) => {
      await write(...args);
      throw Object.assign(new Error('the connection was dropped'), { code: 'P1017' });
    });
    // Act
    const failed = await bench.save(bench.paramsWith(names, NEW_TEXT), id);
    const between = await bench.everythingOf(id);
    const again = await bench.save(bench.paramsWith(names, NEW_TEXT), id);
    // Assert: the stored version names the file, and the file is there
    expect([failed.status, failed.errors.length, again.status]).toEqual([500, 1, 200]);
    const names2 = (between.files as { filename: string }[]).map(({ filename }) => filename);
    expect(names2).toContain(names[0]);
    expect(between).toMatchObject({ activity: withStored(names).activity });
    const after = await bench.everythingOf(id);
    expect(after).toMatchObject({ activity: withStored(names).activity });
    expect((after.objects as { whole: { key: string }[] }).whole.map(({ key }) => key)).toContain(
      `content/${id}/${names[0]}`,
    );
  });

  it('[H5P-006] when it is refused, nothing was stored, and the copied files are removed', async () => {
    // Arrange: the activity goes to another owner while the file is copied
    const id = await bench.activityWithPicture();
    const [name = ''] = await bench.upload(1);
    const before = await bench.everythingOf(id);
    const other = await bench.tb.actor('author');
    const { h5PContent } = bench.tb.db;
    bench.faults.at(requestFor('PutObject', name), async (pass) => {
      await h5PContent.update({ where: { id }, data: { ownerUserId: other.actor.accountId } });
      return pass();
    });
    // Act
    const answer = await bench.save(bench.paramsWith([name], NEW_TEXT), id);
    heal();
    // Assert
    const { files, objects, activity } = await bench.everythingOf(id);
    expect(answer).toMatchObject({ status: 403, errors: [] });
    expect({ files, objects }).toEqual({ files: before.files, objects: before.objects });
    expect(activity).toMatchObject({ params: { question: 'Kva?' } });
  });

  it('[H5P-004] an upload is still there after the save that copied it, and no deletion was tried', async () => {
    // Arrange
    const id = await bench.activityWithPicture();
    const names = await bench.upload(1);
    const uploadKeys = `${bench.owner.actor.accountId}/${names[0]}`;
    const deleted = bench.faults.at(requestFor('DeleteObject', uploadKeys), refused);
    // Act
    const saved = await bench.save(bench.paramsWith(names, NEW_TEXT), id);
    // Assert
    expect(saved).toMatchObject({ status: 200, errors: [] });
    expect(deleted()).toBe(0);
    expect(await bench.uploadsLeft(names)).toEqual(names);
    expect(await bench.everythingOf(id)).toMatchObject(withStored(names));
  });

  it('[SEC-005] an activity at its limit is saved again from a form that still names the upload', async () => {
    // Arrange: a stored film that leaves room for one upload of 2000 bytes, and not for a byte more
    const id = await bench.activityWithPicture();
    const [names, size] = [await bench.upload(1), ACTIVITY_FILE_LIMITS.bytes - 2000];
    const film = { contentId: id, filename: 'full.mp4', s3Key: `full/${id}`, sha256: '' };
    await bench.save({ question: NEW_TEXT, answers: ['Ja'] }, id);
    await bench.tb.db.h5PContentFile.create({ data: { ...film, size } });
    const params = { ...bench.paramsWith(names), attachment: { path: film.filename, mime: 'video/mp4' } };
    // Act
    const answers = [await bench.save(params, id), await bench.save(params, id)];
    await bench.tb.db.h5PContentFile.update({ where: { s3Key: film.s3Key }, data: { size: size + 1 } });
    const over = await bench.save(params, id);
    // Assert
    const { files } = (await bench.everythingOf(id)) as { files: { filename: string }[] };
    expect(answers.map(({ status }) => status)).toEqual([200, 200]);
    expect(files.map(({ filename }) => filename)).toEqual([film.filename, names[0]]);
    expect(over).toMatchObject({ status: 413, code: 'hvl:activity-files-over-limit' });
  });

  it('[PROD-013] a confirmed structural save with a fault keeps version and progress, and the next one resets once', async () => {
    // Arrange: one more answer makes it structural, and another person has progress
    const id = await bench.activityWithPicture();
    const names = await bench.upload(1);
    const params = { ...bench.paramsWith(names), answers: ['Ja', 'Nei'] };
    const confirmed = { confirmLearnerStateReset: true };
    const before = await bench.everythingOf(id);
    expect((await bench.save(params, id)).code).toBe('hvl:learner-state-reset-needed');
    bench.faults.at(requestFor('GetObject', names[0]!), refused);
    // Act
    const failed = await bench.save(params, id, confirmed);
    heal();
    const between = await bench.everythingOf(id);
    const again = await bench.save(params, id, confirmed);
    // Assert
    expect([failed.status, again.status]).toEqual([500, 200]);
    expect(between).toEqual(before);
    expect(await bench.everythingOf(id)).toMatchObject({ activity: { version: 2 }, progress: [] });
  });

  it('[H5P-006] two saves at once do not see each other’s faults', async () => {
    // Arrange: the second save goes from start to end while the first one's upload is asked for
    const [first, second] = [await bench.upload(1), await bench.upload(1)];
    let whole: Promise<{ status: number }> | undefined;
    bench.faults.at(requestFor('GetObject', first[0]!), async (pass, request) => {
      whole ??= bench.save(bench.paramsWith(second));
      await whole;
      return refused(pass, request);
    });
    // Act
    const failed = await bench.save(bench.paramsWith(first));
    // Assert
    expect([failed.status, (await whole)?.status]).toEqual([500, 201]);
  });

  it('[H5P-004] an upload that is no longer there is left out, and the save goes through without an error', async () => {
    // Arrange
    const id = await bench.activityWithPicture();
    const names = ['images/borte.png'];
    // Act
    const saved = [
      await bench.save(bench.paramsWith(names)),
      await bench.save(bench.paramsWith(names, NEW_TEXT), id),
    ];
    // Assert
    expect(saved.map(({ status }) => status)).toEqual([201, 200]);
    expect(saved.flatMap(({ errors }) => errors)).toEqual([]);
    expect(await bench.everythingOf(id)).toMatchObject({ activity: { params: { media: { path: '' } } } });
  });

  it('[H5P-004] an upload that goes between the look for it and its opening is left out as well', async () => {
    // Arrange
    const names = await bench.upload(1);
    bench.faults.at(requestFor('GetObject', names[0]!), gone);
    // Act
    const saved = await bench.save(bench.paramsWith(names));
    // Assert
    expect(saved).toMatchObject({ status: 201, errors: [] });
  });

  it('[SEC-005] files past the limit for one activity are refused as that while they are copied, and nothing changes', async () => {
    // Arrange: the activity's room is taken once the upload is opened, after the check before the save
    const id = await bench.activityWithPicture();
    const names = await bench.upload(1);
    const before = await bench.everythingOf(id);
    const { h5PContentFile } = bench.tb.db;
    const full = {
      contentId: id,
      filename: 'full.mp4',
      s3Key: `full/${id}`,
      sha256: '',
      size: 200 * 1024 * 1024,
    };
    bench.faults.at(requestFor('GetObject', names[0]!), async (pass) => {
      await h5PContentFile.create({ data: full });
      return pass();
    });
    // Act
    const answer = await bench.save(bench.paramsWith(names, NEW_TEXT), id);
    heal();
    await h5PContentFile.delete({ where: { s3Key: full.s3Key } });
    // Assert
    expect(answer).toMatchObject({ status: 413, code: 'hvl:activity-files-over-limit', errors: [] });
    expect(await bench.everythingOf(id)).toEqual(before);
    expect(await bench.uploadsLeft(names)).toEqual(names);
  });
});
