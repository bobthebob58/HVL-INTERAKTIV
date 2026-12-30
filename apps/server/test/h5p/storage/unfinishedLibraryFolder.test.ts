/**
 * Unit tests for a library folder that a cut-off install left without `library.json`: the next install of that library
 * removes it and goes on. No other folder is touched, and a fault while looking or removing reaches the caller. Until
 * then the folder counts as no library, so the lists the player and the editor start from hold the other libraries.
 *
 * Spec: H5P-003, H5P-004
 */
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import * as fsPromises from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { LibraryManager, LibraryName, type ILibraryMetadata } from '@lumieducation/h5p-server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ReinstallableLibraryStorage } from '../../../src/h5p/storage/ReinstallableLibraryStorage.js';
import { createLibraryStorage } from '../../../src/h5p/storage/libraryStorageFactory.js';

vi.mock('node:fs/promises', async (original) => ({ ...(await original<typeof fsPromises>()) }));

const FOLDER = 'H5P.Any-1.2';
const NAME = new LibraryName('H5P.Any', 1, 2);
const METADATA = {
  title: 'Any',
  machineName: 'H5P.Any',
  majorVersion: 1,
  minorVersion: 2,
  patchVersion: 3,
  runnable: 1,
} as ILibraryMetadata;
const REFUSED = { errorId: 'storage-file-implementations:install-library-already-installed' };

let root: string;
let libraries: string;
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'h5p-unfinished-'));
  libraries = join(root, 'libraries');
  mkdirSync(libraries);
});
afterEach(() => {
  vi.restoreAllMocks();
  rmSync(root, { recursive: true, force: true });
});

/** A folder below the library folder with these files. */
const folder = (name: string, files: Record<string, string> = {}): string => {
  const path = join(libraries, name);
  mkdirSync(path);
  for (const [file, text] of Object.entries(files)) writeFileSync(join(path, file), text);
  return path;
};
const add = (metadata: ILibraryMetadata = METADATA) =>
  createLibraryStorage(libraries).addLibrary(metadata, false);

describe('[H5P-004] a library folder without library.json', () => {
  it('[H5P-003] Lumi’s install of that library replaces the folder, and the library is complete', async () => {
    // Arrange: the folder of a cut-off install, with a file no version of the library has, and the unpacked library
    folder(FOLDER, { 'left-over.js': 'x' });
    const unpacked = join(root, FOLDER);
    mkdirSync(unpacked);
    writeFileSync(join(unpacked, 'library.json'), JSON.stringify(METADATA));
    writeFileSync(join(unpacked, 'semantics.json'), '[]');
    const manager = new LibraryManager(createLibraryStorage(libraries));
    const before = await manager.libraryExists(NAME);
    // Act
    const result = await manager.installFromDirectory(unpacked);
    // Assert
    expect(before).toBe(false);
    expect(result).toMatchObject({ type: 'new' });
    expect(await manager.libraryExists(NAME)).toBe(true);
    expect(readdirSync(join(libraries, FOLDER)).sort()).toEqual(['library.json', 'semantics.json']);
  });

  it('[H5P-004] only the folder of the library being installed goes; another unfinished one stays', async () => {
    // Arrange
    folder(FOLDER);
    folder('H5P.Any-1.3', { 'a.js': 'x' });
    folder('H5P.Anyone-1.2', { 'a.js': 'x' });
    // Act
    await add();
    // Assert
    expect(existsSync(join(libraries, FOLDER, 'library.json'))).toBe(true);
    expect(readdirSync(join(libraries, 'H5P.Any-1.3'))).toEqual(['a.js']);
    expect(readdirSync(join(libraries, 'H5P.Anyone-1.2'))).toEqual(['a.js']);
  });

  it.each([
    ['a whole library.json', JSON.stringify(METADATA)],
    ['an empty library.json', ''],
  ])('[H5P-004] a folder with %s is never removed: the install is refused as before', async (_what, text) => {
    // Arrange
    const path = folder(FOLDER, { 'library.json': text, 'a.js': 'x' });
    // Act and assert
    await expect(add()).rejects.toMatchObject(REFUSED);
    expect(readFileSync(join(path, 'library.json'), 'utf8')).toBe(text);
    expect(readdirSync(path).sort()).toEqual(['a.js', 'library.json']);
  });

  it('[H5P-004] a link or a file in the folder’s place is left alone, and so is what a link points at', async () => {
    // Arrange
    const outside = join(root, 'outside');
    mkdirSync(outside);
    writeFileSync(join(outside, 'keep.txt'), 'x');
    symlinkSync(outside, join(libraries, FOLDER));
    writeFileSync(join(libraries, 'H5P.File-1.2'), 'x');
    // Act and assert
    await expect(add()).rejects.toMatchObject(REFUSED);
    await expect(add({ ...METADATA, machineName: 'H5P.File' })).rejects.toMatchObject(REFUSED);
    expect(readdirSync(outside)).toEqual(['keep.txt']);
    expect(readdirSync(libraries).sort()).toEqual([FOLDER, 'H5P.File-1.2']);
  });

  it('[H5P-004] a name that would leave the library folder is refused before anything is looked at', async () => {
    // Arrange
    const outside = join(root, 'x-1.2');
    mkdirSync(outside);
    // Act and assert
    await expect(add({ ...METADATA, machineName: '../x' })).rejects.toThrow();
    expect(existsSync(outside)).toBe(true);
  });

  it('[H5P-004] it is in no list of installed libraries, and the other libraries are', async () => {
    // Arrange
    folder(FOLDER, { 'a.js': 'x' });
    const other = { ...METADATA, machineName: 'H5P.Other', addTo: { player: {} } };
    folder('H5P.Other-1.2', { 'library.json': JSON.stringify(other) });
    const storage = createLibraryStorage(libraries);
    // Act
    const [all, ofOneName, addons, dependents] = [
      await storage.getInstalledLibraryNames(),
      await storage.getInstalledLibraryNames('H5P.Any'),
      await storage.listAddons?.(),
      await storage.getAllDependentsCount(),
    ];
    // Assert
    expect(all.map((library) => library.machineName)).toEqual(['H5P.Other']);
    expect(ofOneName).toEqual([]);
    expect(addons).toHaveLength(1);
    expect(dependents).toEqual({});
  });

  it('[H5P-004] it is told once, whichever list finds it, and again after it was whole or gone', async () => {
    // Arrange
    const told: string[] = [];
    const storage = new ReinstallableLibraryStorage(libraries, (name) => told.push(name));
    const file = join(folder(FOLDER), 'library.json');
    const list = async () => {
      await storage.getInstalledLibraryNames();
      await storage.getInstalledLibraryNames('H5P.Any');
      await storage.getInstalledLibraryNames('H5P.Other');
      return told.length;
    };
    // Act
    const first = [await list(), await list()];
    writeFileSync(file, JSON.stringify(METADATA));
    const whole = await list();
    rmSync(file);
    const again = await list();
    rmSync(join(libraries, FOLDER), { recursive: true });
    await list();
    folder(FOLDER);
    const afterGone = await list();
    // Assert
    expect([...first, whole, again, afterGone]).toEqual([1, 1, 1, 2, 3]);
    expect(new Set(told)).toEqual(new Set([FOLDER]));
  });

  it('[H5P-004] a disk that cannot be asked is a fault, not a library that is missing', async () => {
    // Arrange: a link that points at itself in the place of library.json
    symlinkSync('library.json', join(folder(FOLDER), 'library.json'));
    // Act and assert
    await expect(createLibraryStorage(libraries).getInstalledLibraryNames()).rejects.toMatchObject({
      errorId: 'storage-file-implementations:error-checking-library-installation',
    });
  });

  it.each(['lstat', 'rm'] as const)('[H5P-004] a fault of %s is thrown, not hidden', async (step) => {
    // Arrange
    folder(FOLDER);
    const fault = Object.assign(new Error('no answer'), { code: 'EIO' });
    vi.spyOn(fsPromises, step).mockRejectedValue(fault);
    // Act and assert
    await expect(add()).rejects.toBe(fault);
    expect(readdirSync(join(libraries, FOLDER))).toEqual([]);
  });
});
