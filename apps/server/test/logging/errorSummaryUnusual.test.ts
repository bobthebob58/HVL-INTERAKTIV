/**
 * Tests for errors that are not as usual: fields that cannot be read, no stack, a stack that does not begin with the
 * error's own message, an error of another realm. The log line is written each time, and never with the message.
 *
 * Spec: DATA-009, NFR-006
 */
import { runInNewContext } from 'node:vm';
import { afterEach, describe, expect, it } from 'vitest';
import { errorLineFor, expectNoName, lineFrom, NAME } from '../support/errorLines.js';

/** An error with a field added, so its message is not one the log keeps. */
const foreign = (message: string): Error => Object.assign(new Error(message), { path: NAME });
const stackLines = (stack: unknown): string[] => (typeof stack === 'string' ? stack.split('\n') : []);
const usualLimit = Error.stackTraceLimit;
afterEach(() => void (Error.stackTraceLimit = usualLimit));

describe('[DATA-009] a stack without its message', () => {
  it.each([
    ['several lines', `cannot store\n  the file ${NAME}\nof the activity`],
    [
      'lines that look like those of a stack',
      `x\n    at ${NAME} (file:///srv/a.js:1:1)\n    at b (c.js:2:2)`,
    ],
    ['no text', ''],
  ] as [string, string][])(
    '[DATA-009] a message of %s: only the places in the program are kept',
    (_case, message) => {
      const line = errorLineFor(foreign(message));
      expect(stackLines(line.err.stack)[0]).toMatch(/^ {4}at foreign \(.*errorSummaryUnusual\.test\.ts:/);
      expect(stackLines(line.err.stack).every((text) => text.startsWith('    at '))).toBe(true);
      expectNoName(line);
    },
  );

  const changed = (stackOf: (stack: string) => string, message = 'short'): Error => {
    const error = foreign(message);
    error.stack = stackOf(error.stack ?? '');
    return error;
  };
  it.each([
    ['holds another message', changed((stack) => stack.replace('short', `cannot store ${NAME}`))],
    [
      'holds another message with a line like a place',
      changed((stack) => stack.replace('short', `other\n    at ${NAME} (file:///srv/a.js:1:1)`)),
    ],
    ['holds more than the message', changed((stack) => stack.replace('short', `short\n${NAME}`))],
    ['has more on the line of the message', changed((stack) => stack.replace('short', `short ${NAME}`))],
    ['has other lines after the message', changed((stack) => `${stack}\n${NAME}`)],
    ['begins with no kind of error', changed((stack) => `${NAME}: ${stack}`)],
    ['is no text', Object.assign(foreign(NAME), { stack: [NAME] })],
    ['is missing', Object.assign(foreign(NAME), { stack: undefined })],
  ] as [string, Error][])('[DATA-009] a stack that %s is left out whole', (_case, error) => {
    const line = errorLineFor(error);
    expect(line.err).toEqual({ type: 'Error' });
    expectNoName(line);
  });

  it('[NFR-006] a very long stack is kept whole', () => {
    // Arrange
    Error.stackTraceLimit = 5000;
    const deep = (left: number): Error => (left === 0 ? foreign(NAME) : deep(left - 1));
    // Act
    const line = errorLineFor(deep(4000));
    // Assert
    expect(stackLines(line.err.stack).length).toBeGreaterThan(4000);
    expectNoName(line);
  });
});

describe('[NFR-006] an unusual error still gives its line', () => {
  it.each(['name', 'message', 'stack', 'code', '$metadata'])(
    '[NFR-006] a %s that throws when it is read is left out',
    (field) => {
      // Arrange
      const error = Object.assign(new Error('x'), { status: 500 });
      const get = () => {
        throw new Error(NAME);
      };
      Object.defineProperty(error, field, { get });
      // Act
      const line = lineFrom((log) => log.error({ err: error }));
      // Assert
      expect(line.err).toMatchObject({ type: 'Error', status: 500 });
      expectNoName(line);
    },
  );

  it.each([undefined, 7, NAME, { first: NAME }, Object.create(null)] as unknown[])(
    '[DATA-009] a name that is no single word (%j) becomes Error',
    (name) => {
      const line = errorLineFor(Object.assign(new Error('x'), { name }));
      expect(line.err.type).toBe('Error');
      expectNoName(line);
    },
  );

  it.each([
    { code: `no ${NAME}` },
    { code: `images/${NAME.replace(' ', '_')}.png` },
    { code: 'kari@hvl.no' },
    { reason: [NAME] },
    { status: { text: NAME } },
    { errorId: 'x'.repeat(101) },
    { $metadata: { requestId: NAME, attempts: NAME, httpStatusCode: `${NAME}\n` } },
  ] as object[])(
    '[DATA-009] a listed field that is neither a number nor one short word is left out: %j',
    (own) => {
      const line = errorLineFor(Object.assign(new Error('x'), own));
      expect(Object.keys(line.err).sort()).toEqual(['stack', 'type']);
      expectNoName(line);
    },
  );

  it('[DATA-009] a token in a listed field or in our own message is masked', () => {
    const token = 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJrYXJpIn0.c2lnbmF0dXJl';
    expect(errorLineFor(Object.assign(new Error('x'), { code: token })).text).not.toContain(token);
    expect(errorLineFor(new Error(`refused ${token}`)).text).not.toContain(token);
  });

  it('[DATA-009] an error of another realm is an error too', () => {
    // Arrange
    const error = runInNewContext(`Object.assign(new Error(name), { path: name, code: 'E1' })`, {
      name: NAME,
    });
    // Act and assert: as `err`, and as the first argument, where only its summary may stand
    for (const line of [errorLineFor(error), lineFrom((log) => log.error(error))]) {
      expect(line.err).toMatchObject({ type: 'Error', code: 'E1' });
      expectNoName(line);
    }
  });

  it('[NFR-006] a frozen error and an error that is its own cause are written, and are not changed', () => {
    // Arrange
    const error = foreign('x');
    error.cause = error;
    const before = Object.getOwnPropertyDescriptors(Object.freeze(error));
    // Act
    const line = errorLineFor(error);
    // Assert
    expect(Object.keys(line.err).sort()).toEqual(['stack', 'type']);
    expect(Object.getOwnPropertyDescriptors(error)).toEqual(before);
  });
});
