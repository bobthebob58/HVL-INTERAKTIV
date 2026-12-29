/**
 * Tests of the answer to an administrator's package that needs libraries which are neither in the package nor
 * installed: they are named in the reader's language, from names that come out of the uploaded file.
 *
 * Spec: SEC-005, PROD-012, DATA-009
 */
import { AggregateH5pError, H5pError } from '@lumieducation/h5p-server';
import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { h5pErrorHandler } from '../../src/http/h5pErrorHandler.js';
import { toErrorResponse } from '../../src/http/h5pErrorResponse.js';
import { t } from '../../src/i18n/translate.js';
import { capturedLogger } from '../support/capturedLogger.js';

/** The H5P library's refusal of a package, still without its causes. */
const refusal = () => new AggregateH5pError('package-validation-failed', {}, 400, '');

/** The error the H5P library throws for these missing libraries, each written `H5P.Name-1.2`. */
const lacking = (...libraries: string[]): AggregateH5pError => {
  const error = refusal();
  for (const library of libraries) error.addError(new H5pError('missing-required-library', { library }, 400));
  return error;
};
/** The Nynorsk answer that names these libraries. */
const naming = (libraries: string) => ({
  status: 400,
  body: {
    success: false,
    errorCode: 'hvl:package-libraries-missing',
    httpStatusCode: 400,
    message: t('upload.package.librariesMissing', { libraries }, 'nn'),
  },
});

describe('[SEC-005] a package that lacks libraries it needs', () => {
  it.each([
    ['nn', 'Pakka treng innhaldstypar som verken er med i pakka eller er installerte'],
    ['nb', 'Pakken trenger innholdstyper som verken er med i pakken eller er installert'],
    ['en', 'The package needs content types that are neither in the package nor installed'],
  ] as const)('[PROD-012] the answer in %s names each library with its version', (locale, start) => {
    // Act
    const { status, body } = toErrorResponse(lacking('H5P.Ghost-1.0', 'H5P.Other-2.13'), locale);
    // Assert
    expect(status).toBe(400);
    expect(body.errorCode).toBe('hvl:package-libraries-missing');
    expect(body.message.startsWith(start), body.message).toBe(true);
    expect(body.message).toContain(': H5P.Ghost 1.0, H5P.Other 2.13. ');
  });

  it('[SEC-005] a library is named once, a name with a hyphen keeps it, and ten are named at most', () => {
    expect(toErrorResponse(lacking('H5P.A-1.0', 'H5P.A-1.0', 'H5P.My-Lib-2-1.4'), 'nn')).toEqual(
      naming('H5P.A 1.0, H5P.My-Lib-2 1.4'),
    );
    const names = Array.from({ length: 11 }, (_, index) => `H5P.Probe${index}`);
    const ten = names.slice(0, 10).map((name) => `${name} 1.0`);
    expect(toErrorResponse(lacking(...names.map((name) => `${name}-1.0`)), 'nn')).toEqual(
      naming(`${ten.join(', ')} …`),
    );
  });

  it('[SEC-005] a name is shown without characters no library name holds, and a long one is cut', () => {
    const long = 'L'.repeat(255);
    expect(toErrorResponse(lacking('<b onclick="x">-1.0', `${long}-1.0`), 'nn')).toEqual(
      naming(`?b?onclick??x?? 1.0, ${'L'.repeat(80)}… 1.0`),
    );
  });

  it('[PROD-012] a package refused for another reason keeps the general sentence, also when a version is no whole number', () => {
    // Arrange
    const other = refusal();
    other.addError(new H5pError('invalid-h5p-json-file-2', { name: 'namn' }, 400));
    for (const error of [other, lacking('H5P.Ghost-1.0', 'H5P.Odd-1.5.2')]) {
      // Act
      const { status, body } = toErrorResponse(error, 'nn');
      // Assert
      expect(status).toBe(400);
      expect(body).toMatchObject({
        errorCode: 'package-validation-failed',
        message: t('error.badRequest', {}, 'nn'),
      });
    }
  });

  it('[DATA-009] the names are in the answer and not in the log, whatever its level', async () => {
    // Arrange
    const { logger, lines } = capturedLogger('trace');
    const app = express().get('/', () => {
      throw lacking('H5P.Ghost-1.0');
    });
    // Act
    const { body } = await request(app.use(h5pErrorHandler(logger))).get('/');
    // Assert
    expect(JSON.stringify(body)).toContain('H5P.Ghost 1.0');
    expect(lines).toHaveLength(1);
    expect(lines[0]).toContain('hvl:package-libraries-missing');
    expect(lines[0]).not.toContain('Ghost');
  });
});
