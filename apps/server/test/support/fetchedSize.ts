/**
 * fetchedSize — a database client that adds up how much its answers hold, so a test can show that a query brings back
 * only the settings it needs, not whole activities.
 *
 * Why: an activity can hold megabytes of text, and the Canvas picker asks about up to 200 of them (LTI-012, D-205).
 * Spec: LTI-012
 * Invariants: every answer of a model's `findMany` and of the client's own methods (`$queryRaw`) is counted, as the
 *   length of its JSON text; the answers themselves are handed on unchanged.
 * Collaborators: ../../src/infra/prismaClient.ts.
 * Tests: ../lti/deepLinking/noScoreNotice.int.test.ts, ../lti/deepLinking/noScoreColumns.int.test.ts
 */
import type { Database } from '../../src/infra/prismaClient.js';

/**
 * Wraps a database client.
 * @param db - The client.
 * @returns The wrapped client, and `size()`: how many characters its answers held so far.
 */
export function countingDatabase(db: Database): { db: Database; size: () => number } {
  let fetched = 0;
  const record = <T>(answer: T): T => ((fetched += JSON.stringify(answer ?? null).length), answer);
  const counting = new Proxy(db, {
    get: (target, key) => {
      const value = Reflect.get(target, key) as unknown;
      if (key === 'h5PContent')
        return { findMany: async (args: object) => record(await target.h5PContent.findMany(args as never)) };
      if (typeof value !== 'function') return value;
      return async (...args: unknown[]) =>
        record(await (value as (...a: unknown[]) => unknown).apply(target, args));
    },
  }) as Database;
  return { db: counting, size: () => fetched };
}
