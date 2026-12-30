/**
 * Integration tests with the real «Interaktiv bok» (Interactive Book) while one library it needs has a folder without
 * `library.json`: the content type itself, a library other libraries build on, or the library of a piece. The book is
 * refused with a clear message wherever it is opened, saved, copied or downloaded, nothing stored changes, and it works
 * again with the first request after the library is back.
 *
 * Spec: H5P-004, H5P-006, PROD-007, PROD-012
 */
import { join } from 'node:path';
import type { ContentParameters, IContentMetadata } from '@lumieducation/h5p-server';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PrismaContentAccessRepository } from '../../src/h5p/permissions/ContentAccessRepository.js';
import { ContentDuplicator } from '../../src/learningDesign/collaboration/ContentDuplicator.js';
import { openHttpTestbed, type HttpTestbed, type TestActor } from '../support/httpTestbed.js';
import { describeWithRealPackages, REAL_PACKAGES_DIR } from '../support/realPackages.js';
import { requestAs } from '../support/requestAs.js';
import { describeWithServices } from '../support/services.js';
import { forgetLibraries, unfinish } from '../support/unfinishedLibraries.js';

const MISSING = 'hvl:activity-libraries-missing';
type Dependency = { machineName: string; majorVersion: number; minorVersion: number };

describeWithServices('[H5P-004] the real «Interaktiv bok» while a library it needs is unfinished', () => {
  describeWithRealPackages('[H5P-004] on the real content type', () => {
    let tb: HttpTestbed;
    let duplicator: ContentDuplicator;
    let author: TestActor;
    let learner: TestActor;
    let id: string;
    beforeAll(async () => {
      tb = await openHttpTestbed([], { seedFrom: REAL_PACKAGES_DIR });
      const access = new PrismaContentAccessRepository(tb.db);
      duplicator = new ContentDuplicator({ db: tb.db, editor: tb.runtime.editor, access });
      author = await tb.actor('author');
      learner = await tb.actor('learner', { locale: 'en' });
      id = await tb.importPackage(author, join(REAL_PACKAGES_DIR, 'H5P.InteractiveBook.h5p'), {
        published: true,
      });
      // WHY: a save stores every library the book needs, the package only the ones its own list names.
      const saved = await save(await bookLibrary(), await edited());
      if (saved.status !== 200) throw new Error(saved.text);
    }, 240_000);
    afterAll(() => tb?.close());

    const row = () => tb.db.h5PContent.findUniqueOrThrow({ where: { id } });
    const stored = async () => (await row()).metadata as { preloadedDependencies: Dependency[] };
    const count = () => tb.db.h5PContent.count({ where: { ownerUserId: author.actor.accountId } });
    const folderOf = async (name: string): Promise<string> => {
      const found = (await stored()).preloadedDependencies.find((one) => one.machineName === name);
      if (!found) throw new Error(`the book does not need ${name}`);
      return `${name}-${found.majorVersion}.${found.minorVersion}`;
    };
    /** What the editor sends for the book as it is stored. */
    const edited = async () => {
      const { params, metadata } = await row();
      const sent = { ...(metadata as object), title: 'Endra', license: 'U' };
      return { params: params as ContentParameters, metadata: sent as unknown as IContentMetadata };
    };
    const bookLibrary = async () => (await folderOf('H5P.InteractiveBook')).replace('-', ' ');
    const save = async (library: string, body: object) =>
      requestAs(tb.app, author, 'put', `/h5p/content/${id}`).send({ library, params: body });

    it('[H5P-004] a library only the editor needs: the page opens, and the form, a save and a package are refused', async () => {
      // Arrange
      const library = await bookLibrary();
      const [before, body] = [await row(), await edited()];
      const restore = await unfinish(tb.runtime, 'H5PEditor.RangeList-1.0');
      // Act
      const page = await requestAs(tb.app, learner, 'get', `/h5p/play/${id}`);
      const form = await requestAs(tb.app, author, 'get', `/h5p/params/${id}`);
      const saved = await save(library, body);
      const packed = await requestAs(tb.app, author, 'get', `/h5p/download/${id}`);
      restore();
      // Assert
      expect(page.status).toBe(200);
      for (const res of [form, saved, packed]) {
        expect(res.status, res.text).toBe(409);
        expect((res.body as { message: string }).message).toContain('H5PEditor.RangeList 1.0');
      }
      expect(await row()).toEqual(before);
    });

    describe.each([
      ['the content type itself', 'H5P.InteractiveBook', false],
      ['a library other libraries build on', 'H5P.JoubelUI', true],
      ['the library of a piece', 'H5P.Blanks', false],
      ['the library of a piece, with its other files there', 'H5P.MultiChoice', true],
    ])('[H5P-004] %s', (_what, name, keepFiles) => {
      let restore: () => void;
      let library: string;
      let before: Awaited<ReturnType<typeof row>>;
      let body: Awaited<ReturnType<typeof edited>>;
      beforeAll(async () => {
        library = await bookLibrary();
        before = await row();
        body = await edited();
        restore = await unfinish(tb.runtime, await folderOf(name), { keepFiles });
      });

      it('[H5P-004] the reader gets a page in their language that says so, and no half page', async () => {
        const res = await requestAs(tb.app, learner, 'get', `/h5p/play/${id}`);
        expect(res.status).toBe(409);
        expect(res.text).toContain('The activity cannot be shown right now');
        expect(res.text).not.toContain(name);
      });

      it('[H5P-004] the editor’s form gets the reason, with the library’s name', async () => {
        const res = await requestAs(tb.app, author, 'get', `/h5p/params/${id}`);
        expect(res.status, res.text).toBe(409);
        expect(res.body).toMatchObject({ errorCode: MISSING });
        expect((res.body as { message: string }).message).toContain(`${name} `);
      });

      it('[H5P-004] a save is refused, and the stored activity with its list of libraries is unchanged', async () => {
        const res = await save(library, structuredClone(body));
        expect([400, 409], res.text).toContain(res.status);
        expect((res.body as { message: string }).message).toContain(name);
        expect(await row()).toEqual(before);
      });

      it('[PROD-007] no copy is made, neither «Lag ein kopi» nor «Lagre som ny versjon»', async () => {
        // Arrange
        const copies = await count();
        // Act
        const plain = duplicator.duplicate(id, author.actor);
        await expect(plain).rejects.toMatchObject({ status: 409, errorCode: MISSING });
        const { params, metadata } = structuredClone(body);
        const asNew = duplicator.saveAsCopy(id, params, metadata, author.actor);
        await expect(asNew).rejects.toMatchObject({ status: 409, errorCode: MISSING });
        // Assert
        expect(await count()).toBe(copies);
      });

      it('[H5P-006] no package is sent that lacks the library', async () => {
        const res = await requestAs(tb.app, author, 'get', `/h5p/download/${id}`);
        expect(res.status, res.text).toBe(409);
        expect(res.body).toMatchObject({ errorCode: MISSING });
      });

      it('[H5P-004] with the file back, the first request opens it, and a save keeps every library', async () => {
        // Arrange
        restore();
        // Act
        const page = await requestAs(tb.app, learner, 'get', `/h5p/play/${id}`);
        const form = await requestAs(tb.app, author, 'get', `/h5p/params/${id}`);
        // WHY: whether a content type is installed is remembered for five minutes, a missing library never.
        if (name === 'H5P.InteractiveBook') await forgetLibraries(tb.runtime);
        const saved = await save(library, structuredClone(body));
        // Assert
        expect([page.status, form.status, saved.status], saved.text).toEqual([200, 200, 200]);
        expect(page.text).toContain(`/${await folderOf(name)}/`);
        const names = (list: Dependency[]) => list.map((one) => one.machineName).sort();
        const old = before.metadata as { preloadedDependencies: Dependency[] };
        expect(names((await stored()).preloadedDependencies)).toEqual(names(old.preloadedDependencies));
      });
    });
  });
});
