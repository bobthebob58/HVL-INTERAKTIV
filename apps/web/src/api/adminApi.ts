/**
 * adminApi — the admin page's requests: one page of every activity, the hand-over and the admin people search.
 *
 * Why: an admin sees who owns what and hands an activity over when a teacher leaves HVL (PROD-017, D-182).
 * Spec: PROD-017
 * Invariants:
 *   - Portal requests only; the hand-over carries the CSRF token (./apiRequest.ts). The server checks the admin role.
 *   - The search is sent only when it is not empty, and the page only from 2, so the first page has one address.
 *   - PRIVACY: the people query lives only in the request; it is never stored.
 * Collaborators: ./apiRequest.ts, ../features/admin/AdminWorkspace.tsx, ../features/admin/HandOverDialog.tsx,
 *   @hvl-interaktiv/api-contract.
 * Tests: apps/web/test/features/AdminView.test.tsx
 */
import type { AdminContentPage, HandOverResponse, PeopleSearchResponse } from '@hvl-interaktiv/api-contract';
import { apiRequest, type ApiAuth, type ApiResult } from './apiRequest';

/**
 * Activities per page of the admin list: the contract's `ADMIN_CONTENT_PAGE_SIZE` (the web app imports only types
 * from the contract, so a test keeps the two equal).
 */
export const ADMIN_PAGE_SIZE = 50;

/**
 * The address of one page of the admin list.
 * @param q - The trimmed search; empty for none.
 * @param page - The page, from 1.
 * @returns The path with its query.
 */
export function adminContentPath(q: string, page: number): string {
  const query = new URLSearchParams();
  if (q) query.set('q', q);
  if (page > 1) query.set('page', String(page));
  const text = query.toString();
  return text ? `/api/admin/content?${text}` : '/api/admin/content';
}

/**
 * One page of every activity.
 * @param q - The trimmed search; empty for none.
 * @param page - The page, from 1.
 * @param auth - The credential.
 * @returns The page and the total.
 */
export const listAllContent = (
  q: string,
  page: number,
  auth: ApiAuth,
): Promise<ApiResult<AdminContentPage>> => apiRequest<AdminContentPage>(adminContentPath(q, page), auth);

/**
 * Hands an activity over to a new owner.
 * @param contentId - The activity.
 * @param userId - The new owner, from the admin people search.
 * @param auth - The credential.
 * @returns The new owner's name, or the server's refusal.
 */
export const handOverContent = (
  contentId: string,
  userId: string,
  auth: ApiAuth,
): Promise<ApiResult<HandOverResponse>> =>
  apiRequest<HandOverResponse>(`/api/admin/content/${encodeURIComponent(contentId)}/owner`, auth, {
    method: 'POST',
    body: { userId },
  });

/**
 * Findable HVL staff, as the co-author search finds them.
 * @param query - The cleaned query, at least 3 characters.
 * @param auth - The credential.
 * @returns At most 10 people.
 */
export const searchPeopleAsAdmin = (query: string, auth: ApiAuth): Promise<ApiResult<PeopleSearchResponse>> =>
  apiRequest<PeopleSearchResponse>(`/api/admin/people?q=${encodeURIComponent(query)}`, auth);
