/**
 * Tests for unpacking a package with the reader of the archive check: Lumi's choice of entries is kept, the files
 * are the ones Lumi's own unpacking writes for an ordinary package, a damaged or mis-declared entry stops the
 * unpacking, the total limit holds, and the package file is closed within seconds of a refusal, also when an
 * entry's file cannot be created: the zip reader closes it in the background, so the tests wait for the close.
 *
 * Spec: SEC-005, SEC-003
 */
import { randomBytes } from 'node:crypto';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import {
  extractCheckedPackage,
  type PackageParts,
} from '../../../src/h5p/libraries/checkedPackageReading.js';
import { PackageImporter } from '../../../src/h5p/lumiInternals.js';
import { breakLocalHeader, damageEntry, declareSize } from '../../support/damagedPackage.js';
import { buildH5pPackage, removeBuiltPackages } from '../../support/h5pPackageBuilder.js';
import { canListOpenFiles, expectNoOpenFiles } from '../../support/openFiles.js';

const MC = { machineName: 'H5P.MultiChoice', minorVersion: 16, patchVersion: 5, runnable: true };
const ALL: PackageParts = { includeContent: true, includeLibraries: true, includeMetadata: true };
const SVG = '<svg xmlns="http://www.w3.org/2000/svg"/>';
const folders: string[] = [];

/** Every file under `dir`, as `relative path -> content`. */
function filesIn(dir: string, root = dir): Record<string, string> {
  const found: Record<string, string> = {};
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) Object.assign(found, filesIn(path, root));
    else found[relative(root, path)] = readFileSync(path, 'utf8');
  }
  return found;
}

function target(): string {
  const dir = mkdtempSync(join(tmpdir(), 'checked-unpack-'));
  folders.push(dir);
  return dir;
}

const ordinary = () =>
  buildH5pPackage({
    main: MC,
    params: { question: 'Kva?', media: { path: 'images/a.svg', mime: 'image/svg+xml' } },
    files: { 'content/images/a.svg': SVG, 'content/.hidden': 'x', 'content/_private.txt': 'x' },
  });

afterAll(() => {
  removeBuiltPackages();
  folders.forEach((dir) => rmSync(dir, { recursive: true, force: true }));
});

describe('[SEC-005] unpacking a package with the reader that checked it', () => {
  it('[SEC-005] unpacks the parts that are asked for, and never a hidden file', async () => {
    // Arrange
    const pkg = await ordinary();
    const [content, libraries, metadata, nothing] = [target(), target(), target(), target()];
    // Act
    await extractCheckedPackage(pkg, content, { includeContent: true });
    await extractCheckedPackage(pkg, libraries, { includeLibraries: true });
    await extractCheckedPackage(pkg, metadata, { includeMetadata: true });
    await extractCheckedPackage(pkg, nothing);
    // Assert
    expect(Object.keys(filesIn(content)).sort()).toEqual(['content/content.json', 'content/images/a.svg']);
    expect(Object.keys(filesIn(libraries)).every((name) => name.startsWith('H5P.MultiChoice-1.16/'))).toBe(
      true,
    );
    expect(Object.keys(filesIn(libraries))).toContain('H5P.MultiChoice-1.16/library.json');
    expect(Object.keys(filesIn(metadata))).toEqual(['h5p.json']);
    expect(filesIn(nothing)).toEqual({});
  });

  it('[SEC-003] writes the files Lumi’s own unpacking writes for an ordinary package', async () => {
    // Arrange: Lumi's function as it is before any editor of this process replaces it
    const lumiExtract = PackageImporter.extractPackage.bind(PackageImporter);
    const pkg = await ordinary();
    const [ours, lumis] = [target(), target()];
    // Act
    await extractCheckedPackage(pkg, ours, ALL);
    await lumiExtract(pkg, lumis, ALL as Required<PackageParts>);
    // Assert
    expect(PackageImporter.extractPackage.toString()).toContain('yauzl_promise');
    expect(filesIn(ours)).toEqual(filesIn(lumis));
    expect(Object.keys(filesIn(ours)).length).toBeGreaterThan(4);
  });

  it('[SEC-005] an entry that cannot be read, or that declares another size than it has, stops the unpacking', async () => {
    // Arrange: a large file, damaged in one package and mis-declared in another
    const files = { 'content/images/large.bin': randomBytes(512 * 1024).toString('base64') };
    const damaged = await buildH5pPackage({ main: MC, files }, 'damaged.h5p');
    await damageEntry(damaged, 'content/images/large.bin');
    const misdeclared = await buildH5pPackage({ main: MC, files }, 'misdeclared.h5p');
    declareSize(misdeclared, 'content/images/large.bin', 1000);
    // Act
    const outcomes = await Promise.allSettled([
      extractCheckedPackage(damaged, target(), ALL),
      extractCheckedPackage(misdeclared, target(), ALL),
    ]);
    // Assert
    expect(outcomes).toMatchObject([
      { status: 'rejected', reason: { messageKey: 'upload.archive.unreadable' } },
      { status: 'rejected', reason: { messageKey: 'upload.archive.unreadable' } },
    ]);
    if (canListOpenFiles) await expectNoOpenFiles('.h5p');
  });

  it('[SEC-005] a name that is a file and a folder in one package stops the unpacking as unreadable', async () => {
    const clash = { 'content/x/y.txt': 'in the folder', 'content/x': 'the file' };
    const reversed = { 'content/z': 'the file', 'content/z/y.txt': 'in the folder' };
    for (const files of [clash, reversed]) {
      const unpacking = extractCheckedPackage(await buildH5pPackage({ main: MC, files }), target(), ALL);
      await expect(unpacking).rejects.toMatchObject({ messageKey: 'upload.archive.unreadable' });
    }
    if (canListOpenFiles) await expectNoOpenFiles('.h5p');
  });

  it('[SEC-005] never writes more bytes in all than the total limit', async () => {
    // Arrange
    const files = { 'content/a.txt': 'a'.repeat(600), 'content/b.txt': 'b'.repeat(600) };
    const pkg = await buildH5pPackage({ main: MC, files });
    const dir = target();
    // Act
    const unpacking = extractCheckedPackage(pkg, dir, { includeContent: true }, { maxTotalSize: 1000 });
    // Assert
    await expect(unpacking).rejects.toMatchObject({ messageKey: 'upload.archive.totalTooLarge' });
    const written = Object.values(filesIn(dir)).reduce((sum, text) => sum + text.length, 0);
    expect(written).toBeLessThanOrEqual(1000);
    if (canListOpenFiles) await expectNoOpenFiles('.h5p');
  });

  it('[SEC-005] an entry that cannot be opened leaves no file of the target folder open', async () => {
    // Arrange: the entry is listed, but the header before its data is broken
    const files = { 'content/images/large.bin': randomBytes(512 * 1024) };
    const pkg = await buildH5pPackage({ main: MC, files }, 'unopenable.h5p');
    await breakLocalHeader(pkg, 'content/images/large.bin');
    // Act
    const unpacking = extractCheckedPackage(pkg, target(), ALL);
    // Assert
    await expect(unpacking).rejects.toMatchObject({ messageKey: 'upload.archive.unreadable' });
    if (canListOpenFiles) await expectNoOpenFiles('checked-unpack-');
    if (canListOpenFiles) await expectNoOpenFiles('unopenable.h5p');
  });

  it('[SEC-005] a name too long for the file system stays a server error and leaves the package closed', async () => {
    const files = { [`content/images/${'a'.repeat(300)}.png`]: randomBytes(1024 * 1024) };
    const pkg = await buildH5pPackage({ main: MC, files }, 'long-name.h5p');
    await expect(extractCheckedPackage(pkg, target(), ALL)).rejects.toMatchObject({ code: 'ENAMETOOLONG' });
    if (canListOpenFiles) await expectNoOpenFiles('long-name.h5p');
  });

  it('[SEC-005] an entry whose file cannot be created leaves the package closed', async () => {
    // Arrange
    // WHY: random and 1 MB large, because zeros compress to nothing and the reader takes in a small entry at once,
    // to its end; the abandoned stream then holds nothing open.
    const files = { 'content/images/a\0b.png': randomBytes(1024 * 1024) };
    const pkg = await buildH5pPackage({ main: MC, files }, 'zero-byte.h5p');
    // Act
    const unpacking = extractCheckedPackage(pkg, target(), ALL);
    // Assert
    await expect(unpacking).rejects.toMatchObject({ messageKey: 'upload.archive.unreadable' });
    if (canListOpenFiles) await expectNoOpenFiles('zero-byte.h5p');
  });

  it('[SEC-005] an entry whose file cannot be created leaves no error of its data unhandled', async () => {
    // Arrange: the entry unpacks to more bytes than it declares, so its stream fails when it is read
    const name = 'content/files/a\0b.txt';
    const files = { [name]: randomBytes(2000) };
    const pkg = await buildH5pPackage({ main: MC, files }, 'zero-byte-damaged.h5p');
    declareSize(pkg, name, 100);
    // WHY: Vitest reports an unhandled error as an error of the run, not of the test, so the test listens itself.
    const unhandled: string[] = [];
    const collect = (error: Error) => void unhandled.push(String(error.message));
    const others = process.listeners('uncaughtException');
    process.removeAllListeners('uncaughtException').on('uncaughtException', collect);
    try {
      // Act
      const unpacking = extractCheckedPackage(pkg, target(), ALL);
      // Assert
      await expect(unpacking).rejects.toMatchObject({ messageKey: 'upload.archive.unreadable' });
      await new Promise((resolve) => setTimeout(resolve, 500));
    } finally {
      process.off('uncaughtException', collect);
      others.forEach((listener) => process.on('uncaughtException', listener));
    }
    expect(unhandled).toEqual([]);
  });
});
