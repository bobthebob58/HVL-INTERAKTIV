/**
 * Integration tests of a save whose files cannot be copied, on the real routes, storages and write lock: whatever fails,
 * and at whichever file, the author is told that the save failed, nothing is changed, and the same save again stores
 * everything.
 *
 * Spec: H5P-004, H5P-006, NFR-006, DATA-009
 */
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { openSaveFaultBench, type SaveAnswer, type SaveFaultBench } from '../support/saveFaultBench.js';
import { describeWithServices } from '../support/services.js';
import { breaksOff, refused, requestFor } from '../support/storageFaults.js';

/** Starts a fault for one file and returns how often it was met. */
type Fault = (bench: SaveFaultBench, file: string) => () => number;

const atRequest =
  (name: string, answer: typeof refused): Fault =>
  ({ faults }, file) =>
    faults.at(requestFor(name, file), answer);

const unwrittenRow: Fault = ({ tb }, file) => {
  const files = tb.db.h5PContentFile;
  const write = files.upsert.bind(files);
  const lost = Object.assign(new Error(`no row for ${file}`), { code: 'P1001' });
  let times = 0;
  const upsert = (async (args: Parameters<typeof write>[0]) => {
    if (args.create.filename !== file) return write(args);
    times += 1;
    throw lost;
  }) as unknown as typeof write;
  vi.spyOn(files, 'upsert').mockImplementation(upsert);
  return () => times;
};

/** WHY: the next look at an activity's owner after the upload was opened is the one before the file is written. */
const unreadRight: Fault = ({ tb, faults }, file) => {
  const lost = Object.assign(new Error(`no owner of ${file}`), { code: 'P1001' });
  return faults.at(requestFor('GetObject', file), (pass) => {
    vi.spyOn(tb.db.h5PContent, 'findUnique').mockRejectedValueOnce(lost);
    return pass();
  });
};

const FAULTS: [string, string, Fault][] = [
  ['an upload cannot be read', 'InternalError', atRequest('GetObject', refused)],
  ['an upload breaks off while it is read', 'ECONNRESET', atRequest('GetObject', breaksOff)],
  ['a file cannot be written', 'InternalError', atRequest('PutObject', refused)],
  ['the row of a file cannot be written', 'P1001', unwrittenRow],
  ['the look for an upload fails', 'InternalError', atRequest('HeadObject', refused)],
  ['the person’s right cannot be read', 'P1001', unreadRight],
  ['the file storage does not answer', 'InternalError', ({ faults }) => faults.at(() => true, refused)],
];

describeWithServices('[H5P-004] a save whose files cannot be copied', () => {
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

  /** The answer the editor turns into «Klarte ikkje å lagre. Prøv igjen.», and one error line that names nothing. */
  const expectNotStored = ({ status, code, errors }: SaveAnswer, reason: string): void => {
    expect({ status, code }).toEqual({ status: 500, code: 'internal' });
    expect(errors.map(({ err }) => err)).toEqual([
      expect.objectContaining({ type: 'SaveNotStoredError', reason }),
    ]);
    for (const name of ['Kari', 'images', bench.owner.actor.accountId])
      expect(JSON.stringify(errors)).not.toContain(name);
  };
  /** The activity shows both files and has them. */
  const expectWhole = async (id: string, names: readonly string[]): Promise<void> => {
    const { activity, files, objects } = await bench.everythingOf(id);
    const shown = (activity as { params: Record<string, { path?: string }> }).params;
    expect([shown.media?.path, shown.attachment?.path]).toEqual(names);
    expect((files as { filename: string }[]).map(({ filename }) => filename)).toEqual([...names].sort());
    expect((objects as { whole: unknown[] }).whole).toHaveLength(names.length);
  };

  it.each(FAULTS)(
    '[H5P-004] [NFR-006] a new activity is not stored at all when %s, and the same save again stores it whole',
    async (_what, reason, fault) => {
      // Arrange
      const names = await bench.upload(2);
      const params = bench.paramsWith(names);
      const before = await bench.ownIds();
      const begun = vi.spyOn(bench.tb.runtime.editor.contentStorage, 'addContent');
      const met = fault(bench, names[0]!);
      // Act
      const failed = await bench.save(params);
      const id = String(await begun.mock.results[0]?.value);
      const times = met();
      heal();
      // Assert: read before the save is sent again
      expect(times).toBeGreaterThan(0);
      expectNotStored(failed, reason);
      expect(await bench.ownIds()).toEqual(before);
      expect(await bench.everythingOf(id)).toEqual({
        activity: null,
        files: [],
        progress: [],
        objects: { whole: [], unfinished: [] },
      });
      expect(await bench.uploadsLeft(names)).toEqual(names);
      const again = await bench.save(params);
      expect(again.status).toBe(201);
      await expectWhole(again.contentId!, names);
    },
  );

  it.each(FAULTS.flatMap(([what, ...rest]) => [0, 1].map((at) => [what, at, ...rest] as const)))(
    '[H5P-006] [NFR-006] an existing activity is as it was when %s (file %i), and the same save again stores everything',
    async (_what, at, reason, fault) => {
      // Arrange
      const id = await bench.activityWithPicture();
      const names = await bench.upload(2);
      const params = bench.paramsWith(names, 'Ny tekst?');
      const before = await bench.everythingOf(id);
      const met = fault(bench, names[at]!);
      // Act
      const failed = await bench.save(params, id);
      const times = met();
      heal();
      // Assert
      expect(times).toBeGreaterThan(0);
      expectNotStored(failed, reason);
      const { objects, ...after } = await bench.everythingOf(id);
      const { objects: objectsBefore, ...asBefore } = before;
      expect(after).toEqual(asBefore);
      // WHY: bytes without a row stay with the activity; the next save writes over them.
      const extra = fault === unwrittenRow ? [expect.objectContaining({ size: 2000 })] : [];
      const { whole } = objectsBefore as { whole: unknown[] };
      expect((objects as { whole: unknown[] }).whole).toHaveLength(whole.length + extra.length);
      expect((objects as { whole: unknown[] }).whole).toEqual(expect.arrayContaining([...whole, ...extra]));
      expect(await bench.uploadsLeft(names)).toEqual(names);
      expect((await bench.save(params, id)).status).toBe(200);
      await expectWhole(id, names);
    },
  );
});
