/**
 * Integration tests for people who leave a package download, or take nothing of it, on the real routes and storages:
 * nothing the download opened stays open, other readers are still served, and the log calls it no fault.
 *
 * Spec: H5P-006, NFR-002, NFR-006
 */
import { randomBytes, randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { writeFileSync } from 'node:fs';
import type { IncomingMessage } from 'node:http';
import { join } from 'node:path';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { signedPath } from '../support/filesOriginFixtures.js';
import { LARGE_BYTES, putActivityFile } from '../support/largeStoredFiles.js';
import { folderOfLibrary, storageConnections } from '../support/openedStorageFiles.js';
import { BOUND, openPackageDownloads, type PackageDownloads } from '../support/packageDownloads.js';
import { describeWithServices } from '../support/services.js';

/** The size of one stored file, but for the large one that comes first in the package. */
const FILE_BYTES = 1024 * 1024;

describeWithServices('people who leave a package download', () => {
  let downloads: PackageDownloads;
  let id: string;
  let path: string;
  beforeAll(async () => {
    downloads = await openPackageDownloads();
    const { db, runtime } = downloads.tb;
    id = await downloads.activityWithFiles(storageConnections(runtime.editor) + 5, FILE_BYTES);
    // WHY: a stored file stays open only while a part of it is still to be fetched. This one is larger than all that
    // is kept on the way to a reader, so one who stops leaves the package inside it.
    await putActivityFile({ editor: runtime.editor, db }, id, 'images/a-stor.png', randomBytes(LARGE_BYTES));
    path = `/h5p/download/${id}`;
  }, 120_000);
  afterEach(async () => {
    vi.restoreAllMocks();
    await downloads.letGo();
  });
  afterAll(() => downloads?.close());

  /** Asks for the package, takes its first bytes and nothing more. */
  const takeFirstBytes = async (requestId = randomUUID()) => {
    const reader = downloads.ask(path, { requestId });
    const [answer] = (await once(reader, 'response')) as [IncomingMessage];
    await once(
      answer.on('error', () => undefined),
      'data',
    );
    answer.pause();
    return reader;
  };
  const storedFileOpened = () => vi.waitFor(() => expect(downloads.held().streams).toBeGreaterThan(0), BOUND);

  it('[NFR-002] a person who leaves half-way through leaves no stream, library file or storage connection open', async () => {
    // Arrange
    const gone = downloads.nextResponseClosed();
    const reader = await takeFirstBytes();
    await storedFileOpened();
    // Act
    reader.destroy();
    await gone;
    // Assert
    await downloads.expectNothingHeld();
  });

  it.each([
    ['before the route is reached', () => downloads.door, 'pass'],
    ['while the permission is checked', () => downloads.tb.runtime.permissions, 'checkForContent'],
    [
      'just after the permission is checked',
      () => downloads.tb.runtime.editor.contentStorage,
      'getParameters',
    ],
  ])(
    '[NFR-002] [NFR-006] a person who leaves %s leaves nothing open and is no error',
    async (_when, holder, method) => {
      // Arrange
      const requestId = randomUUID();
      // Act
      await downloads.leaveAt(path, holder(), method, requestId);
      // Assert
      expect(await downloads.logged(requestId)).toEqual({ aborted: true, errors: [] });
      await downloads.expectNothingHeld();
    },
  );

  it('[NFR-002] a person who leaves while a library file is opened leaves no library file open', async () => {
    // Arrange: an activity without files of its own, of a content type with files too large to wait in memory
    const { editor } = downloads.tb.runtime;
    const folder = await folderOfLibrary(editor, 'H5P.Column');
    for (const name of ['a.js', 'b.js']) writeFileSync(join(folder, name), randomBytes(FILE_BYTES));
    const plain = await downloads.activityWithFiles(0, 0, 'H5P.Column 1.0');
    downloads.opened.forget();
    // Act
    await downloads.leaveAt(`/h5p/download/${plain}`, editor.libraryManager, 'getFileStream');
    // Assert: the file asked for when the person left was opened, and is closed again
    await vi.waitFor(() => expect(downloads.opened.streams.length).toBeGreaterThan(0), BOUND);
    await downloads.expectNothingHeld();
  });

  it('[NFR-002] another reader gets a stored file while a person takes nothing of a large package', async () => {
    // Arrange: the package has more stored files than the storage client has connections
    const { fileGrants, editor } = downloads.tb.runtime;
    const gone = downloads.nextResponseClosed();
    const slow = await takeFirstBytes();
    const all = storageConnections(editor);
    await storedFileOpened();
    // WHY: the server has done all it does ahead of this reader: the archive is queued, or no connection is free.
    await vi.waitFor(() => {
      const { preparing, connections } = downloads.held();
      expect(preparing === 0 || connections === all).toBe(true);
    }, BOUND);
    // Act
    const other = downloads.readAll(
      downloads.ask(signedPath(fileGrants, '/h5p/files', id, 'images/fil-1.png')),
    );
    // Assert
    const { status, body } = await other;
    expect([status, body.length]).toEqual([200, FILE_BYTES]);
    expect(slow.destroyed).toBe(false);
    slow.destroy();
    await gone;
  });

  it('[NFR-006] a person who leaves half-way through is no error', async () => {
    // Arrange
    const requestId = randomUUID();
    const gone = downloads.nextResponseClosed();
    const reader = await takeFirstBytes(requestId);
    await storedFileOpened();
    // Act
    reader.destroy();
    await gone;
    // Assert
    expect(await downloads.logged(requestId)).toEqual({ aborted: true, errors: [] });
  });
});
