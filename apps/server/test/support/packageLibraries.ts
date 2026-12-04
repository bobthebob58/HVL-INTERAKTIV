/**
 * packageLibraries — the library folders each seed package holds (`H5P.Name-major.minor`), read from the packages'
 * file lists, so a test can say what the server installs without installing it.
 *
 * Why: the editor offers a piece only when its exact version is installed, and the seed path installs every library
 *      folder of every package (Lumi's `installLibrariesFromPackage`). The piece register (D-204) is held to this.
 * Spec: H5P-002, H5P-003
 * Invariants:
 *   - A folder is a top-level directory of the package other than `content`; `h5p.json` is not one.
 *   - Only the file names are read, never the files.
 * Collaborators: ./realPackages.ts (where the packages are).
 * Tests: apps/server/test/h5p/semantics/pieceRegister.test.ts
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fromBuffer, type Entry, type ZipFile } from 'yauzl';
import { REAL_PACKAGES_DIR } from './realPackages.js';

const topFolders = (buffer: Buffer): Promise<Set<string>> =>
  new Promise((resolvePromise, reject) => {
    fromBuffer(buffer, { lazyEntries: true }, (error, zip?: ZipFile) => {
      if (error || !zip) return reject(error ?? new Error('not a zip'));
      const folders = new Set<string>();
      zip.on('entry', (entry: Entry) => {
        const [first, ...rest] = entry.fileName.split('/');
        if (first && rest.length > 0 && first !== 'content') folders.add(first);
        zip.readEntry();
      });
      zip.on('end', () => resolvePromise(folders));
      zip.on('error', reject);
      zip.readEntry();
    });
  });

/**
 * The library folders of every seed package.
 * @returns Package file name → its library folders, sorted by file name.
 */
export async function packageLibraryFolders(): Promise<Map<string, Set<string>>> {
  const files = readdirSync(REAL_PACKAGES_DIR)
    .filter((file) => file.endsWith('.h5p'))
    .sort();
  const found = new Map<string, Set<string>>();
  for (const file of files) found.set(file, await topFolders(readFileSync(join(REAL_PACKAGES_DIR, file))));
  return found;
}
