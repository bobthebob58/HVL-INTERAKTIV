/**
 * PrismaContentStorage — H5P's content store: activity metadata and parameters in PostgreSQL, files in S3.
 *
 * Why: activities must be queryable (ownership, visibility, insight joins) and shared by every node, so
 *      they live in PostgreSQL; their media files go to S3 through S3ContentFileStore (H5P-004, D-025).
 * Spec: H5P-004
 * Invariants:
 *   - Only the user's ID is stored as owner; H5P's user object (name, e-mail) is never persisted.
 *   - The database row is the source of truth for which files exist; S3 holds only their bytes.
 *   - A file that a save removed is "not found", except by work that asks for it (./storedFileRows.ts). An ID that is not
 *     a UUID is "not found" without reaching the database.
 *   - Every row `addContent` creates is reported to ./contentCreations.ts, so what failed can remove it.
 *   - `addContent` creates a row, and sets its owner, only when it is called without an ID. With an ID it updates
 *     the existing row through ./contentUpdate.ts and answers "not found" when there is none (H5P-006, D-117).
 *   - An update writes the parameters, the marks of the files they name or no longer name, and what the save changes
 *     of version and learner state in one transaction (./contentUpdate.ts, D-093).
 *   - A file is stored only while its activity has room for it (./activityFileRoom.ts, D-139), under the stored ID.
 * Collaborators: ./S3ContentFileStore.ts, ./storedFileRows.ts, ./contentUsage.ts, ./contentCreations.ts,
 *   ./contentUpdate.ts, ./activityFileRoom.ts, ../../infra/prismaClient.ts, H5PEditor.
 * Tests: apps/server/test/h5p/contentStorage.int.test.ts, apps/server/test/h5p/storage/removedFile*.int.test.ts,
 *   apps/server/test/learningDesign/safeEditing/safeEditingFailures.int.test.ts
 */
import type { Readable } from 'node:stream';
import {
  H5pError,
  type ContentId,
  type IContentMetadata,
  type IContentStorage,
  type IFileStats,
  type ILibraryName,
  type IUser,
} from '@lumieducation/h5p-server';
import type { Prisma } from '../../generated/prisma/client.js';
import type { Database } from '../../infra/prismaClient.js';
import type { ActivityFileLimits } from '../activityFileBudget.js';
import { storeFileWithinLimits } from './activityFileRoom.js';
import { noteContentCreated } from './contentCreations.js';
import { updateStoredContent } from './contentUpdate.js';
import { countLibraryUsage } from './contentUsage.js';
import type { S3ContentFileStore } from './S3ContentFileStore.js';
import { assertStorableText } from './storableText.js';
import { findStoredFile, hasStoredFile, listStoredFiles, recordStoredFile } from './storedFileRows.js';
import { isContentUuid } from '../contentIds.js';

const json = (value: unknown) => value as Prisma.InputJsonValue;

/** `IContentStorage` on PostgreSQL (Prisma) and S3. */
export class PrismaContentStorage implements IContentStorage {
  /**
   * @param db - Database client.
   * @param files - S3 store for content files.
   * @param fileLimits - The limit for one activity's files; D-139's when left out.
   */
  constructor(
    private readonly db: Database,
    private readonly files: S3ContentFileStore,
    private readonly fileLimits?: ActivityFileLimits,
  ) {}

  /** Creates an activity, or replaces metadata and parameters of an existing one (resetting state when marked). */
  async addContent(
    metadata: IContentMetadata,
    content: unknown,
    user: IUser,
    contentId?: ContentId,
  ): Promise<ContentId> {
    assertStorableText(content, metadata);
    const data = {
      mainLibrary: metadata.mainLibrary,
      title: metadata.title,
      params: json(content),
      metadata: json(metadata),
    };
    if (contentId === undefined) {
      const created = await this.db.h5PContent.create({
        data: { ...data, ownerUserId: user.id },
        select: { id: true },
      });
      noteContentCreated(created.id);
      return created.id;
    }
    // SECURITY: with an ID this only updates. An ID with no row is "not found", never a new row (D-117).
    if (!isContentUuid(contentId) || !(await updateStoredContent(this.db, contentId, data, this.fileLimits)))
      throw new H5pError('storage-file-implementations:content-not-found', { contentId }, 404);
    return contentId;
  }

  /** Stores a file of an activity (replacing a file with the same name). */
  async addFile(contentId: ContentId, filename: string, readStream: Readable, _user?: IUser): Promise<void> {
    // SECURITY: under the stored ID, and only while the activity has room for the file (D-131, D-139).
    const id = (await this.requireContent(contentId)).id;
    const file = { contentId: id, filename, stream: readStream };
    const stored = await storeFileWithinLimits({ db: this.db, files: this.files }, file, this.fileLimits);
    const { key: s3Key, size, sha256 } = stored;
    await recordStoredFile(this.db, id, filename, { s3Key, size, sha256 });
  }

  /** True when the activity exists. */
  async contentExists(contentId: ContentId): Promise<boolean> {
    return isContentUuid(contentId) && (await this.db.h5PContent.count({ where: { id: contentId } })) > 0;
  }

  /** Deletes an activity, its files and (by cascade) its learner state and statements. */
  async deleteContent(contentId: ContentId, _user?: IUser): Promise<void> {
    await this.requireContent(contentId);
    await this.files.deleteAll(contentId);
    await this.db.h5PContent.delete({ where: { id: contentId } });
  }

  /** Deletes one file the activity has; a removed one is left to ./removedFileDeletion.ts, also inside a save. */
  async deleteFile(contentId: ContentId, filename: string, _user?: IUser): Promise<void> {
    const row = await this.requireFile(contentId, filename, { removedAt: null });
    await this.files.delete(row.s3Key);
    await this.db.h5PContentFile.delete({ where: { id: row.id } });
  }

  /** True when the activity has a file with this name. */
  async fileExists(contentId: ContentId, filename: string): Promise<boolean> {
    return hasStoredFile(this.db, contentId, filename);
  }

  /** Size and creation time of a file. */
  async getFileStats(contentId: ContentId, file: string, _user?: IUser): Promise<IFileStats> {
    const row = await this.requireFile(contentId, file);
    return { size: row.size, birthtime: row.createdAt };
  }

  /** Streams a file, or an inclusive byte range of it. */
  async getFileStream(
    contentId: ContentId,
    file: string,
    _user: IUser,
    rangeStart?: number,
    rangeEnd?: number,
  ): Promise<Readable> {
    const row = await this.requireFile(contentId, file);
    return this.files.get(row.s3Key, rangeStart, rangeEnd);
  }

  /** H5P metadata (h5p.json) of an activity. */
  async getMetadata(contentId: ContentId, _user?: IUser): Promise<IContentMetadata> {
    return (await this.requireContent(contentId)).metadata as unknown as IContentMetadata;
  }

  /** H5P parameters (content.json) of an activity. */
  async getParameters(contentId: ContentId, _user?: IUser): Promise<unknown> {
    return (await this.requireContent(contentId)).params;
  }

  /** How many activities use a library. */
  async getUsage(library: ILibraryName): Promise<{ asDependency: number; asMainLibrary: number }> {
    return countLibraryUsage(this.db, library);
  }

  /** IDs of all activities, or of the activities a user owns. */
  async listContent(user?: IUser): Promise<ContentId[]> {
    const rows = await this.db.h5PContent.findMany({
      where: user ? { ownerUserId: user.id } : {},
      select: { id: true },
      orderBy: { createdAt: 'asc' },
    });
    return rows.map((r) => r.id);
  }

  /** Names of an activity's files. */
  async listFiles(contentId: ContentId, _user?: IUser): Promise<string[]> {
    return listStoredFiles(this.db, contentId);
  }

  private async requireContent(contentId: ContentId) {
    const row = isContentUuid(contentId)
      ? await this.db.h5PContent.findUnique({ where: { id: contentId } })
      : null;
    if (!row) throw new H5pError('storage-file-implementations:content-not-found', { contentId }, 404);
    return row;
  }

  private async requireFile(contentId: ContentId, filename: string, which?: { removedAt: null }) {
    const row = await findStoredFile(this.db, contentId, filename, which);
    if (!row) throw new H5pError('content-file-missing', { file: filename, contentId }, 404);
    return row;
  }
}
