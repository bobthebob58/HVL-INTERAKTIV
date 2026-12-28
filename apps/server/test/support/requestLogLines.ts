/**
 * requestLogLines — finds the lines a server wrote about one request.
 *
 * Why: a server that several requests share writes their lines into one log, and a line can come after the request's
 *      reader has gone. A test that counts errors must count those of its own request alone.
 * Spec: NFR-006
 * Invariants:
 *   - A line belongs to the request whose ID it carries as `requestId`; the request log and the error handlers put it
 *     there.
 *   - The lines are read anew at every call, so a caller can wait for one to arrive.
 * Collaborators: ./capturedLogger.ts (keeps the lines), ../../src/http/requestLog.ts (writes one when an answer is over).
 * Tests: used by ./packageDownloads.ts
 */

/** A line of the log, parsed. */
export type LogLine = Record<string, unknown>;

/** The levels the operations guide asks for an alert on. */
const FAULT_LEVELS = ['error', 'fatal'];

const linesOf = (lines: readonly string[], requestId: string): LogLine[] =>
  lines.map((line) => JSON.parse(line) as LogLine).filter((line) => line.requestId === requestId);

/**
 * The line the request log writes when an answer is over.
 * @param lines - The lines of the log, as pino wrote them.
 * @param requestId - The request's ID.
 * @returns The line, or undefined while the answer is not over.
 * @spec NFR-006
 */
export const answerLineOf = (lines: readonly string[], requestId: string): LogLine | undefined =>
  linesOf(lines, requestId).find(({ msg }) => msg === 'request');

/**
 * The lines about a request that ask for an alert.
 * @param lines - The lines of the log, as pino wrote them.
 * @param requestId - The request's ID.
 * @returns The lines, in the order they were written.
 * @spec NFR-006
 */
export const errorLinesOf = (lines: readonly string[], requestId: string): LogLine[] =>
  linesOf(lines, requestId).filter(({ level }) => FAULT_LEVELS.includes(String(level)));
