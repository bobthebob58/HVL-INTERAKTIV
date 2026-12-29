/**
 * libraryFileStreams — gives every library file's stream that the editor answers an error listener.
 *
 * Why: the route that serves library files gets its stream from Lumi, which waits for the file's stats and its stream
 *      together. A stream that fails before the route is handed it would have no listener, and an error nobody
 *      listens for ends the server.
 * Spec: H5P-004, NFR-002
 * Invariants:
 *   - After `listenToLibraryFileStreams`, a library file that cannot be opened or read cannot end the server through
 *     a stream that the editor's `getLibraryFileStream` answered.
 *   - The listener does nothing else: a reader who listens gets the error too, and one who does not is told nothing.
 *   - Only that method of that editor changes; the streams of its library manager and library storage are as they are.
 * Collaborators: ./H5pEditorFactory.ts (the caller), Lumi's H5PAjaxEndpoint.getLibraryFile (the method's one user),
 *   ../http/routes/staticRoutes.ts (sends the streams), ../server/processFaults.ts (ends the server on such an error).
 * Tests: apps/server/test/h5p/libraryFileStreams.test.ts, apps/server/test/h5p/H5pFactories.test.ts
 */
import type { H5PEditor } from '@lumieducation/h5p-server';

/**
 * Replaces the editor's `getLibraryFileStream` with one that listens for the stream's error before answering it.
 * @param editor - The editor, right after construction.
 * @spec NFR-002
 */
export function listenToLibraryFileStreams(editor: Pick<H5PEditor, 'getLibraryFileStream'>): void {
  const open = editor.getLibraryFileStream.bind(editor);
  editor.getLibraryFileStream = async (library, filename) => {
    const stream = await open(library, filename);
    // UPSTREAM: https://github.com/Lumieducation/H5P-Nodejs-library/blob/v11.0.40/packages/h5p-server/src/H5PAjaxEndpoint.ts
    // (getLibraryFile waits for the file's stats and its stream together). A file that fails to open meanwhile would
    // raise an error nobody listens for. This module can be removed when getLibraryFile itself listens to the stream
    // it opens, or opens it only after the stats.
    return stream.on('error', () => {});
  };
}
