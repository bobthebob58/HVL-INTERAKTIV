/**
 * Integration tests, on the real content types and through the real routes, of what a save and a copy store when a
 * piece of sub-content names no content type: an item of a list stays in its place, emptied; a piece under a key of
 * an object is gone; and a named piece hidden inside such a piece is still refused (D-223).
 *
 * Spec: SEC-008, H5P-002
 */
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { afterAll, beforeAll, expect, it } from 'vitest';
import type { Prisma } from '../../src/generated/prisma/client.js';
import {
  openDuplicateRouteBench,
  type DuplicateRouteBench,
} from '../learningDesign/collaboration/duplicateRouteBench.js';
import { describeWithRealPackages } from '../support/realPackages.js';
import { requestAs } from '../support/requestAs.js';
import { describeWithServices } from '../support/services.js';

/** A text only a nameless piece holds, with markup no save may store. */
const HIDDEN = 'Løynd innhald';
const hiddenMarkup = `<p>${HIDDEN}<img src=x onerror=alert(1)></p>`;

/** A piece as H5P stores one, but without its `library` key. */
const nameless = (params: object) => ({
  params,
  subContentId: randomUUID(),
  metadata: { contentType: 'Text', license: 'U', title: HIDDEN },
});

type Piece = { library?: string; params: Record<string, unknown> };

describeWithServices('[SEC-008] a piece that names no content type, saved and copied', () => {
  describeWithRealPackages('[SEC-008] on the real content types', () => {
    let bench: DuplicateRouteBench;
    beforeAll(async () => {
      bench = await openDuplicateRouteBench();
    }, 240_000);
    afterAll(() => bench?.close());

    /** An example activity of the owner, saved once by the editor: its ID, its parameters and a save's body. */
    const example = async <Params extends object>(type: string) => {
      const id = await bench.importSaved(type, false);
      const { mainLibrary, preloadedDependencies, title } = await bench.metadataOf(id);
      const main = preloadedDependencies.find(({ machineName }) => machineName === mainLibrary);
      const library = `${type} ${String(main?.majorVersion)}.${String(main?.minorVersion)}`;
      const metadata = { title, license: 'U', defaultLanguage: 'nn' };
      return {
        id,
        params: (await bench.paramsOf(id)) as unknown as Params,
        save: (params: object) =>
          requestAs(bench.tb.app, bench.owner, 'put', `/h5p/content/${id}`).send({
            library,
            params: { params, metadata },
          }),
      };
    };
    /** Puts parameters in the row as they are: the editor would never write a nameless piece with content. */
    const storeRow = (id: string, params: object) =>
      bench.tb.db.h5PContent.update({ where: { id }, data: { params: params as Prisma.InputJsonObject } });

    it('[SEC-008] a question without a content type is stored empty in its place in the Question Set', async () => {
      // Arrange
      const set = await example<{ questions: Piece[] }>('H5P.QuestionSet');
      const [first, ...rest] = set.params.questions;
      const piece = nameless({ question: hiddenMarkup });
      // Act
      const saved = await set.save({ ...set.params, questions: [first, piece, ...rest] });
      // Assert
      expect(saved.status, JSON.stringify(saved.body)).toBe(200);
      expect(saved.body).toEqual({ contentId: set.id });
      expect(rest.length).toBeGreaterThan(1);
      expect(await bench.paramsOf(set.id)).toEqual({
        ...set.params,
        questions: [first, { subContentId: piece.subContentId, params: {}, metadata: {} }, ...rest],
      });
    });

    it('[SEC-008] a Column group whose piece has no content type is opened and stored without the piece', async () => {
      // Arrange: the row holds the group {content, useSeparator} with a nameless `content`
      const column = await example<{ content: object[] }>('H5P.Column');
      const [first, ...rest] = column.params.content;
      const group = { content: nameless({ text: hiddenMarkup }), useSeparator: 'auto' };
      const row = { ...column.params, content: [first, group, ...rest] };
      await storeRow(column.id, row);
      // Act: the editor opens the row; the row's own parameters, not the opened ones, are saved
      const opened = await requestAs(bench.tb.app, bench.owner, 'get', `/h5p/params/${column.id}`);
      const saved = await column.save(row);
      // Assert: only the group's own field is left, and the items around it are as they were
      expect([opened.status, saved.status]).toEqual([200, 200]);
      const shown = opened.body as { params: { params: { content: object[] } } };
      expect(shown.params.params.content).toHaveLength(row.content.length);
      expect(shown.params.params.content[1]).toEqual({ useSeparator: 'auto' });
      expect(await bench.paramsOf(column.id)).toEqual({
        ...column.params,
        content: [first, { useSeparator: 'auto' }, ...rest],
      });
    });

    it('[H5P-002] a book chapter without a content type is emptied, and refused when it holds a named piece', async () => {
      // Arrange: the example's first chapter without its name, once with its pieces' names and once without
      const book = await example<{ chapters: Piece[] }>('H5P.InteractiveBook');
      const [chapter, ...rest] = book.params.chapters;
      const holdingNamed = nameless(chapter?.params ?? {});
      const holdingNone = nameless({ content: [{ content: { params: { text: hiddenMarkup } } }] });
      const withChapter = (first: object) => ({ ...book.params, chapters: [first, ...rest] });
      // Act
      const refused = await book.save(withChapter(holdingNamed));
      const afterRefusal = await bench.paramsOf(book.id);
      const saved = await book.save(withChapter(holdingNone));
      // Assert: the refusal stored nothing; the accepted save kept the chapter's place, empty
      expect(refused.status).toBe(403);
      expect(refused.body).toMatchObject({ errorCode: 'hvl:sub-content-not-allowed' });
      expect(afterRefusal).toEqual(book.params);
      expect(saved.status, JSON.stringify(saved.body)).toBe(200);
      expect(await bench.paramsOf(book.id)).toEqual(
        withChapter({ subContentId: holdingNone.subContentId, params: {}, metadata: {} }),
      );
    });

    it('[SEC-008] a copy of a stored activity leaves the content of a piece without a content type behind', async () => {
      // Arrange: a row the editor would not write; the nameless question also names a file nobody stored
      const set = await example<{ questions: Piece[] }>('H5P.QuestionSet');
      const [first, ...rest] = set.params.questions;
      const media = { type: { params: { file: { path: 'images/finst-ikkje.png', mime: 'image/png' } } } };
      const piece = nameless({ question: hiddenMarkup, media });
      const row = { ...set.params, questions: [first, piece, ...rest] };
      await storeRow(set.id, row);
      // Act
      const copied = await request(bench.api)
        .post(`/api/content/${set.id}/duplicate`)
        .set(...bench.as(bench.owner.actor));
      // Assert: the copy is made without the content; the source's row changes only at its own next save
      expect(copied.status, JSON.stringify(copied.body)).toBe(201);
      const copy = await bench.paramsOf((copied.body as { contentId: string }).contentId);
      expect(copy).toEqual({
        ...set.params,
        questions: [first, { subContentId: piece.subContentId, params: {}, metadata: {} }, ...rest],
      });
      expect(await bench.paramsOf(set.id)).toEqual(row);
    });
  });
});
