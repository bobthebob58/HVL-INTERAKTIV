/**
 * Unit tests for the fault of a package download: which word of its cause becomes the reason in the log, and that
 * nothing else of the cause does.
 *
 * Spec: NFR-006, DATA-009
 */
import { H5pError } from '@lumieducation/h5p-server';
import { describe, expect, it } from 'vitest';
import { PackageFailedError } from '../../src/h5p/PackageFailedError.js';
import { SaveNotStoredError } from '../../src/h5p/SaveNotStoredError.js';
import { capturedLogger } from '../support/capturedLogger.js';

const FILE = 'images/Kari Nordmann.png';
const withFields = (fields: object): Error => Object.assign(new Error(`no ${FILE}`), fields);

describe('PackageFailedError', () => {
  it.each<[string, unknown, string]>([
    ['an H5P error', new H5pError('content-file-missing', { file: FILE }, 404), 'content-file-missing'],
    ['an error ID with a namespace', withFields({ errorId: 'hvl:unsafe-file-path' }), 'hvl:unsafe-file-path'],
    ['a system error', withFields({ code: 'ECONNRESET', path: FILE }), 'ECONNRESET'],
    ['a storage client’s error', withFields({ name: 'NoSuchKey', Key: FILE }), 'NoSuchKey'],
    ['an error of ours that has a reason', new SaveNotStoredError(withFields({ code: 'P1001' })), 'P1001'],
    ['a code beside a reason', withFields({ code: 'ENOENT', reason: 'other' }), 'ENOENT'],
    ['an error ID that is free text', withFields({ errorId: `no ${FILE}`, code: 'ENOENT' }), 'ENOENT'],
    ['fields without a short word', withFields({ code: 404, name: FILE }), 'unknown'],
    ['a field that is too long', withFields({ name: 'x'.repeat(65) }), 'unknown'],
    ['a text', FILE, 'unknown'],
    ['nothing', undefined, 'unknown'],
  ])(
    '[NFR-006] [DATA-009] the log line has the reason of %s and not the file name',
    (_what, cause, reason) => {
      // Arrange
      const { logger, lines } = capturedLogger();
      // Act
      logger.error({ err: new PackageFailedError(cause) }, 'failed');
      // Assert
      expect(JSON.parse(lines[0]!)).toMatchObject({ err: { type: 'PackageFailedError', reason } });
      expect(lines[0]).not.toContain('Nordmann');
    },
  );

  it('[NFR-006] a fault stays the one it is, and anything else becomes one', () => {
    // Arrange
    const refusal = new H5pError('download-content-not-found', {}, 404);
    // Act
    const fault = PackageFailedError.from(refusal);
    // Assert
    expect(fault).toBeInstanceOf(PackageFailedError);
    expect(fault.cause).toBe(refusal);
    expect(PackageFailedError.from(fault)).toBe(fault);
  });
});
