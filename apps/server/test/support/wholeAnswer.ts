/**
 * wholeAnswer — reads the answer to a Node HTTP request until it is over, and tells whether it came whole.
 *
 * Why: an answer that is cut after its first bytes keeps its status 200, so a test must see where it ended.
 * Spec: H5P-006, NFR-002
 * Invariants: a cut answer is a result, never an error; an answer that never begins rejects with the request's error.
 * Collaborators: none.
 * Tests: used by ./packageDownloads.ts
 */
import { once } from 'node:events';
import type { ClientRequest, IncomingMessage } from 'node:http';

/** An answer as its reader got it; `whole` is false when it was cut. */
export interface ReadAnswer {
  readonly status: number | undefined;
  readonly headers: IncomingMessage['headers'];
  readonly body: Buffer;
  readonly whole: boolean;
}

/**
 * Reads an answer until it is over or cut.
 * @param reader - The request, already sent; its answer has not begun to be read.
 * @returns The answer.
 * @spec NFR-002
 */
export async function readAnswer(reader: ClientRequest): Promise<ReadAnswer> {
  const [answer] = (await once(reader, 'response')) as [IncomingMessage];
  const chunks: Buffer[] = [];
  answer.on('error', () => undefined).on('data', (chunk: Buffer) => chunks.push(chunk));
  await new Promise((resolve) => answer.once('close', resolve));
  const { statusCode: status, headers, complete: whole } = answer;
  return { status, headers, body: Buffer.concat(chunks), whole };
}
