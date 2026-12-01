/**
 * Integration tests that an archived activity is hidden from every list and every way in (D-181): the access facts
 * every route reads (the launch, the player, the activity page, insight, saved progress and results), the author's
 * start page, the content bank, the Canvas picker, the planner, the mappe, and the course-code suggestions; and that
 * a restore brings it back to each of them.
 *
 * Spec: PROD-016, LTI-006, PROD-007, PED-031, MAPPE-001
 */
import { afterAll, beforeAll, expect, it } from 'vitest';
import { authoredContent } from '../../src/content/contentSummaries.js';
import { PrismaContentAccessRepository } from '../../src/h5p/permissions/ContentAccessRepository.js';
import { readBank } from '../../src/learningDesign/collaboration/bankEntries.js';
import { mappeActivityItems } from '../../src/learningDesign/mappe/mappeActivitySource.js';
import { courseCodeSuggestions } from '../../src/learningDesign/metadata/authorCourses.js';
import { plannerActivities } from '../../src/learningDesign/metadata/plannerSource.js';
import type { CourseCode } from '@hvl-interaktiv/api-contract';
import { listPickerActivities } from '../../src/lti/deepLinking/deepLinkActivities.js';
import { openApiTestbed, type TestPrincipal } from '../support/apiTestbed.js';
import { describeWithServices } from '../support/services.js';

const COURSE = 'ARK101' as CourseCode;

describeWithServices('[PROD-016] an archived activity is hidden everywhere', () => {
  const tb = openApiTestbed();
  let author: TestPrincipal;
  let reader: TestPrincipal;
  let live: string;
  let archivedOne: string;

  /** A published, bank-listed activity with a course code, as every list would show it. */
  const shownEverywhere = async (title: string): Promise<string> => {
    const id = await tb.content(author.principal.userId, {
      title,
      status: 'published',
      visibility: 'organisation',
    });
    await tb.db.h5PContent.update({ where: { id }, data: { bankListedAt: new Date() } });
    await tb.db.learningDesignMetadata.create({ data: { contentId: id, courseCode: COURSE } });
    return id;
  };
  const setArchived = (id: string, at: Date | null) =>
    tb.db.h5PContent.update({ where: { id }, data: { archivedAt: at } });

  /** The IDs each list and the access facts show the author or the reader. */
  const seen = async () => ({
    facts: await new PrismaContentAccessRepository(tb.db).factsFor(archivedOne),
    startPage: (await authoredContent(tb.db, author.principal.userId)).map((a) => a.id),
    bank: (await readBank(tb.db, reader.principal)).items.map((e) => e.contentId),
    picker: (await listPickerActivities(tb.db, author.principal.userId)).map((a) => a.id),
    planner: (await plannerActivities(tb.db, author.principal.userId, COURSE)).activities.map(
      (a) => a.contentId,
    ),
    mappe: (await mappeActivityItems(tb.db, author.principal.userId)).map((a) => a.contentId),
  });

  beforeAll(async () => {
    author = await tb.principal('author');
    reader = await tb.principal('author');
    // PRIVACY: the bank shows a listing only while its owner is findable staff (D-091).
    await tb.db.user.update({
      where: { id: author.principal.userId },
      data: { coAuthorSearchableAt: new Date() },
    });
    live = await shownEverywhere('Levande');
    archivedOne = await shownEverywhere('Arkivert');
  });
  afterAll(() => tb.close());

  it('[PROD-016] while archived, the access facts and every list leave it out, and keep the live one', async () => {
    // Arrange
    await setArchived(archivedOne, new Date());
    // Act
    const lists = await seen();
    // Assert
    expect(lists.facts).toBeUndefined();
    for (const ids of [lists.startPage, lists.bank, lists.picker, lists.planner, lists.mappe]) {
      expect(ids).toContain(live);
      expect(ids).not.toContain(archivedOne);
    }
  });

  it('[PROD-016] a restore brings it back to the access facts and to every list', async () => {
    // Arrange
    await setArchived(archivedOne, new Date());
    // Act
    await setArchived(archivedOne, null);
    const lists = await seen();
    // Assert
    expect(lists.facts).toMatchObject({ contentId: archivedOne, status: 'published' });
    for (const ids of [lists.startPage, lists.bank, lists.picker, lists.planner, lists.mappe]) {
      expect(ids).toContain(archivedOne);
    }
  });

  it('[PED-031] the course codes of archived activities are not suggested', async () => {
    // Arrange
    const only = await tb.principal('author');
    const id = await tb.content(only.principal.userId);
    await tb.db.learningDesignMetadata.create({ data: { contentId: id, courseCode: 'BORT202' } });
    await setArchived(id, new Date());
    // Act
    const suggestions = await courseCodeSuggestions(tb.db, only.principal.userId);
    // Assert
    expect(JSON.stringify(suggestions)).not.toContain('BORT202');
  });
});
