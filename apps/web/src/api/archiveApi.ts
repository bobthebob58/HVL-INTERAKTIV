/**
 * archiveApi — archiving and restoring an activity, the person's own archived activities and the number of Canvas
 * courses an activity has been opened in.
 *
 * Why: a delete archives instead (PROD-016, D-181): the activity is hidden at once and can be restored for 30 days.
 *      The «Arkiver» question says in how many Canvas courses, at least, students will see «Ikkje tilgjengeleg»,
 *      and the start page lists the archive with «Hent fram att».
 * Spec: PROD-016
 * Invariants:
 *   - Portal requests only; the two POSTs carry the CSRF token (./apiRequest.ts). The server decides who may.
 * Collaborators: ./apiRequest.ts, ../features/sharing/useArchiveQuestion.tsx, ../features/portal/ArchivedList.tsx,
 *   ../features/admin/AdminWorkspace.tsx, @hvl-interaktiv/api-contract.
 * Tests: apps/web/test/features/ArchiveSection.test.tsx, apps/web/test/features/ArchivedList.test.tsx,
 *   apps/web/test/features/AdminView.test.tsx
 */
import type { ArchivedContentList, CanvasCourseCount } from '@hvl-interaktiv/api-contract';
import { apiRequest, type ApiAuth, type ApiResult } from './apiRequest';

const contentPath = (contentId: string, rest: string): string =>
  `/api/content/${encodeURIComponent(contentId)}${rest}`;

/**
 * In how many Canvas courses the activity has been opened: a lower bound of where it is placed (D-189).
 * @param contentId - The activity.
 * @param auth - The credential.
 * @returns The count, for its owner or an admin.
 */
export const countCanvasCourses = (contentId: string, auth: ApiAuth): Promise<ApiResult<CanvasCourseCount>> =>
  apiRequest<CanvasCourseCount>(contentPath(contentId, '/canvas-courses'), auth);

/**
 * Archives an activity.
 * @param contentId - The activity.
 * @param auth - The credential.
 * @returns 204, or the server's refusal.
 */
export const archiveContent = (contentId: string, auth: ApiAuth): Promise<ApiResult<undefined>> =>
  apiRequest<undefined>(contentPath(contentId, '/archive'), auth, { method: 'POST' });

/**
 * Restores an archived activity exactly as it was.
 * @param contentId - The activity.
 * @param auth - The credential.
 * @returns 204, or the server's refusal.
 */
export const restoreContent = (contentId: string, auth: ApiAuth): Promise<ApiResult<undefined>> =>
  apiRequest<undefined>(contentPath(contentId, '/restore'), auth, { method: 'POST' });

/**
 * The person's own archived activities.
 * @param auth - The credential.
 * @returns The list, the latest archived first.
 */
export const listArchivedContent = (auth: ApiAuth): Promise<ApiResult<ArchivedContentList>> =>
  apiRequest<ArchivedContentList>('/api/archived-content', auth);
