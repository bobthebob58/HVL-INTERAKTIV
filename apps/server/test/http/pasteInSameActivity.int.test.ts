/**
 * Integration tests of a piece that is copied and pasted inside one activity and saved again and again from the same
 * open form. H5P gives the pasted files the path `../<this activity>/<file>` and the form keeps that path after a save,
 * so every save sends it. The files must still be there when the original piece is gone, and a file that cannot be read
 * while the save looks at it makes the save an error that changes nothing.
 *
 * Spec: H5P-004, H5P-006, PROD-007
 */
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { openSaveFaultBench, type SaveFaultBench } from '../support/saveFaultBench.js';
import { describeWithServices } from '../support/services.js';

const QUESTION_SET = { library: 'H5P.QuestionSet 1.21' };
/** Every file name of a piece, as a path into the activity it was copied from. */
const pastedFrom = (id: string, piece: object): object =>
  JSON.parse(JSON.stringify(piece).replaceAll('"path":"', `"path":"../${id}/`)) as object;

describeWithServices('[H5P-006] a piece pasted inside its own activity', () => {
  let bench: SaveFaultBench;
  beforeAll(async () => {
    bench = await openSaveFaultBench();
  }, 60_000);
  afterEach(() => vi.restoreAllMocks());
  afterAll(() => bench?.close());

  /** A stored set with one question that has a picture and an attachment; the question as the form then holds it. */
  const storedSet = async () => {
    const params = bench.paramsWith(await bench.upload(2));
    const original = { library: 'H5P.MultiChoice 1.16', params };
    const { contentId: id = '' } = await bench.save({ questions: [original] }, undefined, QUESTION_SET);
    const stored = JSON.parse(JSON.stringify(original).replaceAll('#tmp', '')) as object;
    const { objects } = (await bench.everythingOf(id)) as { objects: { whole: { sha256: string }[] } };
    return { id, original: stored, pasted: pastedFrom(id, stored), hashes: hashesOf(objects) };
  };
  const hashesOf = ({ whole }: { whole: { sha256: string }[] }) => whole.map(({ sha256 }) => sha256).sort();
  /** The hashes of the files the stored version names and the storage holds; a name without a file gives nothing. */
  const shownFiles = async (id: string): Promise<string[]> => {
    const { activity, objects } = (await bench.everythingOf(id)) as {
      activity: { params: object };
      objects: { whole: { key: string; sha256: string }[] };
    };
    const named = [...JSON.stringify(activity.params).matchAll(/"path":\s*"([^"]*)"/g)].map(
      ([, path]) => path,
    );
    return named
      .flatMap((path) => objects.whole.filter(({ key }) => key === `content/${id}/${path}`))
      .map(({ sha256 }) => sha256)
      .sort();
  };

  it('[H5P-006] keeps its picture and its file through every save when the original is removed before the first', async () => {
    // Arrange
    const { id, pasted, hashes } = await storedSet();
    // Act
    const shown = [];
    for (let saves = 0; saves < 3; saves += 1) {
      expect((await bench.save({ questions: [pasted] }, id, QUESTION_SET)).status).toBe(200);
      shown.push(await shownFiles(id));
    }
    // Assert
    expect(hashes).toHaveLength(2);
    expect(shown).toEqual([hashes, hashes, hashes]);
  });

  it('[H5P-006] keeps them when the original is removed between two saves', async () => {
    // Arrange
    const { id, original, pasted, hashes } = await storedSet();
    await bench.save({ questions: [original, pasted] }, id, QUESTION_SET);
    // Act
    const shown = [];
    for (let saves = 0; saves < 2; saves += 1) {
      expect((await bench.save({ questions: [pasted] }, id, QUESTION_SET)).status).toBe(200);
      shown.push(await shownFiles(id));
    }
    // Assert
    expect(shown).toEqual([hashes, hashes]);
  });

  it('[H5P-004] a save that cannot read a pasted file’s facts is an error and changes nothing', async () => {
    // Arrange
    const { id, pasted, hashes } = await storedSet();
    const before = await bench.everythingOf(id);
    const noAnswer = Object.assign(new Error('no answer'), { code: 'P1001' });
    vi.spyOn(bench.tb.db.h5PContentFile, 'findUnique').mockRejectedValue(noAnswer);
    // Act
    const failed = await bench.save({ questions: [pasted] }, id, QUESTION_SET);
    vi.restoreAllMocks();
    // Assert
    expect(failed).toMatchObject({ status: 500, code: 'internal' });
    expect(await bench.everythingOf(id)).toEqual(before);
    expect((await bench.save({ questions: [pasted] }, id, QUESTION_SET)).status).toBe(200);
    expect(await shownFiles(id)).toEqual(hashes);
  });
});
