/**
 * contentSaveBodies — reads the bodies that carry an activity's parameters: a save, «Lagre som ny versjon» and
 * the editor's request to have uploaded content fitted. Their shape, and that what they hold is within the limits
 * for one activity.
 *
 * Why: the body is the first place an activity's parameters arrive, and everything after it reads them: the
 *      publish gate's validator, the sub-content policy, Lumi's cleaning. The shape and the size are therefore
 *      settled here, before any of them runs (D-126).
 * Spec: H5P-006, SEC-005, PROD-012, PROD-013
 * Invariants:
 *   - A save body is `{ library: string, params: { params: object, metadata: object },
 *     confirmLearnerStateReset?: boolean, basedOn?: string }`; a copy body is `{ params: object, metadata: object }`. Anything else
 *     is 400 `error.badRequest`.
 *   - Parameters or metadata past a limit of ../../h5p/semantics/contentBudget.ts are 400
 *     `hvl:content-too-large`, before anything else reads them.
 *   - Content sent to be fitted (`action=filter`; H5P's editor sends it after a package upload) is a form field
 *     `libraryParameters` holding JSON `{ library: string, params: object, metadata: object }`. Anything else is
 *     400 `error.badRequest`. Its limits are held where it is fitted (../../h5p/editorFormReads.ts).
 * Collaborators: ./contentRoutes.ts, ./ajaxRoutes.ts, ../../h5p/semantics/contentBudget.ts, ../HttpError.ts.
 * Tests: apps/server/test/http/contentSave.int.test.ts, apps/server/test/http/contentBudget.int.test.ts,
 *   apps/server/test/http/uploadedContentFilter.int.test.ts
 */
import type { ContentParameters, IContentMetadata } from '@lumieducation/h5p-server';
import type { UploadedContent } from '../../h5p/editorFormReads.js';
import { assertContentBudget } from '../../h5p/semantics/contentBudget.js';
import type { SaveChoice } from '../../learningDesign/safeEditing/LearnerStateGate.js';
import { HttpError } from '../HttpError.js';

/** What H5P's editor gives as `content.params`. */
export interface EditedContent {
  readonly params: ContentParameters;
  readonly metadata: IContentMetadata;
}

/** A save as the editor page sends it. */
export interface SaveRequest extends EditedContent {
  readonly library: string;
  /** The author's answer to the save choice dialog (PROD-013). */
  readonly choice: SaveChoice;
  /** The fingerprint of the stored version the form builds on; undefined from a client that does not send one. */
  readonly basedOn: string | undefined;
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * Reads `{ params, metadata }` as H5P's editor gives them.
 * @param value - The body of a copy, or `params` of a save body.
 * @returns The parameters and the metadata.
 * @throws HttpError 400 `error.badRequest` for another shape; H5pError 400 `hvl:content-too-large` past a limit.
 * @spec SEC-005
 */
export function editedContent(value: unknown): EditedContent {
  if (!isObject(value) || !isObject(value.params) || !isObject(value.metadata)) {
    throw new HttpError(400, 'error.badRequest');
  }
  // SECURITY: first, so the validator, the policy and Lumi only ever read content within the limits (D-126).
  assertContentBudget(value.params);
  assertContentBudget(value.metadata);
  return { params: value.params, metadata: value.metadata as unknown as IContentMetadata };
}

/**
 * Reads the body of a save.
 * @param body - `req.body`.
 * @returns The library, the parameters, the metadata, the save choice and what the form builds on.
 * @throws HttpError 400 `error.badRequest` for another shape; H5pError 400 `hvl:content-too-large` past a limit.
 * @spec H5P-006
 */
export function saveRequest(body: unknown): SaveRequest {
  if (!isObject(body) || typeof body.library !== 'string') throw new HttpError(400, 'error.badRequest');
  const confirm = body.confirmLearnerStateReset;
  if (confirm !== undefined && typeof confirm !== 'boolean') throw new HttpError(400, 'error.badRequest');
  const choice = { confirmLearnerStateReset: confirm === true };
  const { basedOn } = body;
  if (basedOn !== undefined && typeof basedOn !== 'string') throw new HttpError(400, 'error.badRequest');
  return { library: body.library, ...editedContent(body.params), choice, basedOn };
}

/**
 * Reads the content the editor sends to have fitted (after a package upload).
 * @param body - The form body of `action=filter`; `libraryParameters` is JSON `{ library, params, metadata }`.
 * @returns The library's name as written, the parameters and the metadata.
 * @throws HttpError 400 `error.badRequest` for a field that is missing, is no JSON or has another shape.
 * @spec SEC-005
 */
export function filterRequest(body: unknown): UploadedContent {
  const field = isObject(body) ? body.libraryParameters : undefined;
  let sent: unknown;
  try {
    sent = typeof field === 'string' ? JSON.parse(field) : undefined;
  } catch {
    sent = undefined; // WHY: no JSON, or nested too deep for the parser: refused below like any other shape.
  }
  if (
    !isObject(sent) ||
    typeof sent.library !== 'string' ||
    !isObject(sent.params) ||
    !isObject(sent.metadata)
  )
    throw new HttpError(400, 'error.badRequest');
  return { library: sent.library, params: sent.params, metadata: sent.metadata };
}
