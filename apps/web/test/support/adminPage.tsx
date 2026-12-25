/**
 * adminPage — the admin page's test fixtures: a live and an archived activity as the list gives them, one page of
 * the list, and the page opened for an admin with the given answers (../../src/features/admin/AdminView.tsx).
 *
 * Why: the admin page's tests are split by subject and share these.
 * Spec: PROD-017, PROD-016
 * Invariants: the archived activity's removal day is far in the future, so its «Hent fram att» shows whatever the
 *   test machine's date.
 * Collaborators: ./fakeFetch.ts (the answers); a test may pass the `wrap` of ./commitOrder.tsx.
 * Tests: shared by AdminView.test.tsx, AdminRestore.test.tsx, AdminFocus.test.tsx, AdminHandOver.test.tsx,
 *   ArchiveQuestion.test.tsx and RestoreOnce.test.tsx in apps/web/test/features/.
 */
import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { AdminView } from '../../src/features/admin/AdminView';
import { fakeFetch, type FakeRoutes, type RecordedRequest } from './fakeFetch';

/** The live activity's ID. */
export const ID = '7d3c1a8e-5b2f-4c1d-9e8f-0a1b2c3d4e5f';
/** The archived activity's ID. */
export const OTHER = '0192f0c4-0000-7000-8000-00000000c002';

const session = (roles: string[]) => ({
  status: 200,
  body: { roles, locale: 'nn', hvlMember: true, studentAuthor: false, csrfToken: 'csrf-1' },
});

/** A published activity, as the admin list gives it. */
export const LIVE = {
  id: ID,
  title: 'Celler og vev',
  ownerName: 'Eva Eigar',
  status: 'published',
  archivedAt: null,
  removeAfter: null,
  updatedAt: '2026-11-30T10:00:00.000Z',
};

/** An archived draft whose owner has no name, removed on 31 December 2099. */
export const GONE = {
  ...LIVE,
  id: OTHER,
  title: 'Gamal quiz',
  ownerName: null,
  status: 'draft',
  archivedAt: '2099-12-01T10:00:00.000Z',
  removeAfter: '2099-12-31T10:00:00.000Z',
};

/**
 * One page of the admin list.
 * @param items - The activities.
 * @param total - How many there are in all.
 * @param at - The page.
 * @returns The answer.
 */
export const page = (items: unknown[], total = items.length, at = 1) => ({
  status: 200,
  body: { items, page: at, pageSize: 50, total },
});

/**
 * Opens the admin page with these answers.
 * @param routes - The answers besides the session.
 * @param roles - The person's roles; an admin by default.
 * @param wrap - Puts the page inside another element, such as a commit watch; the page alone by default.
 * @returns The recorded requests.
 */
export const openAdminPage = (
  routes: FakeRoutes,
  roles = ['learner', 'admin'],
  wrap: (ui: ReactElement) => ReactElement = (ui) => ui,
): RecordedRequest[] => {
  const requests = fakeFetch({ 'GET /auth/session': session(roles), ...routes });
  render(wrap(<AdminView />));
  return requests;
};
