/**
 * admin — the shapes of the admin page: every activity with its owner's name, state and last change, 50 at a time and
 * searchable, and the hand-over of an activity to another owner.
 *
 * Why: an admin must be able to see who owns what and hand an activity over when a teacher leaves HVL (PROD-017,
 *      D-182, Q27), and restore what was archived (PROD-016). The owner's display name is enough to find the person;
 *      e-mail addresses and Feide IDs stay out.
 * Spec: PROD-017, PROD-016, DOC-012
 * Invariants:
 *   - Dates are ISO 8601 strings in UTC; `archivedAt` and `removeAfter` are null for a live activity, and
 *     `removeAfter` is `archivedAt` plus 30 days.
 *   - PRIVACY: an item names the owner by display name only (null when unknown), never an e-mail address, a Feide ID
 *     or a user ID; it carries no learner's answer, result or count.
 *   - A search is one line of typed text, 1 to 100 characters after trimming (./textRules.ts); a page is a whole
 *     number from 1. A hand-over names the new owner by `User.id`, as the people search gives it.
 * Collaborators: ./routes/adminRoutes.ts, ./routes/adminSchemaNames.ts, ./content.ts (`contentStatusSchema`),
 *   ./collaboration.ts (the people search's answer), apps/server/src/http/api/adminRoutes.ts, apps/web.
 * Tests: packages/api-contract/test/adminSchemas.test.ts, apps/server/test/http/api/adminRoutes.int.test.ts,
 *   apps/server/test/http/api/adminHandOver.int.test.ts
 */
import { z } from 'zod';
import { contentStatusSchema } from './content.js';
import { oneLineText } from './textRules.js';

/** Activities per page of the admin list. */
export const ADMIN_CONTENT_PAGE_SIZE = 50;
/** The longest search the admin list takes. */
export const ADMIN_SEARCH_MAX_LENGTH = 100;

/** `GET /api/admin/content?q=&page=`: an optional search by title or owner's name, and the page (from 1). */
export const adminContentQuerySchema = z.strictObject({
  // SECURITY: one line of typed text (./textRules.ts, D-142): the search goes into a database query.
  q: oneLineText(z.string().trim().min(1).max(ADMIN_SEARCH_MAX_LENGTH))
    .optional()
    .describe('Part of a title or an owner’s name, in any case.'),
  page: z
    .string()
    .regex(/^[1-9]\d{0,5}$/)
    .transform(Number)
    .optional()
    .describe('The page, from 1; 50 activities a page.'),
});
/** The admin list's query, as parsed. */
export type AdminContentQuery = z.infer<typeof adminContentQuerySchema>;

/** One activity in the admin list. */
export const adminContentItemSchema = z.strictObject({
  id: z.uuid(),
  title: z.string(),
  /** The owner's display name; null when the account has none. */
  ownerName: z.string().min(1).nullable(),
  status: contentStatusSchema,
  /** When it was archived; null while it is live. */
  archivedAt: z.iso.datetime().nullable(),
  /** The earliest moment it is removed; null while it is live. */
  removeAfter: z.iso.datetime().nullable(),
  updatedAt: z.iso.datetime(),
});
/** One activity in the admin list. */
export type AdminContentItem = z.infer<typeof adminContentItemSchema>;

/** `GET /api/admin/content` → 200: one page of every activity, newest change first, and how many there are. */
export const adminContentPageSchema = z.strictObject({
  items: z.array(adminContentItemSchema).max(ADMIN_CONTENT_PAGE_SIZE),
  page: z.int().positive(),
  pageSize: z.literal(ADMIN_CONTENT_PAGE_SIZE),
  total: z.int().nonnegative(),
});
/** One page of the admin list. */
export type AdminContentPage = z.infer<typeof adminContentPageSchema>;

/** `POST /api/admin/content/:contentId/owner`: the new owner, from the people search. */
export const handOverRequestSchema = z.strictObject({ userId: z.uuid() });
/** The body of a hand-over. */
export type HandOverRequest = z.infer<typeof handOverRequestSchema>;

/** `POST /api/admin/content/:contentId/owner` → 200: the new owner's display name. */
export const handOverResponseSchema = z.strictObject({ ownerName: z.string().min(1).nullable() });
/** The answer of a hand-over. */
export type HandOverResponse = z.infer<typeof handOverResponseSchema>;
