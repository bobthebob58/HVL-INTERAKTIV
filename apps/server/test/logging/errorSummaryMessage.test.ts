/**
 * Tests for the two texts the log can hold of an error: its own message, kept only for a plain error that a line of our
 * code raised, whatever kind of function the line stands in; and the one line that stands as `msg` for the others.
 *
 * Spec: DATA-009, NFR-006
 */
import { EventEmitter } from 'node:events';
import { describe, expect, it } from 'vitest';
import { Prisma } from '../../src/generated/prisma/client.js';
import { errorLineFor, expectNoName, lineFrom, NAME, thrownBy } from '../support/errorLines.js';

const RAISED = 'the listener was called twice';
const raise = (): never => {
  throw new Error(RAISED);
};
class Holder {
  raise(): never {
    throw new Error(RAISED);
  }
}

/** An error whose stack is not the one its message was put into. */
const withStack = (stack: string | undefined): Error => Object.assign(new Error(NAME), { stack });

/** As packages build an error class by hand: an `Error` for `instanceof`, but none the engine made. */
const madeByHand = (): object =>
  Object.assign(Object.create(Error.prototype) as object, { name: 'TokenError', message: NAME, inner: NAME });

describe('[NFR-006] our own message', () => {
  it.each([
    ['an arrow function', () => [1].forEach(() => raise())],
    ['a function without a name', () => [1].forEach(() => (() => raise())())],
    ['a method', () => new Holder().raise()],
    [
      'a listener without a name',
      () =>
        new EventEmitter()
          .on('x', function () {
            throw new Error(RAISED);
          })
          .emit('x'),
    ],
  ] as [string, () => unknown][])('[NFR-006] is kept when it was raised in %s', async (_where, run) => {
    expect(errorLineFor(await thrownBy(run)).err).toMatchObject({ type: 'Error', message: RAISED });
  });

  it.each([
    ['holds an earlier message', withStack('Error: earlier\n    at save (/app/src/save.ts:1:1)')],
    ['has no place', withStack(`Error: ${NAME}`)],
    ['is missing', withStack(undefined)],
  ] as [string, Error][])(
    '[DATA-009] is left out of an error without added fields whose stack %s',
    (_case, error) => {
      const line = errorLineFor(error);
      expect(line.err).toEqual({ type: 'Error' });
      expectNoName(line);
    },
  );

  it('[DATA-009] is left out of an error with an added field, also one that no list of its fields shows', () => {
    // Arrange
    const error = Object.defineProperty(new Error(NAME), 'path', { value: NAME, enumerable: false });
    // Act
    const line = errorLineFor(error);
    // Assert
    expect(Object.keys(line.err).sort()).toEqual(['stack', 'type']);
    expectNoName(line);
  });

  it('[NFR-006] is no empty field when the error has none', () => {
    expect(errorLineFor(new Error('')).err).not.toHaveProperty('message');
  });
});

describe('[DATA-009] what else is on an error', () => {
  it('[DATA-009] an error of a class built by hand is one in any field', () => {
    // Act
    const line = lineFrom((log) => log.error({ refused: madeByHand() }, 'refused'));
    // Assert
    expect(line.fields.refused).toEqual({ type: 'TokenError' });
    expectNoName(line);
  });

  it('[DATA-009] an address in the places of the stack is masked', () => {
    const error = withStack(`Error: ${NAME}\n    at save (/srv/kari@hvl.no/save.ts:1:1)`);
    expect(errorLineFor(error).err.stack).toBe('    at save (/srv/[Redacted]/save.ts:1:1)');
  });
});

describe('[NFR-006] the one line of an error logged without a message', () => {
  const known = new Prisma.PrismaClientKnownRequestError(NAME, { code: 'P2002', clientVersion: '7' });
  it.each([
    ['its code', Object.assign(new Error(NAME), { code: 'ENOENT' }), 'Error ENOENT'],
    ['its errorCode', Object.assign(new Error(NAME), { errorCode: 'hvl:busy' }), 'Error hvl:busy'],
    ['its errorId', Object.assign(new Error(NAME), { errorId: 'a-b', code: 'E1' }), 'Error a-b'],
    ['the code of the database', known, 'PrismaClientKnownRequestError P2002'],
    ['its kind alone', Object.assign(new Error(NAME), { path: NAME }), 'Error'],
  ] as [string, Error, string][])('[NFR-006] names %s', (_what, error, msg) => {
    const line = lineFrom((log) => log.error({ err: error }));
    expect(line.fields.msg).toBe(msg);
    expectNoName(line);
  });

  it('[NFR-006] is not there when nothing was thrown', () => {
    expect(lineFrom((log) => log.info({ err: null })).fields).not.toHaveProperty('msg');
  });
});
