/**
 * Integration tests of what is shown of a piece that names no content type (D-223), with the real content types
 * and through the real routes: opened in the editor, uploaded in a package and played, such a piece arrives
 * emptied in its place in a list, or gone from under its key, with none of its text, except that a played Question Set
 * has no such question at all (D-245); the named pieces beside it
 * arrive as they do without it, the stored row stays as it is, and an activity without such a piece is handed on
 * as it is stored. A package whose piece has a `library` that names nothing is refused by the checks before it;
 * one case of that pins the installed Lumi.
 *
 * Spec: SEC-008, H5P-002, SEC-005
 */
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  ABSENT,
  emptiedPieces,
  filledPieces,
  NAME_IN_LIST,
  NAMELESS_TEXT,
  NO_NAME,
  SHAPES,
  withPieces,
  type Params,
  type PieceShape,
  type PieceType,
} from '../h5p/support/unreadablePieceShapes.js';
import { buildH5pPackage, removeBuiltPackages } from '../support/h5pPackageBuilder.js';
import { openHttpTestbed, type HttpTestbed, type TestActor } from '../support/httpTestbed.js';
import { integrationFromPage } from '../support/playerIntegration.js';
import { describeWithRealPackages, packageExamples, REAL_PACKAGES_DIR } from '../support/realPackages.js';
import { requestAs } from '../support/requestAs.js';
import { describeWithServices } from '../support/services.js';

const TYPES: PieceType[] = ['H5P.QuestionSet', 'H5P.Column', 'H5P.InteractiveBook'];
/** What the player gets of `example` with emptied pieces: a Question Set without those questions, so as it was. */
const playedPieces = (type: PieceType, example: Params): Params =>
  type === 'H5P.QuestionSet' ? example : withPieces(type, example, emptiedPieces(SHAPES));
/** Text in the editor's form, back as it is stored (JSON text of the parameters). */
const plainQuotes = (json: string): Params =>
  JSON.parse(json.replaceAll('&quot;', '\\"').replaceAll('&#039;', "'")) as Params;

describeWithServices('[SEC-008] a piece that names no content type, as it is shown', () => {
  describeWithRealPackages('[SEC-008] real content types', () => {
    let tb: HttpTestbed;
    let [author, admin, learner]: TestActor[] = [];
    beforeAll(async () => {
      tb = await openHttpTestbed([], { seedFrom: REAL_PACKAGES_DIR });
      author = await tb.actor('author');
      admin = await tb.actor('admin');
      learner = await tb.actor('learner');
    }, 240_000);
    afterAll(async () => {
      removeBuiltPackages();
      await tb.close();
    });

    const paramsOf = async (id: string) =>
      (await tb.db.h5PContent.findUniqueOrThrow({ where: { id } })).params as Params;
    /** The whole row as PostgreSQL writes it. */
    const rowText = async (id: string) => {
      const rows = await tb.db.$queryRaw<{ text: string }[]>`
        SELECT to_jsonb(c)::text AS text FROM "H5PContent" c WHERE c.id::text = ${id}`;
      expect(rows).toHaveLength(1);
      return rows[0]!.text;
    };
    /** The published example, with parameters written to its row directly: no save would write these. */
    const stored = async (type: PieceType, change: (example: Params) => Params) => {
      const id = await tb.importPackage(author!, join(REAL_PACKAGES_DIR, `${type}.h5p`), { published: true });
      const params = change(await paramsOf(id));
      await tb.db.h5PContent.update({ where: { id }, data: { params: params as never } });
      return id;
    };
    const open = async (id: string) => {
      const res = await requestAs(tb.app, author!, 'get', `/h5p/params/${id}`);
      expect(res.status, res.text).toBe(200);
      return { text: res.text, params: (res.body as { params: { params: Params } }).params.params };
    };
    const play = async (id: string) => {
      const res = await requestAs(tb.app, learner!, 'get', `/h5p/play/${id}`);
      expect(res.status, res.text).toBe(200);
      const page = integrationFromPage<{ contents: Record<string, { jsonContent: string }> }>(res.text);
      return { text: res.text, json: page?.contents[`cid-${id}`]?.jsonContent ?? '' };
    };
    /** Uploads a package that holds the example with one piece of each shape; no shape: the example alone. */
    const upload = async (who: TestActor, type: PieceType, shapes: readonly PieceShape[]) => {
      const example = (await packageExamples()).find(({ file }) => file === `${type}.h5p`)!;
      const main = { machineName: type, minorVersion: Number(example.library.split('.').at(-1)) };
      const params = example.params as Params;
      const path = await buildH5pPackage({
        main,
        omitMainFolder: true, // WHY: the installed library is the real one.
        params: shapes.length > 0 ? withPieces(type, params, filledPieces(shapes)) : params,
      });
      return requestAs(tb.app, who, 'post', '/h5p/ajax?action=library-upload').attach('h5p', path);
    };
    const contentOf = (res: { body: unknown }) => (res.body as { data: { content: Params } }).data.content;

    describe.each(TYPES)('[SEC-008] %s', (type) => {
      it('[SEC-008] opened for editing: the pieces arrive emptied, the rest as without them, and the row stays', async () => {
        // Arrange
        const clean = await open(await stored(type, (example) => example));
        const id = await stored(type, (example) => withPieces(type, example, filledPieces(SHAPES)));
        const before = await rowText(id);
        // Act
        const opened = await open(id);
        // Assert
        expect(before).toContain(NAMELESS_TEXT);
        expect(opened.params).toEqual(withPieces(type, clean.params, emptiedPieces(SHAPES)));
        expect(opened.text).not.toMatch(new RegExp(`${NAMELESS_TEXT}|onerror`));
        expect(await rowText(id)).toBe(before);
      });

      it('[SEC-008] played: the page carries the pieces emptied (a Question Set’s left out), the rest as stored, and the row stays', async () => {
        // Arrange
        let example: Params = {};
        const id = await stored(type, (params) => {
          example = params;
          return withPieces(type, params, filledPieces(SHAPES));
        });
        const before = await rowText(id);
        // Act
        const played = await play(id);
        // Assert
        expect(before).toContain(NAMELESS_TEXT);
        expect(JSON.parse(played.json)).toEqual(playedPieces(type, example));
        expect(played.text).not.toMatch(new RegExp(`${NAMELESS_TEXT}|onerror`));
        expect(await rowText(id)).toBe(before);
      });

      it('[H5P-002] uploaded: the answer holds the pieces that pass the package checks emptied', async () => {
        // Arrange: the example's own answer
        const clean = contentOf(await upload(author!, type, []));
        for (const who of [author!, admin!]) {
          // Act
          const res = await upload(who, type, [ABSENT]);
          // Assert
          expect(res.status, res.text).toBe(200);
          expect(contentOf(res)).toEqual(withPieces(type, clean, emptiedPieces([ABSENT])));
          expect(res.text).not.toMatch(new RegExp(`${NAMELESS_TEXT}|onerror`));
        }
      });

      it('[SEC-008] with no such piece, or one that is empty already, the activity is handed on as it is stored, but for a played set’s empty questions', async () => {
        for (const pieces of [[], emptiedPieces(SHAPES)]) {
          // Arrange
          let example: Params = {};
          const id = await stored(type, (params) => {
            example = params;
            return pieces.length > 0 ? withPieces(type, params, pieces) : params;
          });
          const params = await paramsOf(id);
          // Act
          const [opened, played] = [await open(id), await play(id)];
          // Assert: the editor's form differs in how it writes quotes only; the page has the exact text
          expect(plainQuotes(JSON.stringify(opened.params))).toEqual(params);
          const shown = pieces.length > 0 && type === 'H5P.QuestionSet' ? example : params;
          expect(played.json).toBe(JSON.stringify(shown));
        }
      });
    });

    it('[H5P-002] uploaded by an author: a piece whose library is set and is no name is refused with 400', async () => {
      for (const shape of [...NO_NAME, NAME_IN_LIST]) {
        // Act
        const res = await upload(author!, 'H5P.QuestionSet', [shape]);
        // Assert: the service's own check of the package
        expect(res.status, shape[0]).toBe(400);
        expect(res.body, shape[0]).toMatchObject({ errorCode: 'hvl:invalid-params' });
        expect(res.text, shape[0]).not.toContain(NAMELESS_TEXT);
      }
    });

    it('[H5P-002] upstream pin: what Lumi makes of an administrator’s package whose library is no name', async () => {
      // UPSTREAM: https://github.com/Lumieducation/H5P-Nodejs-library/blob/v11.0.40/packages/h5p-server/src/ContentScanner.ts
      // The importer reads every `library` value with `fromUberName`, which turns a list that holds one name into
      // text and reads the name; the service's walk does not, so that piece arrives emptied. It passes
      // an empty value over, so that piece arrives emptied too. Any other value it cannot read it refuses.
      // Rewrite this test when the installed Lumi answers differently.
      const clean = contentOf(await upload(author!, 'H5P.QuestionSet', []));
      const EMPTY = 'library empty';
      for (const shape of [NAME_IN_LIST, ...NO_NAME.filter(([name]) => name === EMPTY)]) {
        const read = await upload(admin!, 'H5P.QuestionSet', [shape]);
        expect(read.status, read.text).toBe(200);
        expect(contentOf(read)).toEqual(withPieces('H5P.QuestionSet', clean, emptiedPieces([shape])));
        expect(read.text).not.toMatch(new RegExp(`${NAMELESS_TEXT}|onerror`));
      }
      for (const shape of NO_NAME.filter(([name]) => name !== EMPTY)) {
        // Act
        const res = await upload(admin!, 'H5P.QuestionSet', [shape]);
        // Assert
        expect(res.status, shape[0]).toBe(400);
        expect(res.body, shape[0]).toMatchObject({ errorCode: 'invalid-ubername-pattern' });
        expect(res.text, shape[0]).not.toContain(NAMELESS_TEXT);
      }
    });
  });
});
