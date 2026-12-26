/**
 * packageDownloadRoutes — sends an activity as a `.h5p` package.
 *
 * Why: the person who may download an activity gets it as a file they can keep or take to another H5P site. The
 *      package is written while it is sent, so it can fail, and its reader can leave, at any moment; the route tells
 *      a refusal, a fault and a reader who left apart.
 * Spec: H5P-006, NFR-002, NFR-006
 * Auth: portal — a signed-in person whom the permission system lets download the activity; an ltik (Canvas) is
 *   refused before it comes here (../../lti/ltikScope.ts).
 * Invariants:
 *   - The answer is always a download (`attachment`, `nosniff`) named after the content ID, never a title.
 *   - The route answers only when the package has its first bytes, so until then a refusal, an unknown activity or a
 *     fault is the ordinary JSON error (../h5pErrorHandler.ts). A package that is over without bytes is a fault.
 *   - Lumi's exporter never gets the response. It writes to a stream between the two, which ../sendStream.ts sends: a
 *     reader who leaves is no error, and a package that fails on the way is one error and a cut answer.
 *   - Whatever stops the package while it is sent is a fault (../../h5p/PackageFailedError.ts), also an error with the
 *     status of a refusal.
 *   - The sending starts with the first bytes, never when Lumi's exporter says it is done: if the exporter said so
 *     only once the package is written, it would wait for a reader and the route for the exporter.
 *   - When a reader leaves, also before the first bytes, ../sendStream.ts closes that stream, which closes every file
 *     of the package (../../h5p/packageFiles.ts). The route itself never closes it for a reader who left.
 * Collaborators: ../createH5pRouter.ts (mounts it), Lumi's H5PAjaxEndpoint, ../../h5p/permissionCheckedExporter.ts
 *   (writes the package), ../../h5p/PackageFailedError.ts, ../sendStream.ts, ../h5pErrorHandler.ts, ../routeParams.ts.
 * Tests: apps/server/test/http/contentSave.int.test.ts, apps/server/test/http/packageDownload.int.test.ts,
 *   apps/server/test/http/packageDownloadLeaving.int.test.ts, apps/server/test/http/packageDownloadFaults.int.test.ts,
 *   apps/server/test/http/userFileSenders.test.ts
 */
import { once } from 'node:events';
import { PassThrough } from 'node:stream';
import { Router } from 'express';
import { asAccountUser } from '../../h5p/HvlH5pUser.js';
import { PackageFailedError } from '../../h5p/PackageFailedError.js';
import { requireActor } from '../h5pLocals.js';
import type { H5pRouteDeps } from '../h5pRouteDeps.js';
import { contentIdParam } from '../routeParams.js';
import { sendStream } from '../sendStream.js';

/**
 * Starts writing a package and waits for its first bytes.
 * @param write - Writes the package to the stream it is given.
 * @returns The package, to be sent at once.
 * @throws What stopped the package before its first bytes.
 */
async function startedPackage(write: (output: PassThrough) => Promise<void>): Promise<PassThrough> {
  const output = new PassThrough();
  write(output).catch((error: unknown) => {
    output.destroy(error instanceof Error ? error : new Error('the package failed', { cause: error }));
  });
  // WHY: a reader who leaves meanwhile is left to `sendStream`: until the first bytes no file of the package is open,
  // and it tells a reader who left from a package that failed by which of the two closed first, so a package this
  // route closed for them would be logged as a fault.
  // WHY: an output that is closed without an error reports no more than its close. The wait that is not over yet keeps
  // listening for an error, so one raised between the first bytes and the sending is handled.
  await Promise.race([once(output, 'readable'), once(output, 'close')]);
  // WHY: an output that ends without bytes also reports that it can be read, and is not always closed by then.
  if (output.destroyed || output.readableLength === 0)
    throw output.errored ?? new Error('the package was over before its first bytes');
  return output;
}

/**
 * Builds the package download route.
 * @param deps - Lumi's AJAX endpoint, whose editor writes the package and asks for the permission.
 * @returns A router for `/download/:contentId`.
 * @spec H5P-006, NFR-002
 */
export function packageDownloadRoutes(deps: Pick<H5pRouteDeps, 'ajax'>): Router {
  const router = Router();
  router.get('/download/:contentId', async (req, res) => {
    const user = asAccountUser(requireActor(res));
    const contentId = contentIdParam(req);
    const file = await startedPackage((output) => deps.ajax.getDownload(contentId, user, output));
    // WHY: the ID is a UUID (checked by the permission system); a title could carry header-breaking characters.
    res.set({
      'Content-Type': 'application/zip',
      'Content-Disposition': `attachment; filename="${encodeURIComponent(contentId)}.h5p"`,
      'X-Content-Type-Options': 'nosniff',
    });
    // WHY: once the answer has begun the person can no longer be told that something is not there or not theirs, so an
    // error with such a status is a package cut short, which the log must show as a fault.
    await sendStream(res, file).catch((error: unknown) => {
      throw PackageFailedError.from(error);
    });
  });
  return router;
}
