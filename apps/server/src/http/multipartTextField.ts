/**
 * multipartTextField — reads the one text field of a multipart request that carries no file.
 *
 * Why: after a package upload H5P's editor sends the uploaded content back to be fitted to the installed type
 *      (`ajax?action=filter`), as multipart form data with one field, and opens its form only when that request
 *      is answered. The form parser of the other editor requests reads urlencoded bodies only, so the request
 *      was answered 400 and an uploaded package never opened (D-195). ./multipartUpload.ts is for a file with a
 *      few small fields and writes to disk; this reads one large field and nothing else.
 * Spec: SEC-003, SEC-005
 * Invariants:
 *   - Exactly one part is handed on: a text field with the expected name of at most `maxBytes` bytes. A longer
 *     field, a second part, a file or another name is 400 `error.badRequest`; a cut-off value is never handed on.
 *   - The parser reads a body to its end, so the whole body is capped at `maxBytes` and `ENVELOPE_BYTES`: a
 *     longer stated length is 413 `error.tooLarge` before anything is read, and a body without a stated length
 *     is read no further than the cap. The 413 closes the connection, so the rest is not read either.
 *   - Nothing is written to disk; the field is the only thing held in memory.
 *   - A request that is not multipart, or whose body is malformed or cut off, is 400; no failure leaves a
 *     rejected promise or a stream error unhandled.
 *   - A multipart request without any part reads as `undefined`, which the caller's own check refuses.
 * Collaborators: ./routes/ajaxRoutes.ts; UPSTREAM:
 *   https://github.com/h5p/h5p-editor-php-library/blob/ab2daa18bd61b19e7f8729e22eec88f3b637a868/scripts/h5peditor-selector-hub.js
 *   (`filterParameters`, the sender).
 * Tests: apps/server/test/http/multipartTextField.test.ts, apps/server/test/http/uploadedContentFilter.int.test.ts
 */
import { pipeline } from 'node:stream/promises';
import { Busboy } from '@fastify/busboy';
import type { Request } from 'express';
import { HttpError } from './HttpError.js';

/** Room around the field for the boundary lines and the part's header. */
export const ENVELOPE_BYTES = 16 * 1024;
const MB = 1024 * 1024;

/** The body chunk by chunk, up to `limit` bytes; past it `onPast` is called and the read ends. */
async function* bodyUpTo(req: Request, limit: number, onPast: () => void): AsyncGenerator<Buffer> {
  let read = 0;
  // WHY: the request is not destroyed when the read ends early, so the refusal can still be answered.
  for await (const chunk of req.iterator({ destroyOnReturn: false }) as AsyncIterable<Buffer>) {
    read += chunk.length;
    if (read > limit) return onPast();
    yield chunk;
  }
}

/**
 * Whether a request says it is multipart form data.
 * @param req - The request.
 * @returns True for a `multipart/form-data` content type.
 */
export const isMultipartForm = (req: Request): boolean =>
  /^multipart\/form-data/i.test(req.headers['content-type'] ?? '');

/**
 * Reads the single text field of a multipart request.
 * @param req - The request (not yet read by any body parser).
 * @param field - The name the field must have.
 * @param maxBytes - The longest value in bytes.
 * @returns The field's value, or `undefined` when the request holds no part.
 * @throws HttpError 400 for a request that is not multipart, is malformed or holds anything but that one field;
 *   413 `error.tooLarge` for a body longer than `maxBytes` and `ENVELOPE_BYTES` together.
 * @spec SEC-005
 */
export async function readMultipartField(
  req: Request,
  field: string,
  maxBytes: number,
): Promise<string | undefined> {
  if (!isMultipartForm(req)) throw new HttpError(400, 'error.badRequest');
  const limit = maxBytes + ENVELOPE_BYTES;
  const tooLarge = (): HttpError => {
    // WHY: the server would read the rest of the body to keep the connection for a next request.
    req.res?.setHeader('Connection', 'close');
    return new HttpError(413, 'error.tooLarge', { maxMb: Math.ceil(maxBytes / MB) });
  };
  // SECURITY: the parser reads to the end of the body whatever its limits skip, so the body itself is capped.
  if (Number(req.headers['content-length']) > limit) throw tooLarge();
  let value: string | undefined;
  let refused = false;
  let past = false;
  const refuse = () => void (refused = true);
  try {
    const busboy = Busboy({
      headers: { ...req.headers, 'content-type': req.headers['content-type'] ?? '' },
      // SECURITY: no file part is handed on (`files: 0` skips it), and a second part of any kind is refused below.
      limits: { files: 0, fields: 1, fieldSize: maxBytes, parts: 1 },
    });
    busboy.on('filesLimit', refuse).on('fieldsLimit', refuse).on('partsLimit', refuse);
    busboy.on('field', (name, text, _nameCut, valueCut) => {
      if (valueCut || name !== field) refuse();
      else value = text;
    });
    await pipeline(
      bodyUpTo(req, limit, () => void (past = true)),
      busboy,
    );
  } catch {
    throw past ? tooLarge() : new HttpError(400, 'error.badRequest');
  }
  if (past) throw tooLarge();
  if (refused) throw new HttpError(400, 'error.badRequest');
  return value;
}
