/**
 * Tests for the classes of ours whose message the log keeps: the list holds the names these classes really have, and
 * each message, which tells operators what to do, is in the line.
 *
 * Spec: DATA-009, NFR-006, DOC-008
 */
import { describe, expect, it } from 'vitest';
import { CoreVersionMismatchError } from '../../src/h5p/coreVersionCheck.js';
import { PermissionSystemMismatchError } from '../../src/h5p/permissionSystemGuard.js';
import { CLASSES_WITH_MESSAGE } from '../../src/logging/errorSummary.js';
import { MissingPseudonymSecretError } from '../../src/privacy/deriveLearnerKey.js';
import { DecryptionError } from '../../src/security/keys/DataEncryption.js';
import { errorLineFor, lineFrom } from '../support/errorLines.js';

const ERRORS = [
  [CoreVersionMismatchError, new CoreVersionMismatchError('run `npm run h5p:fetch-core`.')],
  [PermissionSystemMismatchError, new PermissionSystemMismatchError('editor.packageImporter')],
  [DecryptionError, new DecryptionError('key k1 is not in the ring')],
  [MissingPseudonymSecretError, new MissingPseudonymSecretError(2026)],
] as [{ name: string }, Error][];

describe('[NFR-006] our own classes whose message operators need', () => {
  it('[NFR-006] the list names exactly these classes, by the names they have in the code', () => {
    expect([...CLASSES_WITH_MESSAGE].sort()).toEqual(ERRORS.map(([made]) => made.name).sort());
  });

  it.each(ERRORS)('[NFR-006] the message of %o is in the line', (made, error) => {
    expect(errorLineFor(error).err).toMatchObject({ type: made.name, message: error.message });
    expect(lineFrom((log) => log.error(error)).fields.msg).toBe(error.message);
  });

  it('[DATA-009] an error of a package that took the name of such a class keeps no message', () => {
    // Arrange: the first line of its stack is in a package
    const error = new Error('text of a package');
    error.name = 'DecryptionError';
    error.stack = `DecryptionError: ${error.message}\n    at open (/app/node_modules/some-package/index.js:1:1)`;
    // Act
    const { err } = errorLineFor(error);
    // Assert
    expect(Object.keys(err).sort()).toEqual(['stack', 'type']);
  });
});
