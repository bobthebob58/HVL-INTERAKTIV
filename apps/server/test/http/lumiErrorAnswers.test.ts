/**
 * Tests of the answer to each error the installed H5P library raises while it reads a package or a save: the author's
 * error keeps its status and gets a translated sentence, a fault of the server shows nothing of itself.
 *
 * Spec: PROD-012, SEC-005
 */
import { readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { AggregateH5pError, H5pError } from '@lumieducation/h5p-server';
import { describe, expect, it } from 'vitest';
import { toErrorResponse } from '../../src/http/h5pErrorResponse.js';
import { t, type MessageKey } from '../../src/i18n/translate.js';

const LOCALES = ['nn', 'nb', 'en'] as const;
const DETAILS = { path: '/srv/hvl/namn.json', name: 'namn', reason: 'namn' };
/** Lumi's error IDs with the status it raises them with and the sentence the reader gets. */
const ANSWERS: [string, number, MessageKey][] = [
  ['missing-library-name', 400, 'error.badRequest'],
  ['content-text-invalid-type', 400, 'error.badRequest'],
  ['missing-library-params', 400, 'error.badRequest'],
  ['content-group-null', 400, 'error.badRequest'],
  ['invalid-content-list', 400, 'error.badRequest'],
  ['invalid-h5p-json-file-2', 400, 'error.badRequest'],
  ['package-validation-failed', 400, 'error.badRequest'],
  ['library-administration-missing-permission', 403, 'error.forbidden'],
  ['library-missing', 404, 'error.notFound'],
  ['package-file-unavailable', 500, 'error.generic'],
  ['error-local-id-too-long', 500, 'error.generic'],
  ['storage-file-implementations:error-checking-library-installation', 500, 'error.generic'],
];

/** The text of every built file of the installed Lumi. */
const lumiSource = (): string => {
  const root = dirname(createRequire(import.meta.url).resolve('@lumieducation/h5p-server'));
  return readdirSync(root, { recursive: true, encoding: 'utf8' })
    .filter((file) => file.endsWith('.js'))
    .map((file) => readFileSync(join(root, file), 'utf8'))
    .join('\n');
};

describe('[PROD-012] what a reader is told about an error of the H5P library', () => {
  it.each(ANSWERS)('[PROD-012] %s (%i) is answered with a translated sentence', (errorId, status, key) => {
    for (const locale of LOCALES) {
      // Act
      const { status: answered, body } = toErrorResponse(new H5pError(errorId, DETAILS, status), locale);
      // Assert
      expect(answered).toBe(status);
      expect(body.message).toBe(t(key, {}, locale));
      expect(body.errorCode).toBe(status < 500 ? errorId : 'internal');
      expect(JSON.stringify(body)).not.toContain('namn');
    }
  });

  it('[PROD-012] upstream pin: the installed Lumi raises every error in the table', () => {
    const source = lumiSource();
    expect(ANSWERS.map(([errorId]) => errorId).filter((errorId) => !source.includes(`'${errorId}'`))).toEqual(
      [],
    );
  });

  it('[PROD-012] a package whose libraries are missing still names them, also as an error with several causes', () => {
    // Arrange
    const libraries = 'H5P.Ghost 1.0, H5P.Other 2.1';
    const error = new AggregateH5pError('install-missing-libraries', { libraries }, 400, '/srv/hvl/namn');
    error.addError(new H5pError('missing-required-library', { library: 'H5P.Ghost 1.0' }, 400));
    // Act and assert
    for (const locale of LOCALES)
      expect(toErrorResponse(error, locale)).toMatchObject({
        status: 400,
        body: {
          errorCode: 'install-missing-libraries',
          message: t('upload.package.librariesNotInstalled', { libraries }, locale),
        },
      });
  });

  it('[PROD-012] a client’s status without a sentence of its own is kept, with the general sentence and no code of Lumi', () => {
    // Act
    const { status, body } = toErrorResponse(new H5pError('some-lumi-id', DETAILS, 423), 'nn');
    // Assert
    expect(status).toBe(423);
    expect(body).toEqual({
      success: false,
      errorCode: 'http-423',
      httpStatusCode: 423,
      message: t('error.badRequest', {}, 'nn'),
    });
  });

  it('[PROD-012] metadata Lumi’s schema refuses is the author’s error, also when the error carries its cause', () => {
    const error = new Error('Metadata does not conform to schema.', { cause: new Error('/srv/hvl/namn') });
    expect(toErrorResponse(error, 'nn')).toMatchObject({
      status: 400,
      body: { errorCode: 'invalid-metadata', message: t('error.badRequest', {}, 'nn') },
    });
  });
});
