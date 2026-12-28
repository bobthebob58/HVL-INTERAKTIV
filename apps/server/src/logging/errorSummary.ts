/**
 * errorSummary — turns an error into the few fields the log keeps of it.
 *
 * Why: an error carries what the package that made it chose to put there: every field of the storage's answer, a path
 *      on the disk, the replacements of an H5P text, and a message that can quote any of them. An author chooses the
 *      names of their files, so each of these can hold a name, and a name cannot be recognised by a pattern
 *      (./redactText.ts). The log therefore gets a fixed list of what is written, not of what is hidden (D-229).
 * Spec: DATA-009, NFR-006
 * Invariants:
 *   - Written: the class name; the fields of `WORD_FIELDS`, each only when it is a number or one short word; of a
 *     storage error the status, the attempts and the storage's own number for the request; the places of the stack.
 *   - The stack is written without the message above it (./stackPlaces.ts). Where the two cannot be told apart, there
 *     is no stack.
 *   - The message is written only when this repository's code wrote it: a plain error with no field added, or a class
 *     of `CLASSES_WITH_MESSAGE`, whose stack begins outside every package and outside Node.
 *   - A database error keeps its own summary (./prismaErrorSummary.ts).
 *   - The error is only read, never changed; a field that throws when it is read is left out.
 *   - A summary passes again unchanged, because the logger can meet it twice.
 * Collaborators: ./redactPersonalData.ts and ./logger.ts (the callers), ./stackPlaces.ts,
 *   ./prismaErrorSummary.ts, ./redactText.ts.
 * Tests: apps/server/test/logging/errorSummary.test.ts, apps/server/test/logging/errorSummaryStorage.test.ts,
 *   apps/server/test/logging/errorSummaryMessage.test.ts, apps/server/test/logging/errorSummaryUnusual.test.ts,
 *   apps/server/test/logging/errorSummaryClasses.test.ts
 */
import { types } from 'node:util';
import { isPrismaError, summarisePrismaError } from './prismaErrorSummary.js';
import { redactText } from './redactText.js';
import { isPlaceOfOurs, placesIn } from './stackPlaces.js';

/** What the log keeps of an error. */
export type ErrorSummary = Record<string, unknown>;

/**
 * Our own classes whose message tells operators what to do after a start or a job that failed: which client files to
 * fetch, which component is wired wrongly, which key or yearly secret is missing.
 * PRIVACY: these messages are made of fixed words, folders of the installation, key IDs and years, never of what a
 * person wrote (DATA-009). A class belongs here only when that is true of every message it can have.
 */
export const CLASSES_WITH_MESSAGE: ReadonlySet<string> = new Set([
  'CoreVersionMismatchError',
  'PermissionSystemMismatchError',
  'DecryptionError',
  'MissingPseudonymSecretError',
]);

// PRIVACY: no TypeError here. The JavaScript engine raises that kind from a line of ours with words of its own, and
// they can quote the value ("Cannot use 'in' operator to search for 'x' in <text>").
const PLAIN_CLASSES = new Set<unknown>(['Error', 'RangeError', 'ReferenceError', 'AggregateError']);
/** What the engine itself puts on an error. */
const BUILT_IN_FIELDS = new Set<unknown>(['message', 'stack', 'cause', 'errors']);

/** The fields in which programs keep a fixed identifier or a number. */
const WORD_FIELDS = [
  'code',
  'syscall',
  'errorId',
  'errorCode',
  'reason',
  'status',
  'statusCode',
  'address',
  'port',
] as const;
const SHORT_WORD = /^[\w.:-]{1,100}$/;

/** WHY: the logger can meet a summary twice, first in the record and then in the field `err`. */
const summaries = new WeakSet<object>();

const isSummary = (value: unknown): value is ErrorSummary =>
  typeof value === 'object' && value !== null && summaries.has(value);

const read = (from: object, key: string): unknown => {
  try {
    return (from as Record<string, unknown>)[key];
  } catch {
    return undefined;
  }
};

/** A number or one short word; anything else could be text somebody wrote. */
const wordOf = (value: unknown): string | number | undefined => {
  if (typeof value === 'number') return value;
  return typeof value === 'string' && SHORT_WORD.test(value) ? redactText(value) : undefined;
};

const typeOf = (error: Error): string => {
  const name = wordOf(read(error, 'name'));
  return typeof name === 'string' ? name : 'Error';
};

/** The message, when this repository's code wrote it. */
function ownMessageOf(error: Error, message: unknown, raisedAt: string | undefined): string | undefined {
  if (typeof message !== 'string' || message === '') return undefined;
  if (raisedAt === undefined || !isPlaceOfOurs(raisedAt)) return undefined;
  const name = read(error, 'name');
  // WHY: an H5pError that our code makes is an `Error` from a line of ours too; its added fields tell it apart.
  const isPlain = PLAIN_CLASSES.has(name) && Reflect.ownKeys(error).every((key) => BUILT_IN_FIELDS.has(key));
  return isPlain || CLASSES_WITH_MESSAGE.has(name as string) ? redactText(message) : undefined;
}

/** What the storage's client notes about the request; with the number, operators find the object in the storage's log. */
function storageFieldsOf(error: Error): ErrorSummary {
  const metadata = read(error, '$metadata');
  if (typeof metadata !== 'object' || metadata === null) return {};
  return {
    httpStatusCode: wordOf(read(metadata, 'httpStatusCode')),
    attempts: wordOf(read(metadata, 'attempts')),
    storageRequestId: wordOf(read(metadata, 'requestId')),
  };
}

/** The summary of a database error; undefined for another error, or when it cannot be read. */
const databaseSummaryOf = (error: Error): ErrorSummary | undefined => {
  try {
    return isPrismaError(error) ? summarisePrismaError(error) : undefined;
  } catch {
    return undefined;
  }
};

const summaryOf = (error: Error): ErrorSummary => {
  const message = read(error, 'message');
  const places = placesIn(read(error, 'stack'), message);
  return {
    type: typeOf(error),
    message: ownMessageOf(error, message, places[0]),
    ...Object.fromEntries(WORD_FIELDS.map((key) => [key, wordOf(read(error, key))])),
    ...storageFieldsOf(error),
    stack: places.length > 0 ? redactText(places.join('\n')) : undefined,
  };
};

const kindOf = (value: unknown): string => {
  if (value === null) return 'null';
  return Array.isArray(value) ? 'array' : typeof value;
};

/**
 * Tells whether a value is an error, also one made in another realm (a `vm` context or another frame of a page).
 * @param value - Anything.
 * @returns True for an error.
 */
export const isError = (value: unknown): value is Error =>
  value instanceof Error || types.isNativeError(value);

/**
 * Reduces an error to the fields the log keeps.
 * @param error - The error; it is not changed.
 * @returns The summary.
 * @spec DATA-009, NFR-006
 */
export function summariseError(error: Error): ErrorSummary {
  const summary = databaseSummaryOf(error) ?? summaryOf(error);
  summaries.add(summary);
  return summary;
}

/**
 * Reduces what stands under `err` in a log record: anything can be thrown, not only an error.
 * @param thrown - What was thrown, or the summary of it.
 * @returns The summary of an error; of anything else its kind alone, e.g. `{ type: 'string' }`.
 * @spec DATA-009, NFR-006
 */
export function summariseThrown(thrown: unknown): ErrorSummary {
  if (isError(thrown)) return summariseError(thrown);
  if (isSummary(thrown)) return thrown;
  const summary = { type: kindOf(thrown) };
  summaries.add(summary);
  return summary;
}

/**
 * One line about something thrown, for the places where the log needs a text.
 * @param thrown - What was thrown.
 * @param withKind - Put the kind before our own message too (`Error: …`), as an error reads inside a sentence.
 * @returns Our own message, else the kind and the fixed identifier, e.g. `Error ENOENT`; for a database error its class
 *   name and code.
 * @spec DATA-009, NFR-006
 */
export function errorLine(thrown: unknown, withKind = false): string {
  const { type, message, errorId, errorCode, code } = summariseThrown(thrown);
  if (typeof message === 'string') return withKind ? `${String(type)}: ${message}` : message;
  const identifier = errorId ?? errorCode ?? code;
  return identifier === undefined ? String(type) : `${String(type)} ${String(identifier)}`;
}
