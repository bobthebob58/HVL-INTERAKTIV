/**
 * Unit tests of the check that every library an activity needs is installed: what it follows, what it names, what
 * counts as missing and what is a fault, and that a player's or a manager's own refusals and faults are kept.
 *
 * Spec: H5P-004, PROD-012
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  H5pError,
  LibraryManager,
  LibraryName,
  type H5PPlayer,
  type IContentMetadata,
  type IContentStorage,
  type IUser,
} from '@lumieducation/h5p-server';
import { afterAll, describe, expect, it } from 'vitest';
import {
  assertLibrariesInstalled,
  isLibrariesMissing,
  refuseMissingLibraries,
  refusePlayWithoutLibraries,
} from '../../../src/h5p/libraries/neededLibraries.js';
import { createLibraryStorage } from '../../../src/h5p/storage/libraryStorageFactory.js';
import { toErrorResponse } from '../../../src/http/h5pErrorResponse.js';
import { removeSyntheticLibraryDirs, syntheticLibraryDir } from '../../support/syntheticLibraries.js';

const lib = (machineName: string) => new LibraryName(machineName, 1, 0);
const [MAIN, HELPER, DEEP, TOOL] = ['H5P.Main', 'H5P.Helper', 'H5P.Deep', 'H5PEditor.Tool'].map(lib) as [
  LibraryName,
  LibraryName,
  LibraryName,
  LibraryName,
];

/** A manager on a folder with MAIN, which needs HELPER, which needs MAIN and DEEP; the editor needs TOOL. */
const managerWith = (installed: readonly LibraryName[]) => {
  const needs = new Map([
    [MAIN, { preloadedDependencies: [HELPER], editorDependencies: [TOOL] }],
    [HELPER, { preloadedDependencies: [MAIN, DEEP] }],
  ]);
  const folder = syntheticLibraryDir(installed.map((one) => ({ ...one, ...needs.get(one) })));
  return { folder, manager: new LibraryManager(createLibraryStorage(folder)) };
};
const refusal = (names: string) => ({
  status: 409,
  errorCode: 'hvl:activity-libraries-missing',
  params: { libraries: names },
});

describe('[H5P-004] the libraries an activity needs', () => {
  afterAll(removeSyntheticLibraryDirs);

  it('[H5P-004] all installed, also libraries that need each other: nothing is refused', async () => {
    const { manager } = managerWith([MAIN, HELPER, DEEP]);
    await expect(assertLibrariesInstalled(manager, [MAIN])).resolves.toBeUndefined();
  });

  it('[H5P-004] a library that is needed two steps away is named, and what the editor needs only when asked', async () => {
    const { manager } = managerWith([MAIN, HELPER]);
    await expect(assertLibrariesInstalled(manager, [MAIN])).rejects.toMatchObject(refusal('H5P.Deep 1.0'));
    await expect(assertLibrariesInstalled(manager, [MAIN], { forEditing: true })).rejects.toMatchObject(
      refusal('H5PEditor.Tool 1.0, H5P.Deep 1.0'),
    );
  });

  it('[H5P-004] a file that cannot be read as JSON is a fault, never a missing library', async () => {
    // Arrange
    const { folder, manager } = managerWith([MAIN, HELPER, DEEP]);
    writeFileSync(join(folder, 'H5P.Deep-1.0', 'library.json'), '');
    // Act
    const error: unknown = await assertLibrariesInstalled(manager, [MAIN]).catch((e: unknown) => e);
    // Assert
    expect(isLibrariesMissing(error)).toBe(false);
    expect(toErrorResponse(error, 'nn').status).toBe(500);
  });

  it('[H5P-004] a manager gives the semantics of a library only while nothing it needs is missing', async () => {
    const whole = managerWith([MAIN, HELPER, DEEP]).manager;
    const lacking = managerWith([MAIN, DEEP]).manager;
    [whole, lacking].forEach((manager) => refuseMissingLibraries(manager));
    await expect(whole.getSemantics(MAIN)).resolves.toEqual([]);
    await expect(lacking.getSemantics(MAIN)).rejects.toMatchObject(refusal('H5P.Helper 1.0'));
  });

  it.each([
    ['nn', 'Be ein administrator'],
    ['nb', 'Be en administrator'],
    ['en', 'Ask an administrator'],
  ] as const)('[PROD-012] the refusal in %s names the library and whom to ask', async (locale, ask) => {
    // Arrange
    const { manager } = managerWith([]);
    // Act
    const error: unknown = await assertLibrariesInstalled(manager, [MAIN]).catch((e: unknown) => e);
    const { status, body } = toErrorResponse(error, locale);
    // Assert
    expect([status, body.errorCode]).toEqual([409, 'hvl:activity-libraries-missing']);
    expect(body.message).toContain('H5P.Main 1.0');
    expect(body.message).toContain(ask);
  });

  describe('[H5P-004] a render that fails', () => {
    const fault = new TypeError('no such library');
    /** What a render gives that fails with `error`, for an activity of the type MAIN. */
    const renderFailing = async (error: unknown, installed: readonly LibraryName[]): Promise<unknown> => {
      const player = { render: () => Promise.reject(error as Error) } as unknown as H5PPlayer;
      const metadata = { preloadedDependencies: [MAIN] } as unknown as IContentMetadata;
      const storage = { getMetadata: async () => metadata } as Pick<IContentStorage, 'getMetadata'>;
      refusePlayWithoutLibraries(player, managerWith(installed).manager, storage);
      return player.render('c1', {} as IUser).catch((e: unknown) => e);
    };

    it('[H5P-004] is the refusal when a library is missing, and keeps its fault when none is', async () => {
      expect(await renderFailing(fault, [])).toMatchObject(refusal('H5P.Main 1.0'));
      expect(await renderFailing(fault, [MAIN, HELPER, DEEP])).toBe(fault);
    });

    it('[H5P-006] keeps Lumi’s own refusal, so nobody learns more of an activity they may not see', async () => {
      const hidden = new H5pError('h5p-player:content-missing', {}, 404);
      expect(await renderFailing(hidden, [])).toBe(hidden);
    });
  });
});
