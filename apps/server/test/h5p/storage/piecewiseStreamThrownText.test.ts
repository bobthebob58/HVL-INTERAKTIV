/**
 * Test of a stream of pieces whose source throws a text instead of an error.
 *
 * Why: a stream fails with an error, so the text has to become one. Our own message is written to the log, and the text
 *      can hold the name an author gave a file; it is therefore kept beside the message, never in it.
 * Spec: H5P-004, DATA-009
 */
import { buffer } from 'node:stream/consumers';
import { expect, it } from 'vitest';
import { piecewiseStream } from '../../../src/h5p/storage/piecewiseStream.js';
import { errorLineFor, expectNoName, NAME, thrownBy } from '../../support/errorLines.js';

it('[DATA-009] a text thrown instead of a piece stays the cause of the error, and is not in the log', async () => {
  // Act
  const stream = piecewiseStream(() => Promise.reject(`no file ${NAME}` as unknown as Error));
  const error = await thrownBy(() => buffer(stream));
  const line = errorLineFor(error);
  // Assert
  expect(error).toMatchObject({ cause: `no file ${NAME}` });
  expect(line.err).toMatchObject({ type: 'Error', message: 'the piece could not be fetched' });
  expectNoName(line);
});
