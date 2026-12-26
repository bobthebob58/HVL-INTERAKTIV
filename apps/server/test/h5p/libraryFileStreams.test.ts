/**
 * Unit tests for the streams of library files the editor answers: one that fails with nobody listening raises no
 * unhandled error, a reader still gets the error, and the library storage's own streams are left as they are.
 *
 * Spec: H5P-004, NFR-002
 */
import { once } from 'node:events';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Readable } from 'node:stream';
import { text } from 'node:stream/consumers';
import { H5PEditor, LibraryManager, LibraryName, type ILibraryStorage } from '@lumieducation/h5p-server';
import { describe, expect, it } from 'vitest';
import { listenToLibraryFileStreams } from '../../src/h5p/libraryFileStreams.js';
import { createLibraryStorage } from '../../src/h5p/storage/libraryStorageFactory.js';

const LIBRARY = new LibraryName('H5P.Any', 1, 2);

/** What a test gets: the real storage of one library folder, and an editor over it with the function applied. */
interface LibraryFiles {
  readonly storage: ILibraryStorage;
  readonly editor: Pick<H5PEditor, 'getLibraryFileStream' | 'libraryManager'>;
}

/** Gives `use` a library with `any.js`, which can be read, and `blocked.js`, which is there but cannot be opened. */
async function withLibraryFiles<T>(use: (files: LibraryFiles) => Promise<T>): Promise<T> {
  const dir = mkdtempSync(join(tmpdir(), 'h5p-libs-'));
  const folder = join(dir, 'libraries', 'H5P.Any-1.2');
  mkdirSync(folder, { recursive: true });
  writeFileSync(join(folder, 'any.js'), 'any');
  // WHY: the operating system refuses to open a socket's path as a file, for every user, while the check that the
  // file exists passes; a file without read permission would open for root.
  const socket = createServer();
  try {
    await once(socket.listen(join(folder, 'blocked.js')), 'listening');
    const storage = createLibraryStorage(join(dir, 'libraries'));
    // WHY: Lumi's own method on an object that holds only the library manager, which is all the method uses.
    const editor = Object.assign(Object.create(H5PEditor.prototype) as H5PEditor, {
      libraryManager: new LibraryManager(storage),
    });
    listenToLibraryFileStreams(editor);
    return await use({ storage, editor });
  } finally {
    await new Promise((resolve) => socket.close(resolve));
    rmSync(dir, { recursive: true, force: true });
  }
}

/** Opens a stream, listens only for its close, and returns the errors nothing handled until it was over. */
async function unhandledWithoutReader(open: () => Promise<Readable>): Promise<string[]> {
  const unhandled: string[] = [];
  const others = process.listeners('uncaughtException');
  let settle = (): void => undefined;
  const over = new Promise<void>((resolve) => (settle = resolve));
  const collect = (error: Error) => {
    unhandled.push(error.message);
    settle();
  };
  // WHY: Vitest reports an unhandled error as an error of the run, not of the test, so the test listens itself.
  process.removeAllListeners('uncaughtException').on('uncaughtException', collect);
  try {
    // WHY: not `events.once`, which would listen for the error as well.
    (await open()).once('close', settle);
    await over;
  } finally {
    process.off('uncaughtException', collect);
    others.forEach((listener) => process.on('uncaughtException', listener));
  }
  return unhandled;
}

describe('[NFR-002] listenToLibraryFileStreams', () => {
  it('[NFR-002] a library file that cannot be opened raises no unhandled error when nobody reads its stream', async () => {
    const unhandled = await withLibraryFiles(({ editor }) =>
      unhandledWithoutReader(() => editor.getLibraryFileStream(LIBRARY, 'blocked.js')),
    );
    expect(unhandled).toEqual([]);
  });

  it('[NFR-002] a reader of a library file that cannot be opened gets the error', async () => {
    const reading = withLibraryFiles(async ({ editor }) =>
      text(await editor.getLibraryFileStream(LIBRARY, 'blocked.js')),
    );
    await expect(reading).rejects.toMatchObject({ syscall: 'open' });
  });

  it('[NFR-002] only the editor’s own streams get a listener, not those of the storage or the library manager', async () => {
    // Act
    const listeners = await withLibraryFiles(async ({ storage, editor }) => {
      const streams = [
        await storage.getFileStream(LIBRARY, 'any.js'),
        await editor.libraryManager.getFileStream(LIBRARY, 'any.js'),
        await editor.getLibraryFileStream(LIBRARY, 'any.js'),
      ];
      const counts = streams.map((stream) => stream.listenerCount('error'));
      await Promise.all(streams.map((stream) => once(stream.destroy(), 'close')));
      return counts;
    });
    // Assert
    expect(listeners).toEqual([0, 0, 1]);
  });
});
