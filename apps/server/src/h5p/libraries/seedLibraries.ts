/**
 * seedLibraries — installs the content types from the verified seed packages, offline and repeatably.
 *
 * Why: H5P-003 requires that a new installation (and CI) gets exactly the reviewed libraries without the Hub.
 *      The folder must hold exactly the packages that `SHA256SUMS` lists; every hash is checked before
 *      anything is installed, so one wrong or extra file stops the whole run with nothing changed. A hash proves
 *      only that a package is the one listed, so its library files are also scanned for a build machine's
 *      secrets (D-110).
 * Spec: H5P-003, H5P-011
 * Invariants:
 *   - An unlisted `.h5p` file, a listed but missing file, any hash mismatch, an unsafe archive or a library file
 *     with a build machine's secrets (names only in the error) fails before the first install, and so does a folder
 *     where a package needs a library that nothing provides, or whose packages need each other (./seedOrder.ts).
 *   - Packages are installed in file-name order, except that one waits for the package that carries a library it
 *     needs; a second run installs nothing and writes no audit rows.
 *   - Needs no network: Lumi installs from the local package files only.
 * Collaborators: ./LibraryInstaller.ts, ./sha256Sums.ts, ./packageSecretScan.ts, ./seedOrder.ts,
 *   ./SeedFolderError.ts, ./seedCli.ts.
 * Tests: apps/server/test/h5p/libraries/seedLibraries.int.test.ts,
 *   apps/server/test/h5p/libraries/seedSecretScan.int.test.ts (the secret scan before the first install),
 *   apps/server/test/h5p/libraries/seedOrder.int.test.ts (the order, and nothing installed when there is none)
 */
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { inspectZip } from '../../security/zipEntryGuard.js';
import { PackageHashMismatchError, type LibraryInstaller } from './LibraryInstaller.js';
import { LibrarySecretsFoundError, type LibrarySecretFinding } from './librarySecretFindings.js';
import { librarySecretsInPackage } from './packageSecretScan.js';
import { SeedFolderError } from './SeedFolderError.js';
import { seedOrder } from './seedOrder.js';
import { parseSha256Sums, sha256File } from './sha256Sums.js';

/** The pin list in the package folder. */
export const SHA256SUMS_FILE = 'SHA256SUMS';

/** Counts of one seed run. */
export interface SeedSummary {
  /** Packages read. */
  readonly packages: number;
  /** Libraries installed for the first time. */
  readonly installed: number;
  /** Libraries replaced by a newer patch version (Lumi leaves libraries it already has unreported). */
  readonly updated: number;
}

/** The folder's packages with their pinned hashes, in file-name order. */
async function verifiedPackages(dir: string): Promise<Map<string, string>> {
  const sums = parseSha256Sums(await readFile(join(dir, SHA256SUMS_FILE), 'utf8'));
  const present = (await readdir(dir)).filter((name) => name.toLowerCase().endsWith('.h5p')).sort();
  const unlisted = present.find((name) => !sums.has(name));
  if (unlisted) throw new SeedFolderError(`${unlisted} is not listed in ${SHA256SUMS_FILE}`);
  const missing = [...sums.keys()].find((name) => !present.includes(name));
  if (missing) throw new SeedFolderError(`${missing} is listed in ${SHA256SUMS_FILE} but missing`);
  for (const name of present) {
    if ((await sha256File(join(dir, name))) !== sums.get(name)) throw new PackageHashMismatchError(name);
  }
  return new Map(present.map((name) => [name, sums.get(name) ?? '']));
}

/** SECURITY: every package's library files, before the first install, so a finding installs nothing at all. */
async function assertPackagesFreeOfSecrets(dir: string, names: readonly string[]): Promise<void> {
  const findings: LibrarySecretFinding[] = [];
  for (const packageName of names) {
    await inspectZip(join(dir, packageName));
    for (const finding of await librarySecretsInPackage(join(dir, packageName)))
      findings.push({ ...finding, packageName });
  }
  if (findings.length > 0)
    throw new LibrarySecretsFoundError(
      findings,
      'nothing was installed; rebuild these libraries with the minimal build environment, or seed from a bundle ' +
        'built in CI',
    );
}

/**
 * Seeds the libraries from a package folder.
 * @param dir - Folder with the `.h5p` files and `SHA256SUMS`.
 * @param installer - The audited installer.
 * @returns How many packages were read and libraries installed or updated.
 * @throws SeedFolderError (also when a package cannot be read, or no order gives each one the libraries it needs),
 *   PackageHashMismatchError, ZipRejectedError (an unsafe archive) or LibrarySecretsFoundError; nothing is installed
 *   after any of them.
 */
export async function seedLibraries(dir: string, installer: LibraryInstaller): Promise<SeedSummary> {
  const packages = await verifiedPackages(dir);
  const names = [...packages.keys()];
  await assertPackagesFreeOfSecrets(dir, names);
  const counts = { installed: 0, updated: 0 };
  for (const name of await seedOrder(dir, names, installer.installed)) {
    for (const result of await installer.install(join(dir, name), name, packages.get(name) ?? '')) {
      if (result.type === 'new') counts.installed += 1;
      if (result.type === 'patch') counts.updated += 1;
    }
  }
  return { packages: packages.size, ...counts };
}
