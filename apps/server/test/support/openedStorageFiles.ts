/**
 * openedStorageFiles — records every file stream the content storage and the library manager open, and tells how much
 * of the storage client is in use.
 *
 * Why: a download that leaves something open shows it only later, when another reader is kept waiting. The tests ask
 *      the storages and the storage client's own agent instead, so they see each stream and each connection that is
 *      still held. The two are counted apart: the stream of a stored file holds a connection only while a part of the
 *      file is on its way, so an open stream need not hold one.
 * Spec: H5P-006, NFR-002
 * Invariants:
 *   - The storages are the real ones. The recorder only notes a stream it hands on; it never listens for the
 *     stream's error, because a listener here would hide an error nobody else handles.
 *   - The number of connections is read from the storage client, never written down.
 * Collaborators: ./packageDownloads.ts, ../../src/h5p/storage/S3TemporaryFileStorage.ts (holds the shared client).
 * Tests: used by apps/server/test/http/packageDownload*.int.test.ts,
 *   apps/server/test/http/abandonedDownloads.int.test.ts, apps/server/test/http/stoppedReaders.int.test.ts,
 *   apps/server/test/http/largeFileSaves.int.test.ts and apps/server/test/http/pausedMedia.browser.int.test.ts
 */
import { once } from 'node:events';
import type { ReadStream } from 'node:fs';
import type { Agent } from 'node:http';
import { dirname } from 'node:path';
import type { Readable } from 'node:stream';
import { LibraryName, type H5PEditor } from '@lumieducation/h5p-server';
import { S3TemporaryFileStorage } from '../../src/h5p/storage/S3TemporaryFileStorage.js';

/** What the tests read of the storage client's request handler; the SDK's own type leaves it out. */
interface AgentHolder {
  httpHandlerConfigs(): { readonly httpAgent?: Agent; readonly httpsAgent?: Agent };
}

/** A storage or manager that opens files. */
interface FileOpener {
  getFileStream(...args: unknown[]): Promise<Readable>;
}

/** The streams the storages have opened since the last `forget`. */
export interface OpenedStorageFiles {
  /** Every stream, in the order it was opened. */
  readonly streams: readonly Readable[];
  /** How many of them are open now. */
  openNow(): number;
  /** The largest number of them that were open at one time. */
  mostAtOnce(): number;
  /** Destroys every stream, also those a failed test left open. */
  destroyAll(): void;
  /** Starts the counting anew. */
  forget(): void;
}

/** The agent of the client all storage classes of `editor` share; it exists once the client has sent a request. */
function storageAgent(editor: H5PEditor): Agent {
  const storage = editor.temporaryStorage;
  if (!(storage instanceof S3TemporaryFileStorage)) throw new Error('the uploads are not in the S3 storage');
  // WHY: the client is private to the storage classes, which share one; its request handler makes the agent for plain
  // HTTP with the first request, and keeps the HTTPS one from the start.
  const handler = storage['s3'].config.requestHandler as unknown as AgentHolder;
  const { httpAgent, httpsAgent } = handler.httpHandlerConfigs();
  const agent = httpAgent ?? httpsAgent;
  if (!agent) throw new Error('the storage client has not sent a request yet');
  return agent;
}

/**
 * How many connections the storage client keeps to the storage at most.
 * @param editor - The editor whose storages share the client.
 * @returns The number, read from the client itself.
 */
export function storageConnections(editor: H5PEditor): number {
  const connections = storageAgent(editor).maxSockets;
  if (!Number.isInteger(connections))
    throw new Error('the storage client has no fixed number of connections');
  return connections;
}

/**
 * How many of the storage client's connections carry a request or an unread answer now.
 * @param editor - The editor whose storages share the client.
 * @returns The number; idle connections do not count.
 */
export const storageConnectionsInUse = (editor: H5PEditor): number =>
  Object.values(storageAgent(editor).sockets).flat().length;

/**
 * The folder of a test bed's installed library, for a test that puts a file of its own there. The library storage
 * remembers a library's list of files, so a new file must be there before the library's first use.
 * @param editor - The editor whose library storage is on the disk.
 * @param machineName - The library, in version 1.0.
 * @returns The absolute path of the library's folder.
 */
export async function folderOfLibrary(editor: H5PEditor, machineName: string): Promise<string> {
  const library = new LibraryName(machineName, 1, 0);
  const file = (await editor.libraryManager.getFileStream(library, 'library.json')) as ReadStream;
  await once(file.destroy(), 'close');
  return dirname(String(file.path));
}

/**
 * Records the streams that the editor's content storage and library manager open from now on.
 * @param editor - The editor; its two objects keep the recording method for the rest of their life.
 * @returns The record.
 */
export function recordOpenedFiles(editor: H5PEditor): OpenedStorageFiles {
  let streams: Readable[] = [];
  let most = 0;
  const openNow = (): number => streams.filter((stream) => !stream.closed).length;
  for (const storage of [editor.contentStorage, editor.libraryManager] as unknown as FileOpener[]) {
    const open = storage.getFileStream.bind(storage);
    storage.getFileStream = async (...args) => {
      const stream = await open(...args);
      streams.push(stream);
      most = Math.max(most, openNow());
      return stream;
    };
  }
  return {
    get streams() {
      return streams;
    },
    openNow,
    mostAtOnce: () => most,
    destroyAll: () => streams.forEach((stream) => stream.on('error', () => undefined).destroy()),
    forget: () => {
      streams = [];
      most = 0;
    },
  };
}
