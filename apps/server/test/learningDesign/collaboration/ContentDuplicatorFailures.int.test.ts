/**
 * Integration tests of a duplicate that goes wrong (D-092 amendment): a copy Lumi saved incompletely, a save that
 * failed after Lumi wrote the row, and a failed record are all removed, rows and files, and answer 500
 * `hvl:duplicate-failed` with one word in the log that says why; a copy that its own save could not remove is removed
 * by the duplicator; a refusal of the editor that leaves nothing behind is passed on as it is.
 *
 * Spec: PROD-007, NFR-006
 */
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { H5pError } from '@lumieducation/h5p-server';
import { activityFilesOverLimit } from '../../../src/h5p/activityFileBudget.js';
import { toErrorResponse } from '../../../src/http/h5pErrorResponse.js';
import { t } from '../../../src/i18n/translate.js';
import { summariseError } from '../../../src/logging/errorSummary.js';
import { describeWithRealPackages } from '../../support/realPackages.js';
import { describeWithServices } from '../../support/services.js';
import { openDuplicatorBench, type DuplicatorBench } from './duplicatorBench.js';

type Injection = (bench: DuplicatorBench) => void;

/** An error as a service gives it: words that name a file, and the service's own short code. */
const fault = (code: string) => Object.assign(new Error('no answer for images/Kari Nordmann.png'), { code });

const FAILURES: [string, string, Injection][] = [
  [
    'Lumi could not read a source file and emptied its path',
    'ECONNRESET',
    (bench) => {
      const { contentStorage } = bench.tb.runtime.editor;
      vi.spyOn(contentStorage, 'getFileStream').mockRejectedValueOnce(fault('ECONNRESET'));
    },
  ],
  [
    'Lumi’s second write of the parameters failed after the row was created',
    'P1001',
    (bench) => {
      const manager = bench.tb.runtime.editor.contentManager;
      const write = manager.createOrUpdateContent.bind(manager);
      let calls = 0;
      vi.spyOn(manager, 'createOrUpdateContent').mockImplementation(async (...args) => {
        calls += 1;
        if (calls === 2) throw fault('P1001');
        return write(...args);
      });
    },
  ],
  [
    'recording the copy failed',
    'P2034',
    (bench) => void vi.spyOn(bench.tb.db, '$transaction').mockRejectedValueOnce(fault('P2034')),
  ],
  [
    'a source file was gone and Lumi emptied its path',
    'emptied',
    (bench) => {
      const manager = bench.tb.runtime.editor.contentManager;
      vi.spyOn(manager, 'contentFileExists').mockResolvedValue(false);
    },
  ],
];

describeWithServices('[PROD-007] a failed duplicate leaves nothing behind', () => {
  describeWithRealPackages('[PROD-007] real content types', () => {
    let bench: DuplicatorBench;

    beforeAll(async () => {
      bench = await openDuplicatorBench();
    }, 180_000);
    afterEach(() => void vi.restoreAllMocks());
    afterAll(() => bench.close());

    it.each(FAILURES)(
      '[PROD-007] [NFR-006] when %s, the copy is removed, the answer is 500 and the log says %s',
      async (_name, reason, inject) => {
        // Arrange: a bank source, and a record of what the duplicator removes
        const sourceId = await bench.importExample('H5P.ImageHotspots', true);
        const sourceFiles = await bench.filesOf(sourceId);
        const before = await bench.copierActivityIds();
        const removed = vi.spyOn(bench.tb.runtime.editor.contentStorage, 'deleteContent');
        inject(bench);
        // Act
        const error = await bench.duplicator.duplicate(sourceId, bench.copier.actor).catch((e: unknown) => e);
        // Assert: our own deliberate 500, whose log line says why in one word and names no file
        expect(error).toMatchObject({ status: 500, errorCode: 'hvl:duplicate-failed' });
        expect(summariseError(error as Error)).toMatchObject({ type: 'HttpError', reason });
        expect(JSON.stringify(summariseError(error as Error))).not.toContain('Nordmann');
        const { status, body } = toErrorResponse(error, 'nn');
        expect({ status, code: body.errorCode }).toEqual({ status: 500, code: 'hvl:duplicate-failed' });
        expect(body.message).toBe(t('learningDesign.error.duplicateFailed', {}, 'nn'));
        // Assert: the row the save created is gone with its files, nothing was recorded, the source is intact
        const [copyId = ''] = removed.mock.calls.map(([id]) => String(id));
        expect(removed).toHaveBeenCalledTimes(1);
        expect(await bench.tb.db.h5PContent.count({ where: { id: copyId } })).toBe(0);
        expect(await bench.tb.db.h5PContentFile.count({ where: { contentId: copyId } })).toBe(0);
        expect(await bench.newCopierRows(before)).toEqual([]);
        expect(await bench.duplicatedEvents(copyId)).toEqual([]);
        expect(await bench.filesOf(sourceId)).toEqual(sourceFiles);
      },
      60_000,
    );

    it('[PROD-007] a refusal the editor raises before writing anything is passed on unchanged', async () => {
      // Arrange
      const sourceId = await bench.importExample('H5P.ImageHotspots', true);
      const refusal = new H5pError('hvl:sub-content-not-allowed', { library: 'H5P.DragQuestion' }, 403);
      vi.spyOn(bench.tb.runtime.editor, 'saveOrUpdateContent').mockRejectedValueOnce(refusal);
      const removed = vi.spyOn(bench.tb.runtime.editor.contentStorage, 'deleteContent');
      // Act
      const error = await bench.duplicator.duplicate(sourceId, bench.copier.actor).catch((e: unknown) => e);
      // Assert
      expect(error).toBe(refusal);
      expect(removed).not.toHaveBeenCalled();
    }, 60_000);

    it('[PROD-007] a copy whose save failed and could not remove it is removed by the duplicator', async () => {
      // Arrange: a file cannot be stored, and the save's own removal meets a storage and a database that do not answer
      const sourceId = await bench.importExample('H5P.ImageHotspots', true);
      const before = await bench.copierActivityIds();
      const { contentStorage } = bench.tb.runtime.editor;
      const down = () => new Error('no answer');
      vi.spyOn(contentStorage, 'addFile').mockRejectedValueOnce(down());
      const removed = vi.spyOn(contentStorage, 'deleteContent').mockRejectedValueOnce(down());
      const rowAlone = vi.spyOn(bench.tb.db.h5PContent, 'deleteMany').mockRejectedValueOnce(down());
      // Act
      const error = await bench.duplicator.duplicate(sourceId, bench.copier.actor).catch((e: unknown) => e);
      // Assert: the save tried first, then the duplicator, for the same copy
      expect(error).toMatchObject({ status: 500, errorCode: 'hvl:duplicate-failed' });
      expect(rowAlone).toHaveBeenCalledTimes(1);
      expect(removed).toHaveBeenCalledTimes(2);
      expect(new Set(removed.mock.calls.map(([id]) => id)).size).toBe(1);
      expect(await bench.newCopierRows(before)).toEqual([]);
    }, 60_000);

    it('[PROD-007] [SEC-005] a refusal while the files are copied is passed on, and the copy is removed once', async () => {
      // Arrange
      const sourceId = await bench.importExample('H5P.ImageHotspots', true);
      const before = await bench.copierActivityIds();
      const { contentStorage } = bench.tb.runtime.editor;
      const refusal = activityFilesOverLimit();
      vi.spyOn(contentStorage, 'addFile').mockRejectedValueOnce(refusal);
      const removed = vi.spyOn(contentStorage, 'deleteContent');
      // Act
      const error = await bench.duplicator.duplicate(sourceId, bench.copier.actor).catch((e: unknown) => e);
      // Assert
      expect(error).toBe(refusal);
      expect(removed).toHaveBeenCalledTimes(1);
      expect(await bench.newCopierRows(before)).toEqual([]);
    }, 60_000);
  });
});
