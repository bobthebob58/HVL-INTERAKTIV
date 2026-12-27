/**
 * Integration tests of a duplicate whose source file is removed or replaced while it is copied, on the real route,
 * content types and storage: the person is told that the copy failed, nothing of the copy is kept, and the source is
 * as it was.
 *
 * Why: a large file is copied in several parts, so its author can change it in between. Lumi then saves the copy with
 *      an empty reference and reports no fault; a person must never get such a copy as a whole one.
 * Spec: PROD-007, H5P-004
 */
import { randomBytes } from 'node:crypto';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { LARGE_BYTES, putActivityFile, sha256Of, storedObjectsOf } from '../../support/largeStoredFiles.js';
import { describeWithRealPackages } from '../../support/realPackages.js';
import { describeWithServices } from '../../support/services.js';
import {
  openBehindKeepAlive,
  type StorageFailure,
  type StorageKeepAlive,
} from '../../support/storageKeepAlive.js';
import { openDuplicateRouteBench, type DuplicateRouteBench } from './duplicateRouteBench.js';

/** Where the source changes: in its fourth MiB, on no boundary of anything. */
const CHANGES_AT = 3 * 1024 * 1024 + 12_345;
/** What its author does with it, and what the storage then answers. */
const CHANGES: [string, StorageFailure][] = [
  ['removed', 'missing'],
  ['replaced', 'another version'],
];

describeWithServices('[PROD-007] a duplicate whose source file changes while it is copied', () => {
  describeWithRealPackages('[PROD-007] real content types', () => {
    let bench: DuplicateRouteBench;
    let storage: StorageKeepAlive;
    beforeAll(async () => {
      ({ bed: bench, storage } = await openBehindKeepAlive(openDuplicateRouteBench));
    }, 180_000);
    afterEach(() => {
      storage?.heal();
      vi.restoreAllMocks();
    });
    afterAll(async () => {
      await bench?.close();
      await storage?.close();
    });

    /** Makes a listed activity whose picture is a large file; tells its ID and the picture's name and key. */
    const sourceWithLargeFile = async () => {
      const id = await bench.importExample('H5P.ImageHotspots', true);
      const [filename = ''] = await bench.referencedPathsOf(id);
      const { runtime, db } = bench.tb;
      const bytes = randomBytes(LARGE_BYTES);
      await putActivityFile({ editor: runtime.editor, db }, id, filename, bytes);
      const s3Key = (await bench.filesOf(id)).find((file) => file.filename === filename)?.s3Key ?? '';
      return { id, s3Key, sha256: sha256Of(bytes) };
    };
    /** Everything that is kept of an activity: its row, its files' rows and its objects. */
    const keptOf = async (id: string) => ({
      activity: await bench.tb.db.h5PContent.findUnique({ where: { id } }),
      files: await bench.filesOf(id),
      objects: await storedObjectsOf(bench.tb.runtime.editor, id),
    });

    it.each(CHANGES)(
      '[PROD-007] [H5P-004] a source file that is %s part-way through fails the whole duplicate and leaves the source alone',
      async (_how, failure) => {
        // Arrange
        const source = await sourceWithLargeFile();
        const before = await keptOf(source.id);
        const copiesBefore = await bench.copierActivityIds();
        const { contentStorage } = bench.tb.runtime.editor;
        const removed = vi.spyOn(contentStorage, 'deleteContent');
        const written = vi.spyOn(contentStorage, 'addFile');
        const failures = storage.failFrom(source.s3Key, CHANGES_AT, failure);
        // Act
        const { status, body } = await request(bench.api)
          .post(`/api/content/${source.id}/duplicate`)
          .set(...bench.as(bench.copier.actor));
        // Assert: the copying did meet the change, and the person is told
        expect(failures()).toBeGreaterThan(0);
        expect({ status, code: (body as { errorCode?: string }).errorCode }).toEqual({
          status: 500,
          code: 'hvl:duplicate-failed',
        });
        // Assert: a copy was begun, and nothing of it is kept
        const [copyId = ''] = written.mock.calls.map(([id]) => String(id));
        expect(copyId).not.toBe('');
        expect(removed.mock.calls.map(([id]) => id)).toEqual([copyId]);
        const nothing = { activity: null, files: [], objects: { whole: [], unfinished: [] } };
        expect(await keptOf(copyId)).toEqual(nothing);
        expect(await bench.newCopierRows(copiesBefore)).toEqual([]);
        // Assert: the source has its row, its files and its bytes
        storage.heal();
        const after = await keptOf(source.id);
        expect(after).toEqual(before);
        expect(after.objects.whole.map(({ sha256 }) => sha256)).toContain(source.sha256);
      },
      60_000,
    );
  });
});
