/**
 * Integration tests for a file that fails while an activity is downloaded as a package, on the real routes and
 * storages: that download alone ends, the server goes on, and the log has one error for it, which says why and names no
 * file.
 *
 * Spec: H5P-006, NFR-002, NFR-006, DATA-009
 */
import { randomBytes, randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { readFileSync, rmSync, writeFileSync, type ReadStream } from 'node:fs';
import type { IncomingMessage } from 'node:http';
import { createServer } from 'node:net';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { H5pError, type ILibraryName } from '@lumieducation/h5p-server';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { folderOfLibrary } from '../support/openedStorageFiles.js';
import { openPackageDownloads, type PackageDownloads } from '../support/packageDownloads.js';
import { describeWithServices } from '../support/services.js';
import { collectingUnhandled } from '../support/unhandledErrors.js';

const CHUNK = 64 * 1024;
const DROPPED = Object.assign(new Error('the storage dropped the connection'), { code: 'ECONNRESET' });
/** What the reader and the log see of a download that fails on the way: a cut answer, and one line that says why. */
const cutWith = (reason: string) => ({
  status: 200,
  whole: false,
  log: { aborted: true, errors: ['h5p request failed'] },
  faults: [expect.objectContaining({ type: 'PackageFailedError', reason })],
});

describeWithServices('a file that fails during a package download', () => {
  let downloads: PackageDownloads;
  beforeAll(async () => {
    downloads = await openPackageDownloads();
  }, 60_000);
  afterEach(async () => {
    vi.restoreAllMocks();
    await downloads.letGo();
  });
  afterAll(() => downloads?.close());

  /** Downloads the package until it is over, and tells what the reader and the log saw. */
  const downloadOf = (id: string, requestId: string = randomUUID(), onFirstBytes = (): void => undefined) =>
    collectingUnhandled(async () => {
      const reader = downloads.ask(`/h5p/download/${id}`, { requestId });
      void once(reader, 'response').then(
        ([answer]) => (answer as IncomingMessage).once('data', onFirstBytes),
        () => undefined,
      );
      const { status, whole } = await downloads.readAll(reader);
      const log = await downloads.logged(requestId);
      return { status, whole, log, faults: downloads.errorsOf(requestId).map(({ err }) => err) };
    });
  /** The error lines of a download, as text, name none of these: the activity, its owner, a file. */
  const expectNotNamed = (requestId: string, id: string, file: string): void => {
    const lines = JSON.stringify(downloads.errorsOf(requestId));
    for (const name of [id, downloads.owner.actor.accountId, file]) expect(lines).not.toContain(name);
  };
  const isServed = async (id: string) =>
    (await downloads.readAll(downloads.ask(`/h5p/params/${id}`))).status === 200;

  it('[NFR-002] [NFR-006] a library file that cannot be opened ends the download alone, with one error in the log', async () => {
    // Arrange: a socket in the file's place, which the operating system refuses to open as a file for every user
    const id = await downloads.activityWithFiles(1, CHUNK, 'H5P.Column 1.0');
    const requestId = randomUUID();
    const blocked = join(await folderOfLibrary(downloads.tb.runtime.editor, 'H5P.Column'), 'js/main.js');
    rmSync(blocked);
    const socket = createServer();
    await once(socket.listen(blocked), 'listening');
    // Act
    const { unhandled, result } = await downloadOf(id, requestId).finally(() => socket.close());
    // Assert
    expect(unhandled).toEqual([]);
    expect(result.log.errors).toEqual(['h5p request failed']);
    expect(result.faults).toEqual([expect.objectContaining({ reason: 'ENXIO' })]);
    expectNotNamed(requestId, id, 'js/main.js');
    expect(result.status === 200 && result.whole).toBe(false);
    expect(await isServed(id)).toBe(true);
    await downloads.expectNothingHeld();
  });

  it.each([
    ['fails', DROPPED, 'ECONNRESET'],
    ['closes early without an error', undefined, 'ERR_STREAM_PREMATURE_CLOSE'],
  ])(
    '[NFR-002] [NFR-006] a stored file whose stream %s cuts the download, with one error in the log',
    async (_how, fault, reason) => {
      // Arrange: the stream gives some bytes and breaks off once the reader has the package's first bytes
      const id = await downloads.activityWithFiles(2, CHUNK);
      const { promise: started, resolve: firstBytes } = Promise.withResolvers<void>();
      let given = false;
      const breaking = new Readable({
        read() {
          if (!given) this.push(randomBytes(CHUNK));
          else void started.then(() => this.destroy(fault));
          given = true;
        },
      });
      const storage = downloads.tb.runtime.editor.contentStorage;
      vi.spyOn(storage, 'getFileStream').mockResolvedValueOnce(breaking);
      // Act
      const { unhandled, result } = await downloadOf(id, randomUUID(), firstBytes);
      // Assert
      expect(unhandled).toEqual([]);
      expect(result).toEqual(cutWith(reason));
      expect(await isServed(id)).toBe(true);
      await downloads.expectNothingHeld();
    },
  );

  it('[NFR-002] [NFR-006] a stored file that is missing ends the download, with one error in the log', async () => {
    // Arrange: two files are there, too large to wait in memory, and the third is not
    const id = await downloads.activityWithFiles(3, 1024 * 1024);
    const storage = downloads.tb.runtime.editor.contentStorage;
    const open = storage.getFileStream.bind(storage);
    vi.spyOn(storage, 'getFileStream')
      .mockImplementationOnce(open)
      .mockImplementationOnce(open)
      .mockRejectedValueOnce(Object.assign(new Error('no such file in the storage'), { name: 'NoSuchKey' }));
    // Act
    const { unhandled, result } = await downloadOf(id);
    // Assert
    expect(unhandled).toEqual([]);
    expect(result).toEqual(cutWith('NoSuchKey'));
    await downloads.expectNothingHeld();
  });

  it('[NFR-002] [NFR-006] a library file that is gone when its turn comes cuts the download, with one error in the log', async () => {
    // Arrange: a file of the activity comes first, so the reader has bytes before the library's turn
    const id = await downloads.activityWithFiles(1, 1024 * 1024);
    const { editor } = downloads.tb.runtime;
    const open = editor.libraryManager.getFileStream.bind(editor.libraryManager);
    let putBack = (): void => undefined;
    let removed = '';
    const requestId = randomUUID();
    vi.spyOn(editor.libraryManager, 'getFileStream').mockImplementationOnce(
      async (library: ILibraryName, name: string) => {
        const file = (await open(library, (removed = name))) as ReadStream;
        await once(file.destroy(), 'close');
        const path = String(file.path);
        const bytes = readFileSync(path);
        putBack = () => writeFileSync(path, bytes);
        rmSync(path);
        return open(library, name);
      },
    );
    // Act
    const { unhandled, result } = await downloadOf(id, requestId).finally(() => putBack());
    // Assert
    expect(unhandled).toEqual([]);
    expect(result).toEqual(cutWith('library-file-missing'));
    expectNotNamed(requestId, id, removed);
    expect(await isServed(id)).toBe(true);
    await downloads.expectNothingHeld();
  });

  it('[NFR-002] [NFR-006] [DATA-009] a stored file its author removed before its turn cuts the download, with one error in the log that does not name it', async () => {
    // Arrange: the second file is removed once the first has been read
    const id = await downloads.activityWithFiles(2, 1024 * 1024);
    const storage = downloads.tb.runtime.editor.contentStorage;
    const open = storage.getFileStream.bind(storage);
    let removed = '';
    vi.spyOn(storage, 'getFileStream')
      .mockImplementationOnce(open)
      .mockImplementationOnce(async (contentId, name, user) => {
        await storage.deleteFile(contentId, (removed = name));
        return open(contentId, name, user);
      });
    const requestId = randomUUID();
    // Act
    const { unhandled, result } = await downloadOf(id, requestId);
    // Assert
    expect(unhandled).toEqual([]);
    expect(result).toEqual(cutWith('content-file-missing'));
    expect(removed).toMatch(/^images\//);
    expectNotNamed(requestId, id, removed);
    expect(await isServed(id)).toBe(true);
    await downloads.expectNothingHeld();
  });

  it('[NFR-006] [DATA-009] a refusal of the exporter after the first bytes cuts the download, with one error in the log', async () => {
    // Arrange: the exporter writes the first bytes and then meets something that is not there
    const id = randomUUID();
    const file = 'images/eit-namn.png';
    const { promise: started, resolve: firstBytes } = Promise.withResolvers<void>();
    vi.spyOn(downloads.tb.runtime.ajax, 'getDownload').mockImplementationOnce(async (_id, _user, output) => {
      output.write(randomBytes(CHUNK));
      await started;
      throw new H5pError('content-file-missing', { file, contentId: id }, 404);
    });
    const requestId = randomUUID();
    // Act
    const { unhandled, result } = await downloadOf(id, requestId, firstBytes);
    // Assert
    expect(unhandled).toEqual([]);
    expect(result).toEqual(cutWith('content-file-missing'));
    expectNotNamed(requestId, id, file);
  });
});
