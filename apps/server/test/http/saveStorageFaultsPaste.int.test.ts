/**
 * Integration tests of a save with a file that was pasted from another activity, when the look for that file or its
 * reading fails: the save is an error and nothing is stored; a file that is no longer there is left out as before.
 *
 * Spec: H5P-004, H5P-006, PROD-007
 */
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { openSaveFaultBench, type SaveFaultBench } from '../support/saveFaultBench.js';
import { describeWithServices } from '../support/services.js';
import { gone, refused, requestFor } from '../support/storageFaults.js';

type Fault = (bench: SaveFaultBench, file: string) => void;

const FAULTS: [string, string, Fault][] = [
  [
    'the look for it fails',
    'P1001',
    ({ tb }) =>
      void vi
        .spyOn(tb.db.h5PContentFile, 'count')
        .mockRejectedValueOnce(Object.assign(new Error('no answer'), { code: 'P1001' })),
  ],
  [
    'it cannot be read',
    'InternalError',
    ({ faults }, f) => void faults.at(requestFor('GetObject', f), refused),
  ],
];

describeWithServices('[H5P-004] a save with a file pasted from another activity', () => {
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

  /** An activity with a picture, that picture's name, and parameters that paste it into another activity. */
  const pasted = async () => {
    const source = await bench.activityWithPicture();
    const { files } = (await bench.everythingOf(source)) as { files: { filename: string }[] };
    const file = files[0]!.filename;
    const media = { path: `../${source}/${file}`, mime: 'image/png' };
    return { source, file, params: { question: 'Lima inn?', answers: ['Ja'], media } };
  };

  it.each(FAULTS)(
    '[H5P-004] a new activity is not stored when %s, and the same save again stores it with the file',
    async (_what, reason, fault) => {
      // Arrange
      const { file, params } = await pasted();
      const before = await bench.ownIds();
      fault(bench, file);
      // Act
      const failed = await bench.save(params);
      heal();
      // Assert
      expect(failed).toMatchObject({ status: 500, code: 'internal' });
      expect(failed.errors).toEqual([
        expect.objectContaining({ err: expect.objectContaining({ type: 'SaveNotStoredError', reason }) }),
      ]);
      expect(await bench.ownIds()).toEqual(before);
      const again = await bench.save(params);
      expect(again.status).toBe(201);
      expect(await bench.everythingOf(again.contentId!)).toMatchObject({ files: [{ size: 2000 }] });
    },
  );

  it.each(FAULTS)(
    '[H5P-006] an existing activity is as it was when %s, and the same save again stores the file',
    async (_what, _reason, fault) => {
      // Arrange
      const { file, params } = await pasted();
      const id = await bench.activityWithPicture();
      const before = await bench.everythingOf(id);
      fault(bench, file);
      // Act
      const failed = await bench.save(params, id);
      heal();
      // Assert
      expect(failed).toMatchObject({ status: 500, code: 'internal' });
      expect(await bench.everythingOf(id)).toEqual(before);
      expect((await bench.save(params, id)).status).toBe(200);
      expect(await bench.everythingOf(id)).toMatchObject({
        activity: { params: { question: 'Lima inn?', media: { path: expect.stringMatching(/^images\//) } } },
        files: [{ size: 2000 }],
      });
    },
  );

  it.each([
    ['no longer there', ({ tb }, file, source) => tb.runtime.editor.contentStorage.deleteFile(source, file)],
    [
      'listed, but gone from the storage',
      async ({ faults }, file) => void faults.at(requestFor('GetObject', file), gone),
    ],
  ] as [string, (bench: SaveFaultBench, file: string, source: string) => Promise<void>][])(
    '[H5P-004] a pasted file that is %s is left out, and the save goes through',
    async (_what, lose) => {
      // Arrange
      const { source, file, params } = await pasted();
      await lose(bench, file, source);
      // Act
      const saved = await bench.save(params);
      // Assert
      expect(saved).toMatchObject({ status: 201, errors: [] });
      expect(await bench.everythingOf(saved.contentId!)).toMatchObject({
        activity: { params: { media: { path: '' } } },
        files: [],
      });
    },
  );
});
