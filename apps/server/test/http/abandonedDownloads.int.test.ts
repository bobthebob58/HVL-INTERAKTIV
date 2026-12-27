/**
 * Integration tests for readers who leave before a file is sent, through the whole app and the real storage: the
 * file's stream is closed on every address that sends files, and later readers are still served.
 *
 * Spec: H5P-004, NFR-002
 */
import { once } from 'node:events';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import {
  FILE_BYTES,
  LIBRARY_FILE,
  openLeavingReaders,
  type LeavingReaders,
  type Mount,
} from '../support/leavingReaders.js';
import { storageConnections } from '../support/openedStorageFiles.js';
import { canListOpenFiles, expectNoOpenFiles } from '../support/openFiles.js';
import { describeWithServices } from '../support/services.js';

describeWithServices('files whose reader has left', () => {
  let readers: LeavingReaders;
  beforeAll(async () => {
    readers = await openLeavingReaders();
  }, 60_000);
  afterEach(() => readers?.releaseStreams());
  afterAll(() => readers?.close());

  it('[NFR-002] a file is still served after more early departures than the storage client has connections', async () => {
    // Arrange
    // WHY: this file is one piece, which gives its connection back as soon as it is fetched, whether or not its stream
    // is closed. So this test shows that later readers are served after many departures; the cases below show that
    // each stream is closed.
    const path = readers.pathOf('/h5p/files');
    const connections = storageConnections(readers.tb.runtime.editor);
    for (let count = 0; count <= connections; count += 1) await readers.leaveEarly(path);
    // Act
    const answer = readers.read(path);
    // Assert
    await expect(answer).resolves.toEqual([200, FILE_BYTES]);
  }, 20_000);

  it.each<[string, Mount, Record<string, string>, string]>([
    ['the player’s file', '/h5p/files', {}, 'GET'],
    ['a range of the player’s file', '/h5p/files', { Range: 'bytes=1-' }, 'GET'],
    ['the player’s file (HEAD)', '/h5p/files', {}, 'HEAD'],
    ['the editor’s file', '/h5p/editor-files', {}, 'GET'],
    ['a fresh upload', '/h5p/uploads', {}, 'GET'],
  ])('[H5P-004] %s is closed when its reader leaves early', async (_file, mount, headers, method) => {
    // Act
    const { stream } = await readers.leaveEarly(readers.pathOf(mount), headers, method);
    // Assert
    const source = await stream;
    await expect.poll(() => source.destroyed, { timeout: 5000 }).toBe(true);
  });

  it.runIf(canListOpenFiles)(
    '[H5P-004] a library file is closed when its reader leaves early',
    async () => {
      const { stream } = await readers.leaveEarly(LIBRARY_FILE);
      await once(await stream, 'open');
      await expectNoOpenFiles(readers.tb.env.H5P_LIBRARY_DIR);
    },
    10_000,
  );
});
