/**
 * answerBodies — shows a test the body of every answer a storage client gets, as the reading code gets it.
 *
 * Why: whether an answer was read or turned down unread, and whether it is still kept, shows only on the body
 *      itself. The storage cannot tell: the operating system takes megabytes of an answer nobody reads.
 * Spec: H5P-004, NFR-002
 * Invariants:
 *   - It changes no answer and keeps no body; what the test keeps is the test's choice.
 *   - An answer that is an error has no body and is not shown.
 * Collaborators: ./standInFileStorage.ts (the client the tests watch).
 * Tests: used by apps/server/test/h5p/storage/storedFileFaults.test.ts and
 *   apps/server/test/h5p/storage/storedFileMemory.test.ts
 */
import type { Readable } from 'node:stream';
import type { S3Client } from '@aws-sdk/client-s3';

/**
 * Calls a function with the body of every later answer, before the code that asked gets it.
 * @param s3 - The client to watch, for as long as it lives.
 * @param see - Gets each body, in the order of the answers.
 */
export function watchAnswerBodies(s3: S3Client, see: (body: Readable) => void): void {
  s3.middlewareStack.add(
    (next) => async (args) => {
      const result = await next(args);
      const { Body } = result.output as { Body?: Readable };
      if (Body) see(Body);
      return result;
    },
    { step: 'initialize', name: 'watchAnswerBodies' },
  );
}
