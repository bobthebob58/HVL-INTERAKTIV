/**
 * openFiles — tells a test which files the server process still holds open.
 *
 * Why: a request that fails must let go of its files; a file that is deleted while still held open keeps its disk
 *      space until the process ends (SEC-005). The in-process test server shares the test's process, so the
 *      process's own descriptor table shows what a request left behind.
 * Spec: SEC-005, H5P-004
 * Invariants:
 *   - Reads Linux's `/proc/self/fd`; on a platform without it `canListOpenFiles` is false and tests skip.
 *   - A descriptor that closes while the list is read is left out, never an error.
 *   - Where the code under test awaits its own close, a test reads the immediate list (`openFilesUnder`); where the
 *     zip reader closes the file, it waits with `expectNoOpenFiles`.
 * Collaborators: none.
 * Tests: used by apps/server/test/h5p/libraries/checkedPackageReading.test.ts,
 *   apps/server/test/http/packageImportOpenFiles.int.test.ts, apps/server/test/http/multipartUpload.test.ts,
 *   apps/server/test/http/abandonedDownloads.int.test.ts and ./packageDownloads.ts
 */
import { existsSync, readdirSync, readlinkSync } from 'node:fs';
import { expect } from 'vitest';

const FD_DIR = '/proc/self/fd';

/** True where the process's open files can be listed. */
export const canListOpenFiles = existsSync(FD_DIR);

/**
 * Lists what the process's descriptors point at.
 * @returns One entry per open descriptor, e.g. `/tmp/hvli-upload-ab12/upload.h5p (deleted)`.
 */
export function openFileTargets(): string[] {
  const targets: string[] = [];
  for (const fd of readdirSync(FD_DIR)) {
    try {
      targets.push(readlinkSync(`${FD_DIR}/${fd}`));
    } catch {
      // The descriptor closed between the listing and the read.
    }
  }
  return targets;
}

/**
 * Lists the open files whose path contains a marker.
 * @param marker - Part of the path, e.g. `hvli-upload-`.
 * @returns The matching targets; empty when nothing with that path is held open.
 */
export const openFilesUnder = (marker: string): string[] =>
  openFileTargets().filter((target) => target.includes(marker));

/**
 * Waits, for at most five seconds, until no open file's path contains a marker, and fails the test if one still does.
 * @param marker - Part of the path, e.g. `hvli-upload-`.
 */
export async function expectNoOpenFiles(marker: string): Promise<void> {
  // WHY: the zip reader's close() only asks for the file to be closed; Node's thread pool closes it a moment after
  // the call has been answered. A file that is really left open never leaves the list.
  await expect
    .poll(() => openFilesUnder(marker), {
      timeout: 5000,
      message: `a file under ${marker} is still open`,
    })
    .toEqual([]);
}
