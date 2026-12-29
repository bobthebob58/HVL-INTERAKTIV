/**
 * Integration tests for an ordinary package download on the real routes and storages: the package holds what Lumi's
 * own exporter writes, a file two fields name under a path too long for a package is in it under the name both then use,
 * its files are opened one after the other, and what stops a package before its first bytes is an ordinary error, never
 * a download.
 *
 * Spec: H5P-006, NFR-002, NFR-006
 */
import { randomBytes, randomUUID } from 'node:crypto';
import { PassThrough, type Writable } from 'node:stream';
import { buffer } from 'node:stream/consumers';
import { finished } from 'node:stream/promises';
import { setImmediate as nextTurn } from 'node:timers/promises';
import { PackageExporter } from '@lumieducation/h5p-server';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { asAccountUser } from '../../src/h5p/HvlH5pUser.js';
import { packageEntriesOf, packageJsonOf } from '../support/packageEntries.js';
import { putUpload } from '../support/largeStoredFiles.js';
import { openPackageDownloads, type PackageDownloads } from '../support/packageDownloads.js';
import { describeWithServices } from '../support/services.js';

const FILES = 20;
/** The entries Lumi writes itself, from the database: `content/content.json` and `h5p.json`. */
const WRITTEN_BY_LUMI = 2;
/** One file is being read; the one before it may still be closing. */
const FEW = 3;

describeWithServices('an ordinary package download', () => {
  let downloads: PackageDownloads;
  let id: string;
  beforeAll(async () => {
    downloads = await openPackageDownloads();
    id = await downloads.activityWithFiles(FILES, 512 * 1024);
  }, 60_000);
  afterEach(async () => {
    vi.restoreAllMocks();
    await downloads.letGo();
  });
  afterAll(() => downloads?.close());

  it('[H5P-006] the package is complete: every entry is the one Lumi’s own exporter writes', async () => {
    // Arrange
    const { editor, permissions } = downloads.tb.runtime;
    const options = {
      exportMaxContentPathLength: editor.config.exportMaxContentPathLength,
      permissionSystem: permissions,
    };
    const lumis = new PackageExporter(editor.libraryManager, editor.contentStorage, options);
    const output = new PassThrough();
    const plain = buffer(output);
    await lumis.createPackage(id, output, asAccountUser(downloads.owner.actor));
    const expected = await packageEntriesOf(await plain);
    // Act
    const answer = await downloads.readAll(downloads.ask(`/h5p/download/${id}`));
    // Assert
    expect(answer.headers).toMatchObject({
      'content-type': 'application/zip',
      'content-disposition': `attachment; filename="${id}.h5p"`,
      'x-content-type-options': 'nosniff',
    });
    expect([answer.status, answer.whole]).toEqual([200, true]);
    expect(expected.length).toBeGreaterThan(FILES + WRITTEN_BY_LUMI);
    expect(await packageEntriesOf(answer.body)).toEqual(expected);
  });

  it('[H5P-006] a file two fields name under a path of 255 characters is in the package under the name both use', async () => {
    // Arrange: one picture that the task shows and also has as an attachment
    const { owner, tb } = downloads;
    const [long, bytes] = [`images/${'l'.repeat(244)}.png`, randomBytes(700)];
    await putUpload(tb.runtime.editor, owner.actor.accountId, long, bytes);
    const file = { path: `${long}#tmp`, mime: 'image/png' };
    const params = { question: 'Kva?', answers: ['Ja'], media: file, attachment: file };
    const shared = await tb.activity(owner, { params });
    // Act
    const { body } = await downloads.readAll(downloads.ask(`/h5p/download/${shared}`));
    // Assert
    const { media, attachment } = (await packageJsonOf(body, 'content/content.json')) as Record<
      'media' | 'attachment',
      { path: string }
    >;
    const files = (await packageEntriesOf(body)).filter(({ name }) => name.startsWith('content/images/'));
    expect(long).toHaveLength(255);
    expect(files).toEqual([expect.objectContaining({ name: `content/${media.path}`, size: bytes.length })]);
    expect(attachment.path).toBe(media.path);
    expect(media.path.length).toBeLessThan(255);
  });

  it('[NFR-002] a download opens each file when its turn comes, so only a few are open at one time', async () => {
    // Act
    const { body } = await downloads.readAll(downloads.ask(`/h5p/download/${id}`));
    // Assert: every file came through the two objects the exporter is given, and none was opened ahead
    const { streams, mostAtOnce } = downloads.opened;
    expect(streams).toHaveLength((await packageEntriesOf(body)).length - WRITTEN_BY_LUMI);
    expect(mostAtOnce()).toBeLessThanOrEqual(FEW);
    await downloads.expectNothingHeld();
  });

  it('[H5P-006] the package is sent also when Lumi’s exporter answers only once it is written', async () => {
    // Arrange: the exporter's answer waits for a reader, so a route that waited for it first would never send
    const { ajax } = downloads.tb.runtime;
    const write = ajax.getDownload;
    vi.spyOn(ajax, 'getDownload').mockImplementationOnce(async (contentId, user, output) => {
      const written = finished(output);
      await write(contentId, user, output);
      await written;
    });
    // Act
    const { status, whole } = await downloads.readAll(downloads.ask(`/h5p/download/${id}`));
    // Assert
    expect([status, whole]).toEqual([200, true]);
  });

  it('[H5P-006] a learner, a stranger and an unknown activity get the ordinary JSON error, and no file is opened', async () => {
    // Arrange
    const learner = await downloads.tb.actor('learner');
    const stranger = await downloads.tb.actor('author');
    // Act
    const answers = [
      await downloads.readAll(downloads.ask(`/h5p/download/${id}`, { who: learner })),
      await downloads.readAll(downloads.ask(`/h5p/download/${id}`, { who: stranger })),
      await downloads.readAll(downloads.ask(`/h5p/download/${randomUUID()}`)),
    ];
    // Assert
    expect(answers.map(({ status }) => status)).toEqual([403, 403, 404]);
    for (const { headers, body, whole } of answers) {
      expect(headers['content-type']).toMatch(/^application\/json/);
      expect(headers['content-disposition']).toBeUndefined();
      expect(JSON.parse(body.toString())).toMatchObject({ success: false });
      expect(whole).toBe(true);
    }
    expect(downloads.opened.streams).toEqual([]);
  });

  it('[NFR-006] an activity that cannot be read is answered with the ordinary error, not a download', async () => {
    // Arrange
    const id = await downloads.activityWithFiles(0, 0);
    const storage = downloads.tb.runtime.editor.contentStorage;
    vi.spyOn(storage, 'getParameters').mockRejectedValueOnce(new Error('the database is away'));
    const requestId = randomUUID();
    // Act
    const answer = await downloads.readAll(downloads.ask(`/h5p/download/${id}`, { requestId }));
    // Assert
    expect([answer.status, answer.whole]).toEqual([500, true]);
    expect(answer.headers['content-type']).toMatch(/^application\/json/);
    expect(answer.headers['content-disposition']).toBeUndefined();
    expect((await downloads.logged(requestId)).errors).toEqual(['h5p request failed']);
  });

  it.each([
    ['closed', (output: Writable) => void output.destroy()],
    ['ended', (output: Writable) => void output.end()],
    ['ended while the route waits', async (output: Writable) => void (await nextTurn(), output.end())],
  ])(
    '[NFR-006] a package that is %s without bytes and without an error is answered with the ordinary error',
    async (_how, stop) => {
      // Arrange
      vi.spyOn(downloads.tb.runtime.ajax, 'getDownload').mockImplementationOnce(async (_id, _user, output) =>
        stop(output),
      );
      const requestId = randomUUID();
      // Act
      const answer = await downloads.readAll(downloads.ask(`/h5p/download/${randomUUID()}`, { requestId }));
      // Assert
      expect([answer.status, answer.whole]).toEqual([500, true]);
      expect(answer.headers['content-type']).toMatch(/^application\/json/);
      expect((await downloads.logged(requestId)).errors).toEqual(['h5p request failed']);
    },
  );
});
