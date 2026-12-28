/**
 * Tests of the error a save ends with when it could not be stored: one word as the reason, nothing of the cause's own
 * words in the log line, and the answer of a fault.
 *
 * Spec: H5P-006, NFR-006, DATA-009
 */
import { H5pError } from '@lumieducation/h5p-server';
import { describe, expect, it } from 'vitest';
import { toErrorResponse } from '../../src/http/h5pErrorResponse.js';
import { SaveNotStoredError } from '../../src/h5p/SaveNotStoredError.js';
import { StoredFileChangedError } from '../../src/h5p/storage/StoredFileChangedError.js';
import { capturedLogger } from '../support/capturedLogger.js';

const NAMED = 'images/Kari Nordmann.png';

describe('[NFR-006] SaveNotStoredError', () => {
  it.each([
    ['ECONNRESET', Object.assign(new Error(NAMED), { code: 'ECONNRESET' })],
    ['stored-file-changed', new StoredFileChangedError()],
    ['no-such-file', new H5pError('no-such-file', { filename: NAMED }, 404)],
    ['unknown', NAMED],
  ])('[DATA-009] is a fault, and its log line gives the reason %s and no file name', (reason, cause) => {
    // Arrange
    const { logger, lines } = capturedLogger();
    const error = new SaveNotStoredError(cause);
    // Act
    logger.error({ err: error }, 'failed');
    // Assert
    expect(JSON.parse(lines[0]!)).toMatchObject({ err: { type: 'SaveNotStoredError', reason } });
    expect(lines[0]).not.toContain('Nordmann');
    expect(error.cause).toBe(cause);
    expect(toErrorResponse(error, 'nn')).toMatchObject({ status: 500, body: { errorCode: 'internal' } });
  });
});
