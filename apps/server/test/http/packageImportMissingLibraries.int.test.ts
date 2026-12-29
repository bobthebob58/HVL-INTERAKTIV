/**
 * Integration tests of an administrator's package import (`ajax?action=library-upload`) whose libraries need others:
 * one that is neither in the package nor installed refuses the whole package by name and nothing is installed; with
 * that library in the package, the same import goes through. A library the package's own h5p.json lists counts the same.
 *
 * Spec: SEC-005, H5P-011
 */
import { afterAll, beforeAll, expect, it } from 'vitest';
import { t } from '../../src/i18n/translate.js';
import { buildH5pPackage, removeBuiltPackages } from '../support/h5pPackageBuilder.js';
import { openHttpTestbed, type HttpTestbed, type TestActor } from '../support/httpTestbed.js';
import { requestAs } from '../support/requestAs.js';
import { describeWithServices } from '../support/services.js';
import { MULTI_CHOICE } from '../support/tenTypeLibraries.js';

const GHOST = { machineName: 'H5P.Ghost', majorVersion: 1, minorVersion: 0 };
/** Installed as 1.16; the package asks for a version that is not. */
const NEWER_CHOICE = { machineName: 'H5P.MultiChoice', majorVersion: 1, minorVersion: 99 };
const EXTRA = { machineName: 'H5P.Extra', majorVersion: 1, minorVersion: 0 };
const NEEDING = { machineName: 'H5P.NeedsGhost', preloadedDependencies: [GHOST, NEWER_CHOICE] };
const NEEDING_TOO = { machineName: 'H5P.NeedsGhostToo', preloadedDependencies: [GHOST] };
const MAIN = { ...MULTI_CHOICE, patchVersion: 21 };
const PARAMS = { question: 'Importert?', answers: ['Ja'] };

describeWithServices('an administrator’s package whose libraries need others', () => {
  let tb: HttpTestbed;
  beforeAll(async () => {
    tb = await openHttpTestbed();
  }, 60_000);
  afterAll(async () => {
    removeBuiltPackages();
    await tb.close();
  });

  const importAs = (who: TestActor, path: string) =>
    requestAs(tb.app, who, 'post', '/h5p/ajax?action=library-upload').attach('h5p', path);
  const installed = () => tb.runtime.editor.libraryManager.listInstalledLibraries();
  const audited = async (who: TestActor) =>
    (await tb.db.libraryAuditEvent.findMany({ where: { actorUserId: who.actor.accountId } }))
      .map((row) => row.machineName)
      .sort();

  it('[SEC-005] is refused with the missing ones named in the reader’s language, and nothing is installed', async () => {
    // Arrange
    const path = await buildH5pPackage({ main: MAIN, libraries: [NEEDING, NEEDING_TOO], params: PARAMS });
    const before = await installed();
    for (const locale of ['nn', 'nb', 'en'] as const) {
      const admin = await tb.actor('admin', { locale });
      // Act
      const res = await importAs(admin, path);
      // Assert
      expect(res.status, JSON.stringify(res.body)).toBe(400);
      expect(res.body).toEqual({
        success: false,
        errorCode: 'hvl:package-libraries-missing',
        httpStatusCode: 400,
        message: t(
          'upload.package.librariesMissing',
          { libraries: 'H5P.Ghost 1.0, H5P.MultiChoice 1.99' },
          locale,
        ),
      });
      expect(await installed()).toEqual(before);
    }
  });

  it('[SEC-005] is refused before anything is installed when its h5p.json lists a library that is nowhere', async () => {
    // Arrange: a new library in the package, and a list in h5p.json that also names one that is missing
    const admin = await tb.actor('admin');
    const h5pJson = {
      title: 'Pakke',
      language: 'nn',
      mainLibrary: 'H5P.MultiChoice',
      embedTypes: ['iframe'],
      license: 'U',
      preloadedDependencies: [
        { machineName: 'H5P.MultiChoice', majorVersion: 1, minorVersion: 16 },
        EXTRA,
        GHOST,
      ],
    };
    const files = { 'h5p.json': JSON.stringify(h5pJson) };
    const path = await buildH5pPackage({ main: MAIN, libraries: [EXTRA], params: PARAMS, files });
    const before = await installed();
    // Act
    const res = await importAs(admin, path);
    // Assert: only the missing one is named, and the audit log holds no change, since none was tried
    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({
      errorCode: 'hvl:package-libraries-missing',
      message: t('upload.package.librariesMissing', { libraries: 'H5P.Ghost 1.0' }, 'nn'),
    });
    expect(await installed()).toEqual(before);
    expect(await audited(admin)).toEqual([]);
  });

  it('[H5P-011] the audit log of a refused package shows the attempted changes, recorded before the install', async () => {
    // Arrange
    const admin = await tb.actor('admin');
    const path = await buildH5pPackage({ main: MAIN, libraries: [NEEDING], params: PARAMS });
    // Act
    const res = await importAs(admin, path);
    // Assert: one row for each library the package would have added or patched, none for a missing one
    expect(res.status).toBe(400);
    expect(await audited(admin)).toEqual(['H5P.MultiChoice', 'H5P.NeedsGhost']);
  });

  it('[SEC-005] is installed when the needed library is in the package too', async () => {
    // Arrange
    const admin = await tb.actor('admin');
    const path = await buildH5pPackage({ main: MAIN, libraries: [NEEDING_TOO, GHOST], params: PARAMS });
    // Act
    const res = await importAs(admin, path);
    // Assert
    expect(res.status, JSON.stringify(res.body)).toBe(200);
    expect(Object.keys(await installed())).toEqual(
      expect.arrayContaining(['H5P.Ghost', 'H5P.NeedsGhostToo']),
    );
  });
});
