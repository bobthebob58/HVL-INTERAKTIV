/**
 * h5pErrorResponse — turns any error from a route into an HTTP status and a translated message.
 *
 * Why: authors and learners must get a clear reason in their own language (nn/nb/en), and the response must
 *      never reveal internal messages, stack traces or file paths. Lumi's own Express error handler returned
 *      raw error messages (D-035); here every known error maps to a locale key and everything else becomes
 *      "something went wrong" with status 500.
 * Spec: PROD-012, H5P-002, SEC-003, H5P-006, PROD-003, SEC-006, SEC-005
 * Invariants:
 *   - The body is H5P's AJAX error shape `{ success: false, errorCode, httpStatusCode, message }`; a blocked publish
 *     or save (PublishBlockedError, 409) adds the server's own `findings` (PROD-003), and a new version whose files are
 *     gone (FilesGoneError, 409) the pieces as `lostFiles` (PROD-007).
 *   - `message` always comes from the locale files; `errorCode` is a stable machine code, never free text.
 *   - Errors with a numeric 4xx `status`/`statusCode` (body parsers, express.static, storage guards) keep it.
 *   - A refused piece (`hvl:sub-content-not-allowed`) is named by the caller's lookup, in the message only (D-204).
 *   - A package that lacks libraries it needs is answered with their names (./missingPackageLibraries.ts, D-232).
 *   - Unknown errors and server faults (5xx) are reported as `error.generic`, except the deliberate 503s in
 *     ./authErrors.ts (a dependency is down), the deliberate 5xx codes of ./learningDesignErrors.ts (no PDF
 *     browser, a failed duplicate) and the insight gate's 503 (../insight/InsightViewGate.ts, D-134), which keep
 *     their status and message.
 * Collaborators: ./h5pErrorHandler.ts, ./HttpError.ts, ./authErrors.ts, ./learningDesignErrors.ts,
 *   ./missingPackageLibraries.ts, ../i18n/translate.ts, ../content/PublishBlockedError.ts,
 *   ../learningDesign/collaboration/FilesGoneError.ts, ../h5p/lostFileMessages.ts.
 * Tests: apps/server/test/http/h5pErrorResponse.test.ts, apps/server/test/http/lumiErrorAnswers.test.ts,
 *   apps/server/test/http/missingPackageLibraries.test.ts, apps/server/test/http/api/publishRoutes.int.test.ts,
 *   apps/server/test/http/learningDesignErrors.test.ts
 */
import type { CoveredFinding } from '../content/acknowledgementCoverage.js';
import { PublishBlockedError } from '../content/PublishBlockedError.js';
import { goneFileErrors, type LostFileMessage } from '../h5p/lostFileMessages.js';
import type { PieceTitle } from '../h5p/pieceTitle.js';
import { MAX_FILE_SIZE } from '../h5p/H5pConfigFactory.js';
import { t, type Locale, type MessageKey } from '../i18n/translate.js';
import { INSIGHT_BUSY_CODE } from '../insight/InsightViewGate.js';
import { FilesGoneError } from '../learningDesign/collaboration/FilesGoneError.js';
import { SERVICE_UNAVAILABLE_CODES } from './authErrors.js';
import { isDeliberateLearningDesignFault } from './learningDesignErrors.js';
import { missingPackageLibraries } from './missingPackageLibraries.js';

const MB = 1024 * 1024;
/** Lumi's message for metadata that its save schema refuses (an author error, not a server fault). */
const LUMI_INVALID_METADATA = 'Metadata does not conform to schema.';

/** The JSON body of an error response (H5P's AjaxErrorResponse shape). */
export interface ErrorBody {
  success: false;
  errorCode: string;
  httpStatusCode: number;
  message: string;
  /** Only on a blocked publish or save: every current finding with its acknowledgement (PROD-003). */
  findings?: readonly CoveredFinding[];
  /** Only when a new version was not made because files are gone: the pieces without a file (PROD-007). */
  lostFiles?: readonly LostFileMessage[];
}

type Params = Record<string, string | number>;

/** Lumi and HVL error IDs with their own messages; other 4xx IDs fall back by status. */
const BY_ERROR_ID: Record<string, MessageKey> = {
  'hvl:content-type-not-allowed': 'h5p.contentTypeNotAllowed',
  'hvl:sub-content-not-allowed': 'h5p.subContentNotAllowed',
  'hvl:library-not-installed': 'h5p.libraryNotInstalled',
  'hvl:unsafe-file-path': 'h5p.unsafeFilePath',
  'hvl:unsafe-file-name': 'h5p.unsafeFileName',
  'hvl:paste-source-not-allowed': 'h5p.pasteSourceNotAllowed',
  'hvl:content-too-large': 'h5p.contentTooLarge.whole',
  'hvl:activity-files-over-limit': 'h5p.activityFilesOverLimit',
  'hvl:hub-install-disabled': 'h5p.hubInstallDisabled',
  'hvl:package-libraries-not-installed': 'upload.package.librariesNotInstalled',
  'hvl:package-libraries-missing': 'upload.package.librariesMissing',
  'install-missing-libraries': 'upload.package.librariesNotInstalled',
  'missing-h5p-extension': 'upload.package.notH5p',
  'unable-to-unzip': 'upload.archive.unreadable',
  // SECURITY: a safety net; our fail-closed scanner refuses a finding with its own error first (SEC-006, D-110).
  'upload-malware-found': 'upload.file.malwareFound',
};

/** The message of `hvl:content-too-large` when it names one text (../h5p/semantics/contentBudget.ts, D-126). */
const TOO_LARGE_BY_LIMIT: Record<string, MessageKey> = {
  text: 'h5p.contentTooLarge.text',
  markup: 'h5p.contentTooLarge.markup',
};

const BY_STATUS: Record<number, MessageKey> = {
  400: 'error.badRequest',
  401: 'error.unauthenticated',
  403: 'error.forbidden',
  404: 'error.notFound',
  413: 'error.tooLarge',
};

interface Described {
  status: number;
  code: string;
  key: MessageKey;
  params: Params;
}

const stringParams = (value: unknown): Params =>
  Object.fromEntries(
    Object.entries(typeof value === 'object' && value !== null ? value : {}).filter(
      (entry): entry is [string, string | number] =>
        typeof entry[1] === 'string' || typeof entry[1] === 'number',
    ),
  );

function describe(error: unknown): Described {
  const e = (typeof error === 'object' && error !== null ? error : {}) as Record<string, unknown>;
  // Errors that carry their own message key: HttpError, ZipRejectedError, RejectedUploadError.
  if (typeof e.messageKey === 'string') {
    // WHY: size limits (`upload.file.tooLarge`, `upload.archive.fileTooLarge`, …) are 413; other refusals 400.
    const status = typeof e.status === 'number' ? e.status : /toolarge$/i.test(e.messageKey) ? 413 : 400;
    const code = typeof e.errorCode === 'string' ? e.errorCode : e.messageKey;
    return { status, code, key: e.messageKey as MessageKey, params: stringParams(e.params) };
  }
  // Lumi's H5pError: errorId, replacements, httpStatusCode.
  if (typeof e.errorId === 'string' && typeof e.httpStatusCode === 'number') {
    const status = e.httpStatusCode;
    const params = stringParams(e.replacements);
    const byLimit =
      e.errorId === 'hvl:content-too-large' ? TOO_LARGE_BY_LIMIT[String(params.limit)] : undefined;
    const key = byLimit ?? BY_ERROR_ID[e.errorId] ?? BY_STATUS[status];
    if (key) return { status, code: e.errorId, key, params };
  }
  // UPSTREAM: Lumi throws a plain Error when its schema refuses the metadata; see https://github.com/Lumieducation/H5P-Nodejs-library/blob/v11.0.40/packages/h5p-server/src/H5PEditor.ts (saveOrUpdateContentReturnMetaData).
  // Remove when a Lumi release throws an H5pError with a 4xx status for it.
  if (error instanceof Error && error.message === LUMI_INVALID_METADATA) {
    return { status: 400, code: 'invalid-metadata', key: 'error.badRequest', params: {} };
  }
  const status =
    typeof e.status === 'number' ? e.status : typeof e.statusCode === 'number' ? e.statusCode : 0;
  // Body parsers and busboy report size limits with status 413.
  if (status === 413) {
    const limit = typeof e.limit === 'number' ? e.limit : MAX_FILE_SIZE;
    return {
      status: 413,
      code: 'too-large',
      key: 'error.tooLarge',
      params: { maxMb: Math.ceil(limit / MB) },
    };
  }
  // WHY: body parsers (malformed JSON, wrong charset), express.static and storage guards report client errors
  // with a 4xx status; they are the request's fault, not the server's.
  if (status >= 400 && status < 500) {
    const code = typeof e.type === 'string' ? e.type : `http-${status}`;
    return { status, code, key: BY_STATUS[status] ?? 'error.badRequest', params: {} };
  }
  return { status: 500, code: 'internal', key: 'error.generic', params: {} };
}

/** The refusal whose `library` is a piece the editor names by title (D-204). */
const PIECE_REFUSAL = 'hvl:sub-content-not-allowed';

/**
 * Builds the HTTP answer for an error.
 * @param error - Anything a route threw.
 * @param locale - Language of the message.
 * @param pieceTitle - Names a refused piece as the editor's list does; without it the machine name stays.
 * @returns Status code and JSON body.
 */
export function toErrorResponse(
  error: unknown,
  locale: Locale,
  pieceTitle?: PieceTitle,
): { status: number; body: ErrorBody } {
  const described = describe(missingPackageLibraries(error) ?? error);
  const piece = described.code === PIECE_REFUSAL ? described.params.library : undefined;
  if (pieceTitle && typeof piece === 'string')
    described.params = { ...described.params, library: pieceTitle(piece, locale) };
  // WHY: a 5xx raised on purpose (Feide's Groups API is down, no PDF browser, a failed duplicate) is shown as such,
  // with its own code and message, not as a fault.
  const deliberate =
    (described.status === 503 && SERVICE_UNAVAILABLE_CODES.has(described.code)) ||
    (described.status === 503 && described.code === INSIGHT_BUSY_CODE) ||
    isDeliberateLearningDesignFault(described.code, described.status);
  const serverFault = !deliberate && (described.status < 400 || described.status >= 500);
  const { status, code, key, params } = serverFault
    ? { status: 500, code: 'internal', key: 'error.generic' as MessageKey, params: {} }
    : described;
  const findings = !serverFault && error instanceof PublishBlockedError ? { findings: error.findings } : {};
  const gone = error instanceof FilesGoneError ? goneFileErrors(error.lost, locale, pieceTitle) : undefined;
  return {
    status,
    body: {
      success: false,
      errorCode: code,
      httpStatusCode: status,
      message: t(key, params, locale),
      ...findings,
      ...(gone ? { lostFiles: gone } : {}),
    },
  };
}

/**
 * Tells whether an error is answered as a refusal (4xx), Lumi's plain Error for refused metadata included.
 * @param error - Anything thrown.
 * @returns True for a 4xx answer.
 */
export const isRefusal = (error: unknown): boolean => toErrorResponse(error, 'en').status < 500;
