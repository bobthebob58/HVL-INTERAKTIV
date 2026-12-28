/**
 * errorLines — writes an error through the application logger and reads the line back, for tests of what an error
 * leaves in the log.
 *
 * Why: an error can hold the name of an author's file in any of its fields, spelled as it is, percent-encoded or
 *      even one letter to a field. A test therefore reads the whole line, and compares the exact set of fields.
 * Spec: DATA-009, NFR-006
 * Invariants:
 *   - The line is what `createLogger` wrote; nothing is taken out or added before a test sees it.
 *   - `NAME` holds a blank, so its percent-encoded form differs from the name itself.
 * Collaborators: ./capturedLogger.ts, ../../src/logging/errorSummary.ts (what the line holds of an error).
 * Tests: used by the errorSummary*.test.ts files in apps/server/test/logging/
 */
import type { Logger } from 'pino';
import { expect } from 'vitest';
import { capturedLogger } from './capturedLogger.js';

/** A made-up name such as an author can give a file. */
export const NAME = 'Kari Nordmann';

/** One log line, as text and parsed. */
export interface WrittenLine {
  readonly text: string;
  readonly fields: Record<string, unknown>;
  /** The `err` field. */
  readonly err: Record<string, unknown>;
}

/**
 * Runs one log call.
 * @param write - Makes exactly one call on the logger.
 * @returns The line it wrote.
 * @spec DATA-009
 */
export function lineFrom(write: (logger: Logger) => void): WrittenLine {
  const { logger, lines } = capturedLogger();
  write(logger);
  expect(lines).toHaveLength(1);
  const text = lines[0] ?? '';
  const fields = JSON.parse(text) as Record<string, unknown>;
  return { text, fields, err: fields.err as Record<string, unknown> };
}

/**
 * Writes something thrown as `err`, with a message, as the server's callers do.
 * @param thrown - What was thrown.
 * @returns The line.
 * @spec DATA-009
 */
export const errorLineFor = (thrown: unknown): WrittenLine =>
  lineFrom((logger) => logger.error({ err: thrown }, 'request failed'));

/**
 * Checks that a line holds `NAME` neither as it is nor percent-encoded, and no part of it.
 * @param line - The line.
 * @spec DATA-009
 */
export function expectNoName({ text }: WrittenLine): void {
  for (const form of [NAME, encodeURIComponent(NAME), ...NAME.split(' ')]) expect(text).not.toContain(form);
}

/**
 * Catches what a call throws or rejects with.
 * @param run - The call.
 * @returns What was thrown.
 * @throws Error when nothing was.
 */
export async function thrownBy(run: () => unknown): Promise<unknown> {
  try {
    await run();
  } catch (error) {
    return error;
  }
  throw new Error('nothing was thrown');
}
