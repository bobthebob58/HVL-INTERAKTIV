/**
 * Tests the archive shapes: an archived activity carries its ID, title and two dates only, the course count is a
 * whole number and never a name, and the four archive routes are portal routes without a body.
 *
 * Spec: PROD-016, DOC-012
 */
import { describe, expect, it } from 'vitest';
import { API_ROUTES, archivedContentSchema, canvasCourseCountSchema } from '../src/index.js';

const item = {
  id: '0192f0c4-0000-7000-8000-000000000001',
  title: 'Gamal quiz',
  archivedAt: '2026-12-01T12:00:00.000Z',
  removeAfter: '2026-12-31T12:00:00.000Z',
};

describe('[PROD-016] the archive shapes', () => {
  it('[PROD-016] an archived activity is its ID, title and two dates, nothing about another person', () => {
    // Act and assert
    expect(archivedContentSchema.parse(item)).toEqual(item);
    expect(archivedContentSchema.safeParse({ ...item, ownerUserId: item.id }).success).toBe(false);
    expect(archivedContentSchema.safeParse({ ...item, archivedAt: 'i går' }).success).toBe(false);
  });

  it('[PROD-016] the Canvas course count is a whole number of zero or more, and nothing else', () => {
    // Act and assert
    expect(canvasCourseCountSchema.parse({ count: 2 })).toEqual({ count: 2 });
    for (const bad of [{ count: -1 }, { count: 1.5 }, { count: 1, courses: ['MAT101'] }]) {
      expect(canvasCourseCountSchema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
  });

  it('[DOC-012] the four archive routes are portal routes without a body', () => {
    // Arrange
    const ids = ['listArchivedContent', 'countCanvasCourses', 'archiveContent', 'restoreContent'];
    // Act
    const routes = API_ROUTES.filter((route) => ids.includes(route.operationId));
    // Assert
    expect(routes.map((route) => [route.operationId, route.auth, 'body' in route])).toEqual(
      ids.map((id) => [id, 'portal', false]),
    );
  });
});
