/**
 * Tests for what the log keeps of an error: a fixed list of its fields, wherever the error stands in the log call, and
 * its message only when this repository's code wrote it. The storage's errors are in ./errorSummaryStorage.test.ts,
 * the classes whose message is kept in ./errorSummaryClasses.test.ts and unusual errors in
 * ./errorSummaryUnusual.test.ts; which message counts as ours, and the one line of an error logged without a message,
 * in ./errorSummaryMessage.test.ts. That a request's error line carries its number is in ../http/errorRequestId.test.ts.
 *
 * Spec: DATA-009, NFR-006
 */
import { once } from 'node:events';
import { createReadStream } from 'node:fs';
import { createServer, connect, type AddressInfo } from 'node:net';
import { buffer } from 'node:stream/consumers';
import { H5pError } from '@lumieducation/h5p-server';
import type { Logger } from 'pino';
import { describe, expect, it } from 'vitest';
import yauzl from 'yauzl';
import { ZipFile } from 'yazl';
import { PackageFailedError } from '../../src/h5p/PackageFailedError.js';
import { assertSafeObjectName } from '../../src/h5p/storage/s3Objects.js';
import {
  errorLineFor,
  expectNoName,
  lineFrom,
  NAME,
  thrownBy,
  type WrittenLine,
} from '../support/errorLines.js';

const H5P_FIELDS = ['errorId', 'stack', 'statusCode', 'type'];
const h5pError = () =>
  new H5pError('error-generating-unique-content-filename', { filename: NAME }, 500, `no name for ${NAME}`);

/** A package archive whose entry leaves its folder; the reader of archives refuses it and quotes the name. */
async function readArchive(): Promise<void> {
  const zip = new ZipFile();
  zip.addBuffer(Buffer.from('x'), `xx/${NAME}.png`);
  zip.end();
  const bytes = (await buffer(zip.outputStream)).toString('latin1').replaceAll('xx/', '../');
  await new Promise<void>((resolve, reject) => {
    yauzl.fromBuffer(Buffer.from(bytes, 'latin1'), (_error, archive) => {
      archive.on('error', reject).on('entry', () => resolve());
    });
  });
}

const FOREIGN = [
  ['an error of the H5P library', () => Promise.reject(h5pError()), H5P_FIELDS],
  [
    'a file that is not on the disk',
    () => once(createReadStream(`/no-such-folder/${NAME}.png`), 'open'),
    ['code', 'syscall', 'type'],
  ],
  [
    'a refused object name of ours',
    () => assertSafeObjectName(`../${NAME}.png`),
    ['stack', 'status', 'type'],
  ],
  ['text that is no JSON', () => JSON.parse(`{"t":${NAME}}`), ['stack', 'type']],
  [
    'an error with an added field',
    () => Promise.reject(Object.assign(new Error('row refused'), { detail: `row (${NAME})`, code: '23514' })),
    ['code', 'stack', 'type'],
  ],
  ['a plain error from inside a package', readArchive, ['stack', 'type']],
  // The engine's own words quote the value, and the first line of the stack is the line that used it.
  ['an error of the JavaScript engine', () => 'x' in (NAME as unknown as object), ['stack', 'type']],
] as [string, () => unknown, string[]][];

describe('[DATA-009] an error in the log', () => {
  it.each(FOREIGN)('[DATA-009] %s: the listed fields only, and no name', async (_case, run, fields) => {
    // Arrange
    const error = await thrownBy(run);
    // The name is on the error, so the line below shows what the logger leaves out.
    expect(`${(error as Error).message} ${JSON.stringify(error)}`).toContain(NAME);
    // Act
    const line = errorLineFor(error);
    // Assert
    expect(Object.keys(line.err).sort()).toEqual(fields);
    expectNoName(line);
  });

  it('[DATA-009] an H5P error that our own code made keeps its identifier and not its message', () => {
    // Arrange: its name is Error and the first line of its stack is ours; only its added fields tell it apart
    const error = h5pError();
    expect(error.name).toBe('Error');
    expect(error.stack?.split('\n')[1]).toContain('errorSummary.test.ts');
    // Act
    const line = lineFrom((logger) => logger.error(error));
    // Assert
    expect(line.err).toMatchObject({ type: 'Error', errorId: 'error-generating-unique-content-filename' });
    expect(line.err).not.toHaveProperty('message');
    expect(line.fields.msg).toBe('Error error-generating-unique-content-filename');
    expectNoName(line);
  });
});

/** The places of a log call that can hold an error, each with where its summary stands in the line. */
const PLACES = [
  ['the record itself', (log, error) => log.error(error, 'failed'), ({ err }) => err],
  ['a record without a message', (log, error) => log.error({ err: error }), ({ err }) => err],
  [
    'a record whose message is there and undefined',
    (log, error) => log.error({ err: error, msg: undefined }),
    ({ err }) => err,
  ],
  [
    'another field, inside an object and a list',
    (log, error) => log.error({ parts: [{ cause: error }] }, 'failed'),
    ({ fields }) => (fields.parts as { cause: unknown }[])[0]?.cause,
  ],
  ['a child logger', (log, error) => log.child({ err: error }).error('failed'), ({ err }) => err],
  ['an argument of the message', (log, error) => log.error('failed: %s', error), undefined],
  [
    'an object that is written into the message',
    (log, error) => log.error('failed: %j', { error }),
    undefined,
  ],
  ['the message', (log, error) => (log.error as (...args: unknown[]) => void)({}, error), undefined],
] as [string, (log: Logger, error: Error) => void, ((line: WrittenLine) => unknown) | undefined][];

describe('[DATA-009] every place of a log call', () => {
  it.each(PLACES)('[DATA-009] %s: the same summary', (_place, write, summaryIn) => {
    // Act
    const line = lineFrom((log) => write(log, h5pError()));
    // Assert
    expectNoName(line);
    expect(line.text).toContain('error-generating-unique-content-filename');
    if (summaryIn) expect(Object.keys(summaryIn(line) as object).sort()).toEqual(H5P_FIELDS);
  });

  it.each([
    ['a text', `cannot store ${NAME}`, 'string'],
    ['an object with a message', { message: NAME, code: 'E1' }, 'object'],
    ['a list', [NAME], 'array'],
    ['nothing', null, 'null'],
    ['undefined', undefined, 'undefined'],
  ] as [string, unknown, string][])(
    '[DATA-009] %s that was thrown is written as its kind',
    (_case, thrown, type) => {
      for (const line of [errorLineFor(thrown), lineFrom((log) => log.error({ err: thrown }))]) {
        expect(line.err).toEqual({ type });
        expectNoName(line);
      }
    },
  );
});

describe('[NFR-006] what operators still read', () => {
  it('[NFR-006] a service that does not answer: its code, address and port', async () => {
    // Arrange: a port that was free a moment ago
    const server = createServer().listen(0, '127.0.0.1');
    await once(server, 'listening');
    const { port } = server.address() as AddressInfo;
    await new Promise((resolve) => server.close(resolve));
    const error = await thrownBy(() => once(connect(port, '127.0.0.1'), 'connect'));
    // Act
    const { err } = errorLineFor(error);
    // Assert
    expect(err).toMatchObject({ code: 'ECONNREFUSED', syscall: 'connect', address: '127.0.0.1', port });
  });

  it('[NFR-006] a plain error of our own keeps its message, also with a cause, whose text is not written', () => {
    // Act
    const message = 'audit rows deleted, but their row was not written: auditEvents 3';
    const line = lineFrom((log) => log.error({ err: new Error(message, { cause: new Error(NAME) }) }));
    // Assert
    expect(line.err).toMatchObject({ type: 'Error', message });
    expect(line.err.stack).toMatch(/^ {4}at .*errorSummary\.test\.ts:\d+:\d+/);
    expect(line.fields.msg).toBe(message);
    expectNoName(line);
  });

  it.each([
    new RangeError('the skeleton nests deeper than 100 levels'),
    new ReferenceError('job is not defined'),
    new AggregateError([new Error(NAME)], 'a studio service did not close'),
  ] as Error[])('[NFR-006] an error of our own of another plain kind keeps its message: %s', (error) => {
    const line = errorLineFor(error);
    expect(line.err).toMatchObject({ type: error.name, message: error.message });
    expectNoName(line);
  });

  it('[NFR-006] every field with a fixed word or a number is written', () => {
    // Arrange
    const words = { code: 'E-1', syscall: 'open', errorId: 'hvl:a.b', errorCode: 'c_d', reason: 'timeout' };
    const own = { ...words, status: 503, statusCode: 502, address: '::1', port: 5432 };
    // Act
    const { stack: _stack, ...err } = errorLineFor(Object.assign(new Error(NAME), own)).err;
    // Assert
    expect(err).toEqual({ type: 'Error', ...own });
  });

  it('[NFR-006] a failed package download keeps its kind and its reason', () => {
    const { err } = errorLineFor(new PackageFailedError(Object.assign(new Error(NAME), { code: 'ENOENT' })));
    expect(err).toMatchObject({ type: 'PackageFailedError', reason: 'ENOENT' });
  });
});
