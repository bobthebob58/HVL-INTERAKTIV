/**
 * standInRedis — a stand-in for the Redis client whose every `SET` and `EVAL` the test answers itself, at once or
 * later, or never.
 *
 * Why: the library-install lock must behave when Redis answers late, never, or with an error at a chosen moment.
 *      A real Redis cannot be made to do that on demand; a stand-in whose answers the test holds can.
 * Spec: H5P-004
 * Invariants:
 *   - Every command is kept in the order it was sent, with its key, token and options.
 *   - `onSet` and `onEval` decide what a new command gets at once: a value, an `Error` to refuse it with, or
 *     `undefined` to leave it unanswered until the test calls `answer` or `refuse`.
 * Collaborators: ../../../src/infra/redisClient.ts (the type it stands in for).
 * Tests: used by apps/server/test/h5p/storage/redisLeaseLock.test.ts and
 *   apps/server/test/h5p/storage/leaseLockTimers.test.ts
 */
import type { Redis } from '../../../src/infra/redisClient.js';

/** One command the stand-in was sent, and the two ways the test may settle it. */
export interface SentCommand<Answer> {
  readonly key: string;
  /** The token: the value of a `SET`, the first argument of an `EVAL`. */
  readonly token: string;
  /** The options of a `SET`; the script of an `EVAL`. */
  readonly detail: unknown;
  answer(value: Answer): void;
  refuse(error: Error): void;
}

/** The stand-in client and what it was sent. */
export interface StandInRedis {
  readonly client: Pick<Redis, 'set' | 'eval'>;
  readonly sets: SentCommand<string | null>[];
  readonly evals: SentCommand<number>[];
  /** What the n-th `SET` (from 0) gets at once. */
  onSet: (index: number) => string | null | Error | undefined;
  /** What an `EVAL` of this script gets at once. */
  onEval: (script: string) => number | Error | undefined;
  /**
   * The `EVAL` commands that ran one script.
   * @param script - The Lua text.
   */
  ran(script: string): SentCommand<number>[];
}

function send<Answer>(
  list: SentCommand<Answer>[],
  facts: Pick<SentCommand<Answer>, 'key' | 'token' | 'detail'>,
  atOnce: Answer | Error | undefined,
): Promise<Answer> {
  return new Promise<Answer>((resolve, reject) => {
    list.push({ ...facts, answer: resolve, refuse: reject });
    if (atOnce instanceof Error) reject(atOnce);
    else if (atOnce !== undefined) resolve(atOnce);
  });
}

/**
 * Makes a stand-in that leaves every command unanswered until `onSet` or `onEval` say otherwise.
 * @returns The stand-in.
 */
export function standInRedis(): StandInRedis {
  const redis: StandInRedis = {
    sets: [],
    evals: [],
    onSet: () => undefined,
    onEval: () => undefined,
    ran: (script) => redis.evals.filter((one) => one.detail === script),
    client: {
      set: (key: string, token: string, detail: unknown) =>
        send(redis.sets, { key, token, detail }, redis.onSet(redis.sets.length)),
      eval: (script: string, options: { keys: string[]; arguments: string[] }) =>
        send(
          redis.evals,
          { key: options.keys[0] ?? '', token: options.arguments[0] ?? '', detail: script },
          redis.onEval(script),
        ),
    } as unknown as Pick<Redis, 'set' | 'eval'>,
  };
  return redis;
}
