/**
 * packageEntries — lists what a `.h5p` package holds, so a test can compare two packages.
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
import { openZip, readEntries } from '../../src/security/zipEntryGuard.js';

/** One file of a package. */
export interface PackageEntry {
  readonly name: string;
  readonly size: number;
  readonly checksum: number;
}

/**
 * Lists the entries of a package.
 * @param archive - The bytes of the package.
 * @returns Every entry, in order.
 * @spec H5P-006
 */
export async function packageEntriesOf(archive: Buffer): Promise<PackageEntry[]> {
  const dir = mkdtempSync(join(tmpdir(), 'package-download-'));
  try {
    writeFileSync(join(dir, 'export.h5p'), archive);
    const entries: PackageEntry[] = [];
    for await (const entry of readEntries(await openZip(join(dir, 'export.h5p'))))
      entries.push({ name: entry.fileName, size: entry.uncompressedSize, checksum: entry.crc32 });
    return entries;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
