/**
 * Integration tests of an open form that names a stored file as H5P's copy and paste writes it, `../<activity>/<file>`,
 * and is saved again and again after the file was removed. In the file's own activity every save uses the one stored
 * file and makes no copy; a copy at each save would fill the limit on removed files, which then deletes the file itself.
 * In another activity each save makes a copy, and the file stays where it was removed for its 24 hours.
 *
 * Spec: H5P-004, H5P-006, PROD-007, SEC-005
 */
import { afterAll, beforeAll, expect, it } from 'vitest';
import { ACTIVITY_FILE_LIMITS } from '../../src/h5p/activityFileBudget.js';
import { fileRowsOf, HOUR, keepAtMost, objectKeysOf, withRemovedPicture } from '../support/removedFiles.js';
import { openSaveFaultBench, type SaveFaultBench } from '../support/saveFaultBench.js';
import { describeWithServices } from '../support/services.js';
import { pictureAt, savedWithPicture, shownPictures, WITHOUT_PICTURE } from '../support/shownPictures.js';

/** How many removed files an activity keeps here, and more saves than that. */
const [KEPT, SAVES] = [2, 5];
const QUESTION_SET = { library: 'H5P.QuestionSet 1.21' };
const inSet = (...pieces: object[]): object => ({
  questions: pieces.map((params) => ({ library: 'H5P.MultiChoice 1.16', params })),
});

describeWithServices('[H5P-006] a removed file that an open form names as a pasted one', () => {
  let bench: SaveFaultBench;
  beforeAll(async () => {
    bench = await openSaveFaultBench();
    keepAtMost(bench, { files: KEPT, bytes: ACTIVITY_FILE_LIMITS.bytes });
  }, 60_000);
  afterAll(() => bench?.close());
  /** Saves the same form several times; what each save was answered and what the activity then shows. */
  const saveOften = async (form: object, id: string, extra = {}) => {
    const seen = [];
    for (let saves = 0; saves < SAVES; saves += 1) {
      const { status } = await bench.save(form, id, extra);
      seen.push({ status, shown: await shownPictures(bench, id) });
    }
    return seen;
  };

  it.each([
    ['../<id>/<file>', (id: string) => `../${id}`],
    ['the activity’s ID in capitals', (id: string) => `../${id.toUpperCase()}`],
    ['../content/<id>/<file>', (id: string) => `../content/${id}`],
  ])('[H5P-006] is the activity’s one file at every save of the form: %s', async (_how, folder) => {
    // Arrange: the piece is cut, and the activity saved without it
    const { id, name, hashes } = await withRemovedPicture(bench);
    // Act
    const seen = await saveOften(pictureAt(`${folder(id)}/${name}`), id);
    // Assert
    expect(hashes).toHaveLength(1);
    expect(seen).toEqual(Array.from({ length: SAVES }, () => ({ status: 200, shown: hashes })));
    expect(await fileRowsOf(bench, id)).toMatchObject([{ filename: name, removedAt: null }]);
    expect(await objectKeysOf(bench, id)).toEqual([`content/${id}/${name}`]);
  });

  it('[H5P-006] is one file for two pieces that name it, also when only one of them names it as pasted', async () => {
    // Arrange
    const { id, name, hashes } = await savedWithPicture(bench, inSet, QUESTION_SET);
    await bench.save(inSet(WITHOUT_PICTURE), id, QUESTION_SET);
    const [pasted, stored] = [pictureAt(`../${id}/${name}`), pictureAt(name)];
    // Act
    const [twice] = await saveOften(inSet(pasted, pasted), id, QUESTION_SET);
    const [mixed] = await saveOften(inSet(stored, pasted), id, QUESTION_SET);
    // Assert
    const both = { status: 200, shown: [...hashes, ...hashes] };
    expect([twice, mixed]).toEqual([both, both]);
    expect(await fileRowsOf(bench, id)).toMatchObject([{ filename: name, removedAt: null }]);
  });

  it('[H5P-004] is not found more than 24 hours after its removal, and the save goes through without it', async () => {
    const { id, name } = await withRemovedPicture(bench, 24.5 * HOUR);
    const { status, errors } = await bench.save(pictureAt(`../${id}/${name}`), id);
    expect([status, errors, await shownPictures(bench, id)]).toEqual([200, [], []]);
    expect(await bench.everythingOf(id)).toMatchObject({ activity: { params: { media: { path: '' } } } });
  });

  it('[PROD-007] is shown at every save of another activity’s form, and stays in its own for its 24 hours', async () => {
    // Arrange: the form of the other activity got the piece before the removal
    const { id: source, name, hashes } = await withRemovedPicture(bench, 23 * HOUR);
    const { contentId: id = '' } = await bench.save(WITHOUT_PICTURE);
    // Act
    const seen = await saveOften(pictureAt(`../${source}/${name}`), id);
    // Assert: each save made a copy, and the oldest ones are deleted
    expect(seen).toEqual(Array.from({ length: SAVES }, () => ({ status: 200, shown: hashes })));
    expect(await fileRowsOf(bench, id)).toHaveLength(1 + KEPT);
    expect(await fileRowsOf(bench, source)).toMatchObject([{ filename: name, removedAt: expect.any(Date) }]);
    expect((await bench.save(pictureAt(name), source)).status).toBe(200);
    expect(await shownPictures(bench, source)).toEqual(hashes);
  });
});
