/**
 * storedFileRows — the database rows of an activity's files, as PrismaContentStorage reads and records them.
 *
 * Why: the rows say which files an activity has, and every read must hide the removed ones in the same way
 *      (./removedFiles.ts). Here is the one place that asks.
 * Spec: H5P-004, SEC-004
 * Invariants:
 *   - SECURITY: a file a save removed is not found, except by work that asks for it (`withRemovedFiles`).
 *   - IDs that are not UUIDs, and file names no stored file can have (./storableFileName.ts), are "not found"
 *     without reaching the database.
 *   - A file stored again under the name of a removed one keeps the mark; only the write of the parameters takes it away
 *     (./fileMarks.ts), so a save that fails later has changed nothing. A row whose deletion has begun is no file: it is
 *     a file again once the new bytes are stored.
 * Collaborators: ./PrismaContentStorage.ts (the caller), ./removedFiles.ts, ./storableFileName.ts.
 * Tests: apps/server/test/h5p/contentStorage.int.test.ts,
 *   apps/server/test/h5p/storage/removedFileVisibility.int.test.ts
 */
import type { H5PContentFile } from '../../generated/prisma/client.js';
import type { Database } from '../../infra/prismaClient.js';
import { isContentUuid } from '../contentIds.js';
import { DELETION_BEGUN, visibleFiles } from './removedFiles.js';
import { isStorableFileName } from './storableFileName.js';

/**
 * Finds a file the running work may see.
 * @param db - Database client.
 * @param contentId - The activity, as the caller names it.
 * @param filename - The file's name inside the activity.
 * @param which - Which files count; those the running work may see by default.
 * @returns The file's row, or null.
 */
export async function findStoredFile(
  db: Database,
  contentId: string,
  filename: string,
  which = visibleFiles(),
): Promise<H5PContentFile | null> {
  // SECURITY: a name no stored file can have never reaches PostgreSQL, which refuses a NUL byte (a 500, D-110).
  if (!isContentUuid(contentId) || !isStorableFileName(filename)) return null;
  return db.h5PContentFile.findUnique({ where: { contentId_filename: { contentId, filename }, ...which } });
}

/**
 * Tells whether the activity has a file the running work may see.
 * @param db - Database client.
 * @param contentId - The activity, as the caller names it.
 * @param filename - The file's name inside the activity.
 * @returns True when it has.
 */
export async function hasStoredFile(db: Database, contentId: string, filename: string): Promise<boolean> {
  if (!isContentUuid(contentId) || !isStorableFileName(filename)) return false;
  return (await db.h5PContentFile.count({ where: { contentId, filename, ...visibleFiles() } })) > 0;
}

/**
 * Lists the files the running work may see.
 * @param db - Database client.
 * @param contentId - The activity.
 * @returns Their names, sorted.
 */
export async function listStoredFiles(db: Database, contentId: string): Promise<string[]> {
  if (!isContentUuid(contentId)) return [];
  const rows = await db.h5PContentFile.findMany({
    where: { contentId, ...visibleFiles() },
    select: { filename: true },
    orderBy: { filename: 'asc' },
  });
  return rows.map(({ filename }) => filename);
}

/**
 * Records a file whose bytes are stored.
 * @param db - Database client.
 * @param contentId - The activity, as stored.
 * @param filename - The file's name; an earlier file of this name is replaced.
 * @param stored - The object's key, size and SHA-256.
 */
export async function recordStoredFile(
  db: Database,
  contentId: string,
  filename: string,
  stored: Pick<H5PContentFile, 's3Key' | 'size' | 'sha256'>,
): Promise<void> {
  await db.h5PContentFile.upsert({
    where: { contentId_filename: { contentId, filename } },
    update: stored,
    create: { contentId, filename, ...stored },
  });
  await db.h5PContentFile.updateMany({
    where: { contentId, filename, removedAt: DELETION_BEGUN },
    data: { removedAt: null },
  });
}
