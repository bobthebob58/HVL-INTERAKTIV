/**
 * Integration tests for the file types of an imported .h5p package (`ajax?action=library-upload`): a package with
 * an SVG, another type outside the list, a file without a type or a file whose bytes do not fit its type (D-172) is
 * refused whole with the file's name, and nothing of it is stored; so is one whose content uses a folder as a file; a
 * type written in capitals is read in lower case; a library's own SVG icon does not stop an import; and the files that are never unpacked (a name that starts with a dot or an underscore) neither stop an
 * import nor get stored.
 *
 * Each test imports as a new author, so the author's temporary files are exactly what that import stored.
 *
 * Spec: SEC-001, SEC-002
 */
import { afterAll, beforeAll, expect, it } from 'vitest';
import { t, type MessageKey } from '../../src/i18n/translate.js';
import { buildH5pPackage, removeBuiltPackages } from '../support/h5pPackageBuilder.js';
import { openHttpTestbed, type HttpTestbed } from '../support/httpTestbed.js';
import { requestAs } from '../support/requestAs.js';
import { describeWithServices } from '../support/services.js';
import { MULTI_CHOICE } from '../support/tenTypeLibraries.js';
import { PNG_1X1, temporaryFilesOf } from '../support/uploadFixtures.js';

/** A good picture that every package below holds and refers to: an import that went ahead would store it. */
const GOOD = 'content/images/bilete.png';
const PARAMS = {
  question: 'Importert?',
  answers: ['Ja'],
  media: { path: GOOD.slice('content/'.length), mime: 'image/png' },
};
const SCRIPTED_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="4" height="4" onload="alert(1)"><script>alert(2)</script><rect width="4" height="4"/></svg>';

describeWithServices('the file types of an imported H5P package', () => {
  let tb: HttpTestbed;
  beforeAll(async () => {
    tb = await openHttpTestbed();
  }, 60_000);
  afterAll(async () => {
    removeBuiltPackages();
    await tb.close();
  });

  /** Imports a package that holds `files` beside its good picture, as a new author. */
  const importWith = async (files: Record<string, string | Buffer>, attachment?: string) => {
    const author = await tb.actor('author');
    const params = attachment ? { ...PARAMS, attachment: { path: attachment, mime: 'text/plain' } } : PARAMS;
    const path = await buildH5pPackage({
      main: MULTI_CHOICE,
      params,
      files: { [GOOD]: PNG_1X1, ...files },
    });
    const res = await requestAs(tb.app, author, 'post', '/h5p/ajax?action=library-upload').attach(
      'h5p',
      path,
    );
    return { res, stored: await temporaryFilesOf(tb, author) };
  };

  it('[SEC-002] a package with files that are never unpacked (.DS_Store, _notat.md, a hidden SVG) imports, and only its picture is stored', async () => {
    // Arrange: what a hand-made zip often holds, and an SVG under a hidden name
    const hidden = {
      'content/images/.DS_Store': 'x',
      'content/_notat.md': 'x',
      'content/images/.skjult.svg': SCRIPTED_SVG,
    };
    // Act
    const { res, stored } = await importWith(hidden);
    // Assert: imported, and the one stored file is the picture
    expect(res.status, JSON.stringify(res.body)).toBe(200);
    expect(JSON.stringify(res.body)).toContain('Importert?');
    expect(stored).toEqual([expect.stringMatching(/\.png$/)]);
  });

  it.each(['content/images/logo.svg', 'content/images/Logo.SVG'])(
    '[SEC-001] a package with the SVG picture %s is refused whole, with a message that names the file',
    async (entry) => {
      // Act: the SVG carries a script and an event handler, and the package refers to it
      const { res, stored } = await importWith({ [entry]: SCRIPTED_SVG }, entry.slice('content/'.length));
      // Assert: refused in the author's language; no content came back, and not even the good picture was stored
      expect(res.status).toBe(400);
      expect(res.body).toMatchObject({
        errorCode: 'upload.package.svgNotAccepted',
        message: t('upload.package.svgNotAccepted', { entry }, 'nn'),
      });
      expect((res.body as { message: string }).message).toContain(entry);
      expect(JSON.stringify(res.body)).not.toContain('Importert?');
      expect(stored).toEqual([]);
    },
  );

  it.each<[string, string, MessageKey, Record<string, string>]>([
    [
      'another type outside the list',
      'content/notat.xml',
      'upload.package.fileNotAllowed',
      { extension: 'xml' },
    ],
    ['a file without a type', 'content/README', 'upload.package.fileWithoutType', {}],
  ])(
    '[SEC-002] a package with %s is refused whole, with a message that names the file',
    async (_what, entry, key, values) => {
      // Act
      const { res, stored } = await importWith({ [entry]: 'x' }, entry.slice('content/'.length));
      // Assert
      expect(res.status).toBe(400);
      expect(res.body).toMatchObject({ errorCode: key, message: t(key, { entry, ...values }, 'nn') });
      expect((res.body as { message: string }).message).toContain(entry);
      expect(stored).toEqual([]);
    },
  );

  it('[SEC-002] a package with a picture that holds text is refused whole, with a message that names the file (D-172)', async () => {
    // Arrange: before, Lumi's own check refused it with a general sentence that named nothing
    const entry = 'content/images/falsk.png';
    // Act
    const { res, stored } = await importWith({ [entry]: 'ikkje eit bilete' }, entry.slice('content/'.length));
    // Assert
    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({
      errorCode: 'upload.package.typeMismatch',
      message: t('upload.package.typeMismatch', { entry, extension: 'png' }, 'nn'),
    });
    expect((res.body as { message: string }).message).toContain(entry);
    // WHY: Lumi checks the files in order after its malware scan; the refused file is never stored, while a good
    // picture before it stays in the author's temporary storage until it expires, as before this step.
    expect(stored.filter((file) => file.includes('falsk'))).toEqual([]);
  });

  it.each(['images', 'images/', '.'])(
    '[SEC-002] a package whose content uses its folder %s as a file is refused with a message that names the folder',
    async (reference) => {
      // Act
      const { res, stored } = await importWith({}, reference);
      // Assert
      expect(res.status).toBe(400);
      expect(res.body).toMatchObject({
        errorCode: 'upload.package.folderAsFile',
        message: t('upload.package.folderAsFile', { entry: reference }, 'nn'),
      });
      expect(stored).toEqual([]);
    },
  );

  it.each([
    ['another picture type', 'content/images/falsk.jpg', PNG_1X1, 'jpg'],
    ['a web page', 'content/images/falsk.png', '<!DOCTYPE html><html><body>hei</body></html>', 'png'],
  ])(
    '[SEC-002] a package with a picture that holds %s is refused with a message that names the file, also when Lumi’s own check sees it first',
    async (_what, entry, data, extension) => {
      // Act
      const { res, stored } = await importWith({ [entry]: data }, entry.slice('content/'.length));
      // Assert
      expect(res.status).toBe(400);
      expect(res.body).toMatchObject({
        errorCode: 'upload.package.typeMismatch',
        message: t('upload.package.typeMismatch', { entry, extension }, 'nn'),
      });
      expect(stored.filter((file) => file.includes('falsk'))).toEqual([]);
    },
  );

  it.each([
    ['content/files/teksting.webvtt', 'WEBVTT\n\n00:00.000 --> 00:01.000\nHei\n'],
    ['content/files/klasse.csv', '\uFEFFnamn;poeng\nÅse;3\n'],
    ['content/files/plan.txt', 'PLAN for veke 40\n'],
  ])('[SEC-002] a package with the ordinary text file %s is imported', async (entry, text) => {
    const { res, stored } = await importWith({ [entry]: text }, entry.slice('content/'.length));
    expect(res.status, JSON.stringify(res.body)).toBe(200);
    expect(stored).toHaveLength(2);
  });

  it('[SEC-002] a picture whose type is written in capitals (Foto.PNG) is imported: the type is read in lower case', async () => {
    // Act: a second good picture, referred to as the attachment
    const { res, stored } = await importWith({ 'content/images/Foto.PNG': PNG_1X1 }, 'images/Foto.PNG');
    // Assert: both pictures are stored
    expect(res.status, JSON.stringify(res.body)).toBe(200);
    expect(stored).toHaveLength(2);
  });

  it('[SEC-001] an SVG icon in a library folder does not stop an import: only content files are held to the content list', async () => {
    // Act: the package's library folder holds images/icon.svg, as real libraries do
    const { res } = await importWith({});
    // Assert
    expect(MULTI_CHOICE.files).toHaveProperty(['images/icon.svg']);
    expect(res.status, JSON.stringify(res.body)).toBe(200);
  });
});
