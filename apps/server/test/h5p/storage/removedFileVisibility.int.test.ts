/**
 * Integration tests of who sees a file that a save has removed: its editors for 24 hours, and nobody else: no learner,
 * no package download, no listing and no count. And of what becomes of its name and its bytes.
 *
 * Spec: H5P-004, SEC-004, SEC-005
 */
import request from 'supertest';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { assertRoomForFile } from '../../../src/h5p/storage/activityFileRoom.js';
import { DELETION_BEGUN, withRemovedFiles } from '../../../src/h5p/storage/removedFiles.js';
import {
  fileRowsOf,
  HOUR,
  objectKeysOf,
  runCleanUp,
  withRemovedPicture,
} from '../../support/removedFiles.js';
import { requestAs } from '../../support/requestAs.js';
import { openSaveFaultBench, type SaveFaultBench } from '../../support/saveFaultBench.js';
import { describeWithServices } from '../../support/services.js';
import { pictureAt, savedWithPicture, shownPictures, WITHOUT_PICTURE } from '../../support/shownPictures.js';

const ANYONE = { id: 'anyone', name: '', email: '', type: 'local' };

describeWithServices('[SEC-004] a file that a save has removed', () => {
  let bench: SaveFaultBench;
  beforeAll(async () => {
    bench = await openSaveFaultBench();
  }, 60_000);
  afterAll(() => bench?.close());

  /** What the player's or the editor's file address answers. */
  const served = async (path: 'files' | 'editor-files', id: string, name: string): Promise<number> => {
    const { runtime, app } = bench.tb;
    const grants = path === 'files' ? runtime.fileGrants : runtime.editorFileGrants;
    const grant = grants.issueGrant(id, new Date());
    return (await request(app).get(`/h5p/${path}/${grant}/${id}/${name}`)).status;
  };
  /** Whether the package a person downloads holds the file. */
  const inPackage = async (id: string, name: string): Promise<boolean> => {
    const { status, body } = await requestAs(bench.tb.app, bench.owner, 'get', `/h5p/download/${id}`)
      .buffer(true)
      .parse((res, done) => {
        const parts: Buffer[] = [];
        res.on('data', (part: Buffer) => parts.push(part)).on('end', () => done(null, Buffer.concat(parts)));
      });
    if (status !== 200) throw new Error(`the download answered ${status}`);
    // WHY: a zip's directory holds its file names as plain text.
    return (body as Buffer).includes(name);
  };

  it('[SEC-004] is 404 for learners, open to its editors, and not in the package', async () => {
    // Arrange
    const { id, name } = await savedWithPicture(bench);
    const seen = async () => ({
      learner: await served('files', id, name),
      editor: await served('editor-files', id, name),
      inPackage: await inPackage(id, name),
    });
    const before = await seen();
    // Act
    await bench.save(WITHOUT_PICTURE, id);
    // Assert
    expect(before).toEqual({ learner: 200, editor: 200, inPackage: true });
    expect(await seen()).toEqual({ learner: 404, editor: 200, inPackage: false });
  });

  it('[SEC-004] is hidden by the storage from whoever does not ask for it, and after 24 hours from everybody', async () => {
    // Arrange
    const { contentStorage: storage } = bench.tb.runtime.editor;
    const [recent, old] = [
      await withRemovedPicture(bench, 23.9 * HOUR),
      await withRemovedPicture(bench, 24.1 * HOUR),
    ];
    const sees = async ({ id, name }: typeof recent) => [
      await storage.fileExists(id, name),
      await storage.listFiles(id, ANYONE),
      await storage.getFileStats(id, name, ANYONE).then(
        ({ size }) => size,
        ({ httpStatusCode }: { httpStatusCode: number }) => httpStatusCode,
      ),
    ];
    // Act
    const unasked = await sees(recent);
    const asked = await withRemovedFiles(async () => [await sees(recent), await sees(old)]);
    const afterADay = await served('editor-files', old.id, old.name);
    // Assert
    expect(unasked).toEqual([false, [], 404]);
    expect(asked).toEqual([
      [true, [recent.name], 2000],
      [false, [], 404],
    ]);
    expect(afterADay).toBe(404);
  });

  it('[SEC-005] does not count against the limit for the activity’s files', async () => {
    const { id } = await withRemovedPicture(bench);
    const oneFile = { files: 1, bytes: 1 };
    await expect(assertRoomForFile(bench.tb.db, id, 'images/new.png', oneFile)).resolves.toBeUndefined();
  });

  it('[H5P-006] gives its name to a new file when its deletion had begun', async () => {
    // Arrange: the upload is still there, and an open form names it
    const { id, name, hashes } = await withRemovedPicture(bench);
    await bench.tb.db.h5PContentFile.updateMany({
      where: { contentId: id },
      data: { removedAt: DELETION_BEGUN },
    });
    // Act
    const { status } = await bench.save(pictureAt(`${name}#tmp`), id);
    // Assert
    expect([status, await shownPictures(bench, id)]).toEqual([200, hashes]);
  });

  it('[H5P-004] is deleted by the clean-up from an archived activity too, which keeps the files it uses', async () => {
    // Arrange: the activity shows another picture, and its owner has archived it
    const { id } = await withRemovedPicture(bench);
    const [shown = ''] = await bench.upload(1);
    await bench.save(pictureAt(`${shown}#tmp`), id);
    const { h5PContent, h5PContentFile } = bench.tb.db;
    await h5PContentFile.updateMany({
      where: { contentId: id, removedAt: { not: null } },
      data: { removedAt: new Date(Date.now() - 26 * HOUR) },
    });
    await h5PContent.update({ where: { id }, data: { archivedAt: new Date() } });
    // Act
    const counts = await runCleanUp(bench);
    // Assert
    expect(counts).toEqual({ deleted: 1, kept: 0, busy: 0, failed: 0 });
    expect(await fileRowsOf(bench, id)).toMatchObject([{ filename: shown, removedAt: null }]);
    expect(await objectKeysOf(bench, id)).toEqual([`content/${id}/${shown}`]);
  });

  it('[H5P-004] goes with its activity', async () => {
    const { id } = await withRemovedPicture(bench);
    await bench.tb.runtime.editor.contentStorage.deleteContent(id);
    expect([await fileRowsOf(bench, id), await objectKeysOf(bench, id)]).toEqual([[], []]);
  });
});
