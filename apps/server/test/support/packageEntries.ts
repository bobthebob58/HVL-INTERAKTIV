/**
 * packageEntries — lists what a `.h5p` package holds, so a test can compare two packages, and reads one of its JSON files.
 *
 * Why: two packages of the same activity differ in their bytes (the archive keeps times), so they are compared entry by
 *      entry.
 * Spec: H5P-006
 * Invariants: the entries come in the order of the package; the file written for the zip reader is always removed.
 * Collaborators: ../../src/security/zipEntryGuard.ts (reads the package).
 * Tests: used by apps/server/test/http/packageDownload.int.test.ts and
 *   apps/server/test/h5p/permissionCheckedExporter.int.test.ts
 */
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openZip, readEntries, readEntryBytes } from '../../src/security/zipEntryGuard.js';

/** One file of a package. */
export interface PackageEntry {
  readonly name: string;
  readonly size: number;
  readonly checksum: number;
}

type Zip = Awaited<ReturnType<typeof openZip>>;

/** Opens the bytes of a package as a zip for `read`, and removes the file written for it. */
async function withPackage<T>(archive: Buffer, read: (zip: Zip) => Promise<T>): Promise<T> {
  const dir = mkdtempSync(join(tmpdir(), 'package-download-'));
  try {
    writeFileSync(join(dir, 'export.h5p'), archive);
    return await read(await openZip(join(dir, 'export.h5p')));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/**
 * Lists the entries of a package.
 * @param archive - The bytes of the package.
 * @returns Every entry, in order.
 * @spec H5P-006
 */
export const packageEntriesOf = (archive: Buffer): Promise<PackageEntry[]> =>
  withPackage(archive, async (zip) => {
    const entries: PackageEntry[] = [];
    for await (const entry of readEntries(zip))
      entries.push({ name: entry.fileName, size: entry.uncompressedSize, checksum: entry.crc32 });
    return entries;
  });

/**
 * Reads a JSON file of a package.
 * @param archive - The bytes of the package.
 * @param name - The entry, e.g. `content/content.json`.
 * @returns Its parsed content; undefined when the package holds no such entry.
 * @spec H5P-006
 */
export const packageJsonOf = (archive: Buffer, name: string): Promise<unknown> =>
  withPackage(archive, async (zip) => {
    let found: unknown;
    for await (const entry of readEntries(zip))
      if (entry.fileName === name) found = JSON.parse(String(await readEntryBytes(zip, entry)));
    return found;
  });
