/**
 * stayingReader — a reader who takes the first bytes of an answer and stays: they take nothing more, or take the rest
 * slowly, until the test lets them go on or leave.
 *
 * Why: a browser that has paused a video, and a reader on a slow line, leave an answer waiting for as long as the page
 *      is open. What the server holds meanwhile shows only with a reader who does the same.
 * Spec: NFR-002, H5P-004
 * Invariants:
 *   - Each reader has a connection of their own and stays connected until `leave` or the end of the answer.
 *   - A reader who has stopped takes nothing at all, so only the operating system's own buffers fill.
 *   - A cut answer is a result, never an error.
 * Collaborators: none.
 * Tests: used by apps/server/test/http/stoppedReaders.int.test.ts,
 *   apps/server/test/http/storedFileChanged.int.test.ts and apps/server/test/http/storedFileBroken.int.test.ts
 */
import { once } from 'node:events';
import { request, type IncomingMessage } from 'node:http';

/** How the reader goes on after the first bytes. */
export type Pace = 'stops' | 'is slow';

/** What a reader has got when their answer is over. */
export interface TakenAnswer {
  readonly status: number | undefined;
  readonly body: Buffer;
  /** False when the answer was cut. */
  readonly whole: boolean;
}

/** One reader. */
export interface StayingReader {
  /** Whether they have the first bytes of the answer. */
  hasBytes(): boolean;
  /** Whether they are connected and the answer is not over. */
  stays(): boolean;
  /** Takes all that is left, as fast as it comes, until the answer is over or cut. */
  takeRest(): Promise<TakenAnswer>;
  /** Ends their connection. */
  leave(): void;
}

/** The pause of a slow reader after each part they take, in milliseconds: a piece of a file lasts them seconds. */
const SLOW_PAUSE = 400;

/**
 * Sends a request and takes the answer's first bytes.
 * @param url - The whole address asked for.
 * @param headers - The request's headers.
 * @param pace - What the reader does after the first bytes.
 * @returns The reader, at once; `hasBytes` tells when the answer has begun.
 * @spec NFR-002
 */
export function stayingReader(
  url: string,
  headers: Record<string, string> = {},
  pace: Pace = 'stops',
): StayingReader {
  const chunks: Buffer[] = [];
  let hurries = false;
  let over = false;
  let pause: NodeJS.Timeout | undefined;
  const asked = request(url, { headers, agent: false });
  const answered = once(asked, 'response') as Promise<[IncomingMessage]>;
  // WHY: a reader who leaves, or whose answer is cut, gets a connection error that no test asks about.
  answered.catch(() => undefined);
  asked.on('error', () => undefined).once('close', () => (over = true));
  asked.once('response', (answer: IncomingMessage) => {
    answer.on('error', () => undefined).once('close', () => (over = true));
    answer.on('data', (chunk: Buffer) => {
      chunks.push(chunk);
      if (hurries) return;
      answer.pause();
      if (pace === 'is slow') pause = setTimeout(() => answer.resume(), SLOW_PAUSE);
    });
  });
  asked.end();
  return {
    hasBytes: () => chunks.length > 0,
    stays: () => !over,
    takeRest: async () => {
      const [answer] = await answered;
      hurries = true;
      clearTimeout(pause);
      // WHY: not `once` of node:events, which rejects with the error of a cut answer before its close.
      const closed = new Promise<void>((resolve) => {
        if (answer.closed) resolve();
        else answer.once('close', resolve);
      });
      answer.resume();
      await closed;
      return { status: answer.statusCode, body: Buffer.concat(chunks), whole: answer.complete };
    },
    leave: () => {
      clearTimeout(pause);
      asked.destroy();
    },
  };
}
