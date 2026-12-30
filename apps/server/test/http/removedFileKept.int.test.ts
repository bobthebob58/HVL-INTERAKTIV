/**
 * Integration tests of a stored file that a save removes while an open form or a copied piece still names it: a piece
 * cut and pasted across a save, a piece pasted from another activity that removes the file afterwards, one activity open
 * in two forms, also by two authors. Each still has the file at its next save. And of what a save must remove: the files
 * of a content type the author has changed away from, and those of a write that the database did not answer; and that a
 * later save leaves the time of the removal. A copy made from such a form:
 * ../learningDesign/collaboration/copyOfRemovedFile.int.test.ts.
 *
 * Spec: H5P-004, H5P-006, PROD-007
 */
import request from 'supertest';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { fileRowsOf, HOUR, withRemovedPicture } from '../support/removedFiles.js';
import { openSaveFaultBench, type SaveFaultBench } from '../support/saveFaultBench.js';
import { describeWithServices } from '../support/services.js';
import { pictureAt, savedWithPicture, shownPictures, WITHOUT_PICTURE } from '../support/shownPictures.js';

const QUESTION_SET = { library: 'H5P.QuestionSet 1.21' };
const inSet = (params: object): object => ({ questions: [{ library: 'H5P.MultiChoice 1.16', params }] });

describeWithServices('[H5P-006] a stored file that a save removes', () => {
  let bench: SaveFaultBench;
  beforeAll(async () => {
    bench = await openSaveFaultBench();
  }, 60_000);
  afterEach(() => {
    vi.restoreAllMocks();
  });
  afterAll(() => bench?.close());
  /** What the player's file address answers. */
  const learnerGets = async (id: string, name: string): Promise<number> => {
    const grant = bench.tb.runtime.fileGrants.issueGrant(id, new Date());
    return (await request(bench.app).get(`/h5p/files/${grant}/${id}/${name}`)).status;
  };

  it('[H5P-006] is there again when the piece that was cut is pasted back, at each save of the form', async () => {
    // Arrange
    const { id, name, hashes } = await savedWithPicture(bench, inSet, QUESTION_SET);
    // Act: cut and save; paste and save, twice from the same open form
    const answers = [await bench.save(inSet(WITHOUT_PICTURE), id, QUESTION_SET)];
    const shown = [];
    for (let saves = 0; saves < 2; saves += 1) {
      answers.push(await bench.save(inSet(pictureAt(`../${id}/${name}`)), id, QUESTION_SET));
      shown.push(await shownPictures(bench, id));
    }
    // Assert
    expect(answers.map(({ status }) => status)).toEqual([200, 200, 200]);
    expect(hashes).toHaveLength(1);
    expect(shown).toEqual([hashes, hashes]);
  });

  it('[PROD-007] stays in another activity whose open form was pasted into before', async () => {
    // Arrange: B is saved with the pasted piece, and its form stays open
    const { id: a, name, hashes } = await savedWithPicture(bench);
    const { contentId: b = '' } = await bench.save(WITHOUT_PICTURE);
    const form = pictureAt(`../${a}/${name}`);
    await bench.save(form, b);
    const first = await shownPictures(bench, b);
    await bench.save(WITHOUT_PICTURE, a);
    // Act
    const { status } = await bench.save(form, b);
    // Assert
    expect([status, first, await shownPictures(bench, b)]).toEqual([200, hashes, hashes]);
    expect(await shownPictures(bench, a)).toEqual([]);
  });

  it.each([
    ['their own second form', false],
    ['a co-author', true],
  ])('[H5P-006] is there again when it is saved from %s that still names it', async (_who, byCoauthor) => {
    // Arrange
    const { id, name, hashes } = await savedWithPicture(bench);
    const other = byCoauthor ? await bench.tb.actor('author') : bench.owner;
    if (byCoauthor)
      await bench.tb.db.contentCollaborator.create({
        data: { contentId: id, userId: other.actor.accountId },
      });
    await bench.save(WITHOUT_PICTURE, id);
    // Act
    const { status } = await bench.save(pictureAt(name), id, {}, other);
    // Assert
    expect([status, await shownPictures(bench, id)]).toEqual([200, hashes]);
    expect(await learnerGets(id, name)).toBe(200);
  });

  it('[H5P-004] keeps the time of its removal at the later saves of the activity', async () => {
    // Arrange
    const { id } = await withRemovedPicture(bench, 20 * HOUR);
    const [before] = await fileRowsOf(bench, id);
    // Act
    const { status } = await bench.save({ ...WITHOUT_PICTURE, question: 'Ny?' }, id);
    // Assert
    const [after] = await fileRowsOf(bench, id);
    expect([status, after?.removedAt]).toEqual([200, before?.removedAt]);
  });

  it('[H5P-004] is gone for learners when the author changes the content type', async () => {
    // Arrange
    const { id, name } = await savedWithPicture(bench);
    const before = await learnerGets(id, name);
    // Act
    const { status } = await bench.save(inSet(WITHOUT_PICTURE), id, QUESTION_SET);
    // Assert
    expect([before, status, await learnerGets(id, name)]).toEqual([200, 200, 404]);
  });

  it('[H5P-004] left by a write that never happened is gone for learners after the next save', async () => {
    // Arrange: every statement of the last write is done, and its commit fails, so nothing is stored
    const { contentId: id = '' } = await bench.save(WITHOUT_PICTURE);
    const [name = ''] = await bench.upload(1);
    const { db } = bench.tb;
    const inTransaction = db.$transaction.bind(db) as (work: (tx: object) => Promise<never>) => unknown;
    vi.spyOn(db, '$transaction').mockImplementation(((work: unknown) =>
      typeof work !== 'function'
        ? (inTransaction as (steps: unknown) => unknown)(work)
        : inTransaction(async (tx) => {
            await (work as (on: object) => Promise<unknown>)(tx);
            throw new Error('no answer');
          })) as never);
    const failed = await bench.save(pictureAt(`${name}#tmp`), id);
    vi.restoreAllMocks();
    const between = await learnerGets(id, name);
    // Act
    const { status } = await bench.save(WITHOUT_PICTURE, id);
    // Assert
    expect([failed.status, between, status, await learnerGets(id, name)]).toEqual([500, 200, 200, 404]);
  });
});
