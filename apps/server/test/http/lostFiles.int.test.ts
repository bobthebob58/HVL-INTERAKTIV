/**
 * Integration tests of a save whose form names a file that no longer exists. The save is stored, and its answer names
 * each piece without its file, whether the place was emptied or still names the file; the log names neither the file
 * nor the title. A save that has every file, and an activity whose place is empty already, answer as usual, and so
 * does a save whose files cannot be listed afterwards, which the log says by the kind of failure.
 *
 * Spec: H5P-006, UD-013, DATA-009
 */
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import { fileRowsOf, HOUR, runCleanUp, withRemovedPicture } from '../support/removedFiles.js';
import { requestAs } from '../support/requestAs.js';
import { openSaveFaultBench, type SaveFaultBench } from '../support/saveFaultBench.js';
import { describeWithServices } from '../support/services.js';
import { pictureAt, savedWithPicture, WITHOUT_PICTURE } from '../support/shownPictures.js';

const QUESTION = 'H5P.MultiChoice 1.16';

describeWithServices('[H5P-006] a save whose form names a file that is gone', () => {
  let bench: SaveFaultBench;
  beforeAll(async () => {
    bench = await openSaveFaultBench();
  }, 60_000);
  afterAll(() => bench?.close());
  /** Saves as the author and gives the whole answer. */
  const answerTo = async (params: object, id?: string, library = QUESTION) => {
    const path = id === undefined ? '/h5p/content' : `/h5p/content/${id}`;
    const { status, body } = await requestAs(
      bench.app,
      bench.owner,
      id === undefined ? 'post' : 'put',
      path,
    ).send({
      library,
      params: { params, metadata: { title: 'Q', license: 'U' } },
    });
    return { status, ...(body as { contentId: string; lostFiles?: { message: string; path: string }[] }) };
  };
  const stored = async (id: string) =>
    (await bench.tb.db.h5PContent.findUniqueOrThrow({ where: { id } })).params as {
      media?: { path: string };
    };
  const goneName = () => `images/Kari-${randomUUID()}.png`;
  const emptyActivity = async () => (await answerTo(WITHOUT_PICTURE)).contentId;

  it.each([
    ['an upload whose lifetime is over', (_id: string, name: string) => `${name}#tmp`, true],
    ['its own file that is deleted', (_id: string, name: string) => name, false],
    ['a piece pasted inside it', (id: string, name: string) => `../${id}/${name}`, true],
  ])('[H5P-006] is stored and answered with the field: %s', async (_how, pathOf, emptied) => {
    // Arrange
    const id = await emptyActivity();
    const name = goneName();
    // Act
    const answer = await answerTo(pictureAt(pathOf(id, name)), id);
    // Assert
    expect(answer).toMatchObject({ status: 200, contentId: id });
    expect(answer.lostFiles).toEqual([{ message: 'Biletfil i sjølve aktiviteten', path: 'media' }]);
    expect((await stored(id)).media?.path).toBe(emptied ? '' : name);
    expect(JSON.stringify(answer)).not.toContain('Kari');
  });

  it('[H5P-006] tells of a new activity and of each of two pieces that share the upload', async () => {
    // Arrange
    const gone = goneName();
    const piece = (title: string) => ({
      library: QUESTION,
      metadata: { title },
      params: pictureAt(`${gone}#tmp`),
    });
    // Act
    const { status, lostFiles } = await answerTo(
      { questions: [piece('Fjord og fjell'), piece('Untitled Multiple Choice')] },
      undefined,
      'H5P.QuestionSet 1.21',
    );
    // Assert
    expect(status).toBe(201);
    expect(lostFiles).toEqual([
      { message: 'Biletfil i Fleirval «Fjord og fjell» (spørsmål 1)', path: 'questions[0].params.media' },
      { message: 'Biletfil i Fleirval (spørsmål 2)', path: 'questions[1].params.media' },
    ]);
  });

  it('[PROD-007] tells of a pasted piece whose own activity removed the file more than a day ago', async () => {
    // Arrange: the clean-up has deleted the file
    const from = await withRemovedPicture(bench, 26 * HOUR);
    await runCleanUp(bench);
    expect(await fileRowsOf(bench, from.id)).toEqual([]);
    const id = await emptyActivity();
    // Act
    const { status, lostFiles } = await answerTo(pictureAt(`../${from.id}/${from.name}`), id);
    // Assert
    expect([status, lostFiles?.length]).toEqual([200, 1]);
  });

  it('[H5P-006] is silent when every file is there, also one that a save brings back', async () => {
    // Arrange
    const { id, name } = await savedWithPicture(bench);
    const removed = await withRemovedPicture(bench, 24.5 * HOUR);
    // Act
    const answers = [
      await answerTo(pictureAt(name), id),
      await answerTo(pictureAt(`../${id}/${name}`), id),
      await answerTo(pictureAt(removed.name), removed.id),
      await answerTo(pictureAt('https://example.org/a.png'), id),
      await answerTo(pictureAt('youtu.be/abc'), id),
    ];
    // Assert
    expect(answers.map(({ status, lostFiles }) => [status, lostFiles])).toEqual(
      answers.map(() => [200, undefined]),
    );
  });

  it('[H5P-006] [DATA-009] is stored, and the log gets the kind of failure, when its files cannot be listed', async () => {
    // Arrange: the runtime's own logger, which the server's assembly hands the editor's failure notices to
    const id = await emptyActivity();
    const { editor, logger } = bench.tb.runtime;
    const warned = vi.spyOn(logger, 'warn').mockReturnValue(undefined);
    const listing = vi
      .spyOn(editor.contentManager, 'listContentFiles')
      .mockRejectedValue(new RangeError('images/Kari.png'));
    // Act
    const { status, lostFiles } = await answerTo(pictureAt(`${goneName()}#tmp`), id);
    const lines = warned.mock.calls;
    warned.mockRestore();
    listing.mockRestore();
    // Assert
    expect([status, lostFiles]).toEqual([200, undefined]);
    expect(lines).toEqual([[{ kind: 'RangeError' }, 'missing files could not be looked for after a save']]);
  });

  it('[H5P-004] uses the file the activity has when the upload the form names is over', async () => {
    // Arrange: another form removed the picture a moment ago, and the upload it came from is gone
    const { id, name } = await withRemovedPicture(bench);
    await bench.tb.runtime.editor.temporaryStorage.deleteFile(name, bench.owner.actor.accountId);
    // Act
    const { status, lostFiles } = await answerTo(pictureAt(`${name}#tmp`), id);
    // Assert
    expect([status, lostFiles, (await stored(id)).media?.path]).toEqual([200, undefined, name]);
    expect((await fileRowsOf(bench, id)).map(({ removedAt }) => removedAt)).toEqual([null]);
  });

  it('[H5P-006] tells again at each save of the same form, and no more once the form is opened again', async () => {
    // Arrange
    const id = await emptyActivity();
    const form = pictureAt(`${goneName()}#tmp`);
    // Act
    const told = [await answerTo(form, id), await answerTo(form, id)].map(
      ({ lostFiles }) => lostFiles?.length,
    );
    const reopened = await answerTo(await stored(id), id);
    // Assert
    expect([told, reopened.lostFiles]).toEqual([[1, 1], undefined]);
  });
});
