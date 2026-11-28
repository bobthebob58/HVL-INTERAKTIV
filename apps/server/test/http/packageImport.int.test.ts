/**
 * Integration tests for importing an .h5p package through the editor (`ajax?action=library-upload`): authors
 * import content only, a package with an SVG or another file type outside the list is refused whole with the
 * file's name, changed library code is refused, zip-slip is refused, admin installs are audited, and no upload
 * folder is left behind.
 *
 * Spec: SEC-001, SEC-002, SEC-003, SEC-005, H5P-002, H5P-011, H5P-006
 */
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { t } from '../../src/i18n/translate.js';
import { buildH5pPackage, removeBuiltPackages } from '../support/h5pPackageBuilder.js';
import { openHttpTestbed, type HttpTestbed, type TestActor } from '../support/httpTestbed.js';
import { describeWithServices } from '../support/services.js';
import { MULTI_CHOICE, NOT_AUTHORABLE } from '../support/tenTypeLibraries.js';
import { requestAs } from '../support/requestAs.js';

const PARAMS = { question: 'Importert?', answers: ['Ja'] };
const uploadFolders = () => readdirSync(tmpdir()).filter((name) => name.startsWith('hvli-upload-')).length;

describeWithServices('H5P package import over HTTP', () => {
  let tb: HttpTestbed;
  let author: TestActor;
  let admin: TestActor;
  beforeAll(async () => {
    tb = await openHttpTestbed();
    author = await tb.actor('author');
    admin = await tb.actor('admin');
  }, 60_000);
  afterAll(async () => {
    removeBuiltPackages();
    await tb.close();
  });

  const importAs = (who: TestActor, path: string) =>
    requestAs(tb.app, who, 'post', '/h5p/ajax?action=library-upload').attach('h5p', path);

  it('[SEC-003] an author imports the content of a package whose libraries are installed unchanged', async () => {
    const path = await buildH5pPackage({ main: MULTI_CHOICE, params: PARAMS });
    const res = await importAs(author, path);
    expect(res.status, JSON.stringify(res.body)).toBe(200);
    expect(JSON.stringify(res.body)).toContain('Importert?');
  });

  it.each(['content/images/logo.svg', 'content/images/Logo.SVG'])(
    '[SEC-001] a package with the SVG picture %s is refused whole, with a message that names the file',
    async (entry) => {
      // Arrange: a package whose SVG carries a script and an event handler
      const svg =
        '<svg xmlns="http://www.w3.org/2000/svg" width="4" height="4" onload="alert(1)"><script>alert(2)</script><rect width="4" height="4"/></svg>';
      const params = { ...PARAMS, media: { path: entry.slice('content/'.length), mime: 'image/svg+xml' } };
      const path = await buildH5pPackage({ main: MULTI_CHOICE, params, files: { [entry]: svg } });
      // Act
      const res = await importAs(author, path);
      // Assert: refused in the author's language; no content came back
      expect(res.status).toBe(400);
      expect(res.body).toMatchObject({
        errorCode: 'upload.package.svgNotAccepted',
        message: t('upload.package.svgNotAccepted', { entry }, 'nn'),
      });
      expect((res.body as { message: string }).message).toContain(entry);
      expect(JSON.stringify(res.body)).not.toContain('Importert?');
    },
  );

  it('[SEC-002] a package with a content file of another type outside the list is refused with the file’s name', async () => {
    // Arrange
    const entry = 'content/notat.xml';
    const path = await buildH5pPackage({ main: MULTI_CHOICE, params: PARAMS, files: { [entry]: '<a/>' } });
    // Act
    const res = await importAs(author, path);
    // Assert
    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({
      errorCode: 'upload.package.fileNotAllowed',
      message: t('upload.package.fileNotAllowed', { entry, extension: 'xml' }, 'nn'),
    });
  });

  it('[SEC-001] a package keeps the SVG icon its library ships: only content files are held to the content list', async () => {
    // Arrange: the library folder holds images/icon.svg, as real libraries do
    const path = await buildH5pPackage({ main: MULTI_CHOICE, params: PARAMS });
    // Act
    const res = await importAs(author, path);
    // Assert
    expect(MULTI_CHOICE.files).toHaveProperty(['images/icon.svg']);
    expect(res.status, JSON.stringify(res.body)).toBe(200);
  });

  it('[SEC-003] modified library code under the same version is ignored; the installed files stay', async () => {
    const evil = { ...MULTI_CHOICE, files: { 'js/main.js': 'alert("replaced")' } };
    const path = await buildH5pPackage({ main: evil, params: PARAMS });
    expect((await importAs(author, path)).status).toBe(200);
    const installed = await tb.runtime.editor.libraryManager.libraryStorage.getFileAsString(
      { machineName: 'H5P.MultiChoice', majorVersion: 1, minorVersion: 16 },
      'js/main.js',
    );
    expect(installed).not.toContain('replaced');
  });

  it('[SEC-003] an author’s package with another patch version of a library is refused', async () => {
    const path = await buildH5pPackage({ main: { ...MULTI_CHOICE, patchVersion: 3 }, params: PARAMS });
    const res = await importAs(author, path);
    expect(res.status).toBe(403);
    expect(res.body).toMatchObject({ errorCode: 'hvl:package-library-version-mismatch' });
  });

  it('[H5P-002] a package whose main library is not one of the ten is refused', async () => {
    const path = await buildH5pPackage({ main: NOT_AUTHORABLE[0]!, params: {} });
    const res = await importAs(admin, path);
    expect(res.status).toBe(403);
    expect(res.body).toMatchObject({
      errorCode: 'hvl:content-type-not-allowed',
      message: t('h5p.contentTypeNotAllowed', { library: 'H5P.TrueFalse' }, 'nn'),
    });
  });

  it('[SEC-005] a zip-slip entry is refused before anything is extracted', async () => {
    const path = await buildH5pPackage({ main: MULTI_CHOICE, params: PARAMS, files: { 'xx/evil.js': 'x' } });
    const bytes = readFileSync(path).toString('latin1').split('xx/evil.js').join('../evil.js');
    writeFileSync(path, Buffer.from(bytes, 'latin1'));
    const res = await importAs(author, path);
    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ errorCode: 'upload.archive.unsafePath' });
  });

  it('[SEC-005] a content file reference that leaves the package is refused before Lumi touches the target', async () => {
    // Arrange: a file outside the package that Lumi would read and store as the author's if it reached it.
    const outside = mkdtempSync(join(tmpdir(), 'hvli-victim-'));
    const victim = join(outside, 'victim.txt');
    const original = 'hvli-text-outside-the-package';
    writeFileSync(victim, original);
    try {
      for (const scheme of ['', 'HTTPS://', 'Http://']) {
        const path = `${scheme}${'../'.repeat(20)}${victim.slice(1)}`;
        const params = { ...PARAMS, attachment: { path, mime: 'text/plain' } };
        // Act
        const res = await importAs(author, await buildH5pPackage({ main: MULTI_CHOICE, params }));
        // Assert: refused, nothing of the file in the answer, and the file as it was
        expect(res.status, scheme).toBe(400);
        expect(res.body).toMatchObject({ errorCode: 'upload.archive.unsafePath' });
        expect(JSON.stringify(res.body), scheme).not.toContain(original);
        expect(readFileSync(victim, 'utf8'), scheme).toBe(original);
      }
    } finally {
      rmSync(outside, { recursive: true, force: true });
    }
  });

  it('[H5P-011] an admin import that installs a newer patch is recorded in the library audit', async () => {
    const path = await buildH5pPackage({ main: { ...MULTI_CHOICE, patchVersion: 7 }, params: PARAMS });
    const res = await importAs(admin, path);
    expect(res.status, JSON.stringify(res.body)).toBe(200);
    const rows = await tb.db.libraryAuditEvent.findMany({ where: { actorUserId: admin.actor.accountId } });
    expect(rows).toEqual([expect.objectContaining({ machineName: 'H5P.MultiChoice', source: 'upload' })]);
    expect(rows[0]?.sha256).toMatch(/^[0-9a-f]{64}$/);
  });

  it('[H5P-006] a learner cannot import; a file that is not a package is refused with the reason', async () => {
    const learner = await tb.actor('learner');
    const path = await buildH5pPackage({ main: MULTI_CHOICE, params: PARAMS });
    expect((await importAs(learner, path)).status).toBe(403);
    const notZip = join(tmpdir(), `not-a-package-${Date.now()}.h5p`);
    writeFileSync(notZip, 'plain text');
    const res = await importAs(author, notZip);
    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ message: t('upload.archive.unreadable', {}, 'nn') });
  });

  it('[SEC-005] no upload folder is left behind after accepted and refused imports', async () => {
    const before = uploadFolders();
    await importAs(author, await buildH5pPackage({ main: MULTI_CHOICE, params: PARAMS }));
    await importAs(
      author,
      await buildH5pPackage({ main: { ...MULTI_CHOICE, patchVersion: 9 }, params: PARAMS }),
    );
    expect(uploadFolders()).toBe(before);
  });
});
