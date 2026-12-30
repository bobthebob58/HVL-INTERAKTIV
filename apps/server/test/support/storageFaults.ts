/**
 * storageFaults — lets the server's own storage client meet a fault at one kind of request for one file.
 *
 * Why: a save asks the storage for each file several times, and what the author is told depends on which of these
 *      requests fails. The storage emulator cannot be asked to fail, so the client is asked instead.
 * Spec: H5P-004, NFR-002
 * Invariants:
 *   - Only the requests that `at` names are answered differently; every other one reaches the emulator unchanged.
 *   - A fault stays until `heal`, as an outage does. A fault that goes away by itself would be hidden by a second try.
 *   - The error that `refused` gives carries the file's key, as the storage's own errors do, so a test can show that the
 *     key does not reach the log.
 * Collaborators: ../../src/h5p/storage/S3TemporaryFileStorage.ts (holds the client all storage classes share).
 * Tests: used by apps/server/test/http/saveStorageFaults*.int.test.ts, apps/server/test/http/saveLastWrite.int.test.ts,
 *   apps/server/test/http/saveWhileLearnersAnswer.int.test.ts, apps/server/test/http/saveLostAnswer.int.test.ts,
 *   apps/server/test/content/saveLeaseWhileCopying.int.test.ts,
 *   apps/server/test/h5p/storage/newActivityRemoval.int.test.ts and
 *   apps/server/test/h5p/editorFailedSave.browser.int.test.ts
 */
import { Readable } from 'node:stream';
import type { H5PEditor } from '@lumieducation/h5p-server';
import { vi } from 'vitest';
import { S3TemporaryFileStorage } from '../../src/h5p/storage/S3TemporaryFileStorage.js';

/** One request of the storage client. */
export interface StorageRequest {
  /** The request's name in the client, without «Command», e.g. `GetObject`. */
  readonly name: string;
  /** The object it asks about; empty for a request about many. */
  readonly key: string;
}

/** Answers a request; `pass` sends it to the emulator. */
type Answer = (pass: () => Promise<unknown>, request: StorageRequest) => Promise<unknown>;

/** The faults of one storage client. */
export interface StorageFaults {
  /** Answers the matching requests with `answer` until `heal`; returns how many it has answered. */
  at(matches: (request: StorageRequest) => boolean, answer: Answer): () => number;
  /** Lets every request reach the emulator again. */
  heal(): void;
}

/** An answer: the storage refuses the request with its own fault. */
export const refused: Answer = (_pass, { key }) =>
  Promise.reject(Object.assign(new Error(`could not serve ${key}`), { name: 'InternalError', Key: key }));

/** An answer: the storage has no such file. */
export const gone: Answer = () =>
  Promise.reject(
    Object.assign(new Error('no such file'), { name: 'NoSuchKey', $metadata: { httpStatusCode: 404 } }),
  );

/** An answer: the headers of a file arrive and its bytes break off. */
export const breaksOff: Answer = async (pass) => {
  const answer = (await pass()) as { Body: Readable };
  answer.Body.on('error', () => undefined).destroy();
  const cut = Object.assign(new Error('the connection was dropped'), { code: 'ECONNRESET' });
  const Body = new Readable({
    read() {
      this.destroy(cut);
    },
  });
  return { ...answer, Body };
};

/**
 * Names the requests of one kind for one file.
 * @param name - The request's name, e.g. `PutObject`.
 * @param file - The end of the object's key, e.g. the file's name inside its activity.
 * @returns The rule for `at`.
 */
export const requestFor =
  (name: string, file: string) =>
  (request: StorageRequest): boolean =>
    request.name === name && request.key.endsWith(file);

/**
 * Prepares the faults of an editor's storage client. Call `heal` after every test.
 * @param editor - The editor whose storage classes share the client.
 * @returns The faults.
 */
export function storageFaults(editor: Pick<H5PEditor, 'temporaryStorage'>): StorageFaults {
  const uploads = editor.temporaryStorage;
  if (!(uploads instanceof S3TemporaryFileStorage)) throw new Error('the uploads are not in the S3 storage');
  // WHY: the client is private to the storage classes, which share one.
  const client = uploads['s3'] as unknown as { send(...args: unknown[]): Promise<unknown> };
  const send = client.send.bind(client);
  return {
    at: (matches, answer) => {
      let times = 0;
      vi.spyOn(client, 'send').mockImplementation((...args) => {
        const command = args[0] as { readonly input: { readonly Key?: string } };
        const name = (command.constructor as { readonly name: string }).name.replace(/Command$/, '');
        const request = { name, key: command.input.Key ?? '' };
        if (!matches(request)) return send(...args);
        times += 1;
        return answer(() => send(...args), request);
      });
      return () => times;
    },
    heal: () => void (client.send = send),
  };
}
