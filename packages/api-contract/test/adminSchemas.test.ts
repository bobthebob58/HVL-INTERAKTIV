/**
 * Tests the admin page's shapes: the list's query takes one line of 1 to 100 characters and a whole page number from
 * 1; an item names the owner by display name only and carries no learner data; a page holds at most 50; a hand-over
 * names a user ID; and the three admin routes are `admin` routes.
 *
 * Spec: PROD-017, DOC-012
 */
import { describe, expect, it } from 'vitest';
import {
  ADMIN_CONTENT_PAGE_SIZE,
  API_ROUTES,
  adminContentItemSchema,
  adminContentPageSchema,
  adminContentQuerySchema,
  handOverRequestSchema,
} from '../src/index.js';

const item = {
  id: '0192f0c4-0000-7000-8000-000000000001',
  title: 'Quiz',
  ownerName: 'Kari Nordmann',
  status: 'draft',
  archivedAt: null,
  removeAfter: null,
  updatedAt: '2026-12-01T12:00:00.000Z',
};

describe('[PROD-017] the admin page’s shapes', () => {
  it('[PROD-017] the search is one line of 1 to 100 characters, and the page a whole number from 1', () => {
    // Act and assert
    expect(adminContentQuerySchema.parse({ q: '  kari ', page: '2' })).toEqual({ q: 'kari', page: 2 });
    expect(adminContentQuerySchema.parse({})).toEqual({});
    for (const bad of [
      { q: '' },
      { q: 'x'.repeat(101) },
      { q: 'a\nb' },
      { page: '0' },
      { page: '1.5' },
      { page: ['1'] },
    ]) {
      expect(adminContentQuerySchema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
  });

  it('[PROD-017] an item names the owner by display name only and carries no learner data', () => {
    // Act and assert
    expect(adminContentItemSchema.parse(item)).toEqual(item);
    for (const extra of [{ ownerUserId: item.id }, { ownerEmail: 'kari@hvl.no' }, { learnerCount: 3 }]) {
      expect(adminContentItemSchema.safeParse({ ...item, ...extra }).success, JSON.stringify(extra)).toBe(
        false,
      );
    }
  });

  it('[PROD-017] a page holds at most 50 items, and a hand-over names a user ID', () => {
    // Arrange
    const items = Array.from({ length: ADMIN_CONTENT_PAGE_SIZE + 1 }, () => item);
    // Act and assert
    expect(adminContentPageSchema.safeParse({ items, page: 1, pageSize: 50, total: 51 }).success).toBe(false);
    expect(handOverRequestSchema.safeParse({ userId: item.id }).success).toBe(true);
    expect(handOverRequestSchema.safeParse({ userId: 'kari@hvl.no' }).success).toBe(false);
  });

  it('[DOC-012] the three admin routes authenticate as admin', () => {
    // Act
    const admin = API_ROUTES.filter((route) => route.path.startsWith('/admin/'));
    // Assert
    expect(admin.map((route) => [route.operationId, route.auth])).toEqual([
      ['listAllContent', 'admin'],
      ['handOverContent', 'admin'],
      ['searchPeopleAsAdmin', 'admin'],
    ]);
  });
});
