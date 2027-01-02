/**
 * contentFingerprint — one short text that stands for what an activity holds as it is stored now: its content type,
 * title, parameters and metadata.
 *
 * Why: two people, or one person in two tabs, can have the same activity open. The form that is saved last builds on a
 *      version that is no longer the stored one, and would replace the other's work without a word. The editor page
 *      therefore gets this text with the activity and sends it back with the save, and the server compares (D-248).
 *      `updatedAt` would not do: it also changes when somebody publishes, hands over or changes who can see the activity,
 *      and the author would be asked for nothing.
 * Spec: PROD-013, H5P-006
 * Invariants:
 *   - Only what an editor save replaces is in it (../h5p/storage/contentUpdate.ts `StoredContentUpdate`).
 *   - It is taken from the row as the database gives it. PostgreSQL stores the keys of a JSON value in one fixed order, so
 *     two reads of one version give the same text.
 *   - SECURITY: it tells whether an activity has changed, so a route gives it only to a person who may edit.
 * Collaborators: ./PublishedSaveGate.ts (compares and reads it), ./ContentOutdatedError.ts,
 *   ../http/routes/contentRoutes.ts, ../h5p/render/client/editorPage.js (keeps it while the form is open).
 * Tests: apps/server/test/content/contentFingerprint.test.ts, apps/server/test/content/outdatedSave.int.test.ts,
 *   apps/server/test/content/outdatedSaveOthers.int.test.ts
 */
import { createHash } from 'node:crypto';
import { isContentUuid } from '../h5p/contentIds.js';
import type { Database } from '../infra/prismaClient.js';

/** The columns a fingerprint is made of, as a Prisma `select`. */
export const FINGERPRINT_COLUMNS = { mainLibrary: true, title: true, params: true, metadata: true } as const;

/** What a fingerprint is made of. */
export type FingerprintedContent = Readonly<Record<keyof typeof FINGERPRINT_COLUMNS, unknown>>;

/**
 * The fingerprint of a stored version.
 * @param row - The activity's row, read with {@link FINGERPRINT_COLUMNS}.
 * @returns A SHA-256 in hexadecimal.
 * @spec PROD-013
 */
export const contentFingerprint = ({ mainLibrary, title, params, metadata }: FingerprintedContent): string =>
  createHash('sha256')
    .update(JSON.stringify([mainLibrary, title, params, metadata]))
    .digest('hex');

/**
 * Reads the fingerprint of what is stored now.
 * @param db - The database.
 * @param contentId - The activity.
 * @returns The fingerprint, or undefined when there is no such activity.
 */
export async function storedFingerprint(db: Database, contentId: string): Promise<string | undefined> {
  if (!isContentUuid(contentId)) return undefined;
  const row = await db.h5PContent.findUnique({ where: { id: contentId }, select: FINGERPRINT_COLUMNS });
  return row ? contentFingerprint(row) : undefined;
}
