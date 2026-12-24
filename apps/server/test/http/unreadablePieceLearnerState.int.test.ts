/**
 * Integration tests, on the real content types and through the real routes, of what happens to learners' stored
 * progress when a save empties a piece that names no content type (D-223): the author is asked first when an
 * Interactive Book's chapter or a Course Presentation's element loses its content, and not when a Question Set's
 * nameless question does; and the empty entry the editor sends for an unused media field is no reason to ask.
 *
 * Spec: SEC-008, H5P-002, PROD-013
 */
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { afterAll, beforeAll, expect, it } from 'vitest';
import type { Prisma } from '../../src/generated/prisma/client.js';
import { structuralDifference } from '../../src/learningDesign/safeEditing/structuralChange.js';
import { structureSignature } from '../../src/learningDesign/safeEditing/structureSignature.js';
import {
  openSafeEditingBench,
  type BenchActivity,
  type SafeEditingBench,
} from '../learningDesign/safeEditing/safeEditingBench.js';
import { describeWithRealPackages } from '../support/realPackages.js';
import { describeWithServices } from '../support/services.js';

const EMPTIED = { params: {}, metadata: {} };

describeWithServices('[SEC-008] learners’ progress and a piece that names no content type', () => {
  describeWithRealPackages('[SEC-008] on the real content types', () => {
    let bench: SafeEditingBench;
    beforeAll(async () => {
      bench = await openSafeEditingBench();
    }, 240_000);
    afterAll(() => bench?.close());

    /** An example activity whose row then gets the parameters `change` makes of it, as no save would write them. */
    const withRow = async (type: string, change: (params: Record<string, unknown>) => object) => {
      const activity = await bench.importExample(type);
      const params = change(structuredClone(activity.params));
      const data = { params: params as Prisma.InputJsonObject };
      await bench.tb.db.h5PContent.update({ where: { id: activity.id }, data });
      return { activity, params };
    };
    /** The parameters H5P's editor is handed when the author opens the activity. */
    const opened = async ({ id }: BenchActivity): Promise<object> => {
      const res = await request(bench.tb.app).get(`/h5p/params/${id}`).set('Cookie', bench.author.cookie);
      expect(res.status).toBe(200);
      return (res.body as { params: { params: object } }).params.params;
    };

    it('[SEC-008] opening empties a book chapter, and the save that stores it asks before learners’ progress is reset', async () => {
      // Arrange: the example's second chapter has lost its name, and another learner has progress
      const { activity: book, params: row } = await withRow('H5P.InteractiveBook', (params) => {
        delete (params.chapters as { library?: string }[])[1]?.library;
        return params;
      });
      const other = await bench.addOtherLearnersState(book);
      // Act: the author opens the book and saves it without touching anything, then confirms
      const form = await opened(book);
      const asked = await bench.save(book, form);
      const afterAsking = { ...(await bench.stored(book.id)), keys: await bench.stateKeys(book.id) };
      const confirmed = await bench.save(book, form, { confirmLearnerStateReset: true });
      // Assert: the question changes nothing; the confirmed save empties the chapter in its place
      expect([asked.status, (asked.body as { errorCode?: string }).errorCode]).toEqual([
        409,
        'hvl:learner-state-reset-needed',
      ]);
      expect(afterAsking).toMatchObject({ params: row, version: 1, keys: [other] });
      expect(confirmed.status).toBe(200);
      const after = await bench.stored(book.id);
      const { chapters } = after.params as { chapters: object[] };
      expect(chapters).toHaveLength(2);
      expect(chapters[1]).toMatchObject(EMPTIED);
      expect(chapters[1]).not.toHaveProperty('library');
      expect(after.version).toBe(2);
      expect(await bench.stateKeys(book.id)).toEqual([]);
    });

    it('[SEC-008] the save that empties a nameless question of a Question Set keeps every learner’s progress', async () => {
      // Arrange
      const nameless = { params: { question: '<p>Løynd</p>' }, metadata: { title: 'Løynd' } };
      const { activity: set, params: row } = await withRow('H5P.QuestionSet', (params) => ({
        ...params,
        questions: (params.questions as object[]).toSpliced(1, 0, nameless),
      }));
      const other = await bench.addOtherLearnersState(set);
      // Act: the row's own parameters are saved, so the save itself does the emptying
      const saved = await bench.save(set, row);
      // Assert: nobody is asked; the question is empty in its place and the progress is still there
      expect(saved.status, JSON.stringify(saved.body)).toBe(200);
      const { params, version } = await bench.stored(set.id);
      const { questions } = params as { questions: object[] };
      expect(questions).toHaveLength((set.params.questions as object[]).length + 1);
      expect(questions[1]).toEqual(EMPTIED);
      expect(version).toBe(1);
      expect(await bench.stateKeys(set.id)).toEqual([other]);
    });

    it('[SEC-008] the save that removes the nameless piece of a slide’s element asks before progress is reset', async () => {
      // Arrange: the first element of the example's first slide has lost its name
      type Deck = { presentation: { slides: { elements: { action?: { library?: string } }[] }[] } };
      const { activity: deck, params: row } = await withRow('H5P.CoursePresentation', (params) => {
        delete (params as Deck).presentation.slides[0]?.elements[0]?.action?.library;
        return params;
      });
      const other = await bench.addOtherLearnersState(deck);
      // Act: the row's own parameters are saved, then saved again with the confirmation
      const asked = await bench.save(deck, row);
      const afterAsking = { ...(await bench.stored(deck.id)), keys: await bench.stateKeys(deck.id) };
      const confirmed = await bench.save(deck, row, { confirmLearnerStateReset: true });
      // Assert: the question changes nothing; the confirmed save stores the element without its piece
      expect([asked.status, (asked.body as { errorCode?: string }).errorCode]).toEqual([
        409,
        'hvl:learner-state-reset-needed',
      ]);
      expect(afterAsking).toMatchObject({ params: row, version: 1, keys: [other] });
      expect(confirmed.status, JSON.stringify(confirmed.body)).toBe(200);
      const after = (await bench.stored(deck.id)).params as Deck;
      expect(after.presentation.slides[0]?.elements[0]).not.toHaveProperty('action');
      expect(await bench.stateKeys(deck.id)).toEqual([]);
    });

    it('[H5P-002] saving the same activity again asks nothing when an unused media field came as an empty entry', async () => {
      // Arrange: H5P's editor sends `media.type` as {params: {}} when a True/False question has no media
      const set = await bench.importExample('H5P.QuestionSet');
      const trueFalse = {
        library: 'H5P.TrueFalse 1.8',
        subContentId: randomUUID(),
        metadata: { contentType: 'True/False Question', license: 'U', title: 'Undervegsvurdering' },
        params: {
          media: { type: { params: {} }, disableImageZooming: false },
          question: '<p>Undervegsvurdering gir karakter.</p>',
          correct: 'false',
        },
      };
      const sent = { ...set.params, questions: [...(set.params.questions as object[]), trueFalse] };
      expect((await bench.save(set, sent)).status).toBe(200);
      const first = await bench.stored(set.id);
      const other = await bench.addOtherLearnersState(set);
      // Act: the very same parameters again
      const again = await bench.save(set, sent);
      // Assert: no question, no new version, nothing lost
      expect(again.status, JSON.stringify(again.body)).toBe(200);
      expect(await bench.stored(set.id)).toEqual(first);
      expect(await bench.stateKeys(set.id)).toEqual([other]);
      const { questions } = first.params as { questions: { params: { media?: object } }[] };
      expect(questions.at(-1)?.params.media).toEqual({ disableImageZooming: false });
      // Assert: compared as it was sent, the entry would count as a structural change; the fitting takes it out first
      const signature = (params: unknown) => structureSignature(params, set.library);
      expect(structuralDifference(signature(first.params), signature(sent))).toMatchObject({ kind: 'facts' });
    });
  });
});
