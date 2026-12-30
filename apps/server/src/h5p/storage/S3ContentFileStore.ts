/**
 * S3ContentFileStore — reads and writes the media files of H5P activities in S3.
 *
 * Why: activity files (images, video, audio) can be large and are served to many learners; S3 keeps them
 *      out of PostgreSQL and available to every node. PrismaContentStorage keeps the file list in the database.
 * Spec: H5P-004, SEC-005
 * Invariants:
 *   - Key: `content/<contentId>/<file name>`; names are checked by `assertSafeObjectName`. The ID is written in
 *     lower case, the form the database stores, so every spelling of one ID names the same files (D-131, D-139).
 *   - Writes stop at `maxFileSize` bytes and report size and SHA-256 of what was stored.
 *   - A file is read in pieces, the next one only when its reader has room (D-228): a reader who waits keeps no
 *     connection of the client.
 * Collaborators: ./s3Objects.ts, ./storedFilePieces.ts, ./PrismaContentStorage.ts.
 * Tests: apps/server/test/h5p/contentStorage.int.test.ts, apps/server/test/h5p/S3ContentFileStore.test.ts,
 *   apps/server/test/h5p/storage/storedFileReading.test.ts, apps/server/test/h5p/storage/storedFileFaults.test.ts,
 *   apps/server/test/h5p/storage/storedFileMemory.test.ts, apps/server/test/h5p/storage/storedFilePieces.int.test.ts
 */
import type { Readable } from 'node:stream';
import {
  DeleteObjectCommand,
  DeleteObjectsCommand,
  ListObjectsV2Command,
  type S3Client,
} from '@aws-sdk/client-s3';
import { assertSafeObjectName, keyForUpload, limitedUpload } from './s3Objects.js';
import { openStoredFile } from './storedFilePieces.js';

/** The key prefix of one activity's files, under its ID in lower case. */
const prefixOf = (contentId: string): string => `content/${assertSafeObjectName(contentId).toLowerCase()}/`;

/** File storage for activity content in one bucket. */
export class S3ContentFileStore {
  /**
   * @param s3 - Client.
   * @param bucket - Bucket for content files (S3_CONTENT_BUCKET).
   * @param maxFileSize - Upload limit in bytes (SEC-005).
   * @param onFileChanged - Called once for each read that ends because the file was replaced or removed meanwhile.
   */
  constructor(
    private readonly s3: S3Client,
    private readonly bucket: string,
    private readonly maxFileSize: number,
    private readonly onFileChanged?: () => void,
  ) {}

  /**
   * The object key of a content file.
   * @param contentId - Activity ID.
   * @param filename - File name inside the activity.
   * @returns `content/<contentId>/<filename>`.
   */
  key(contentId: string, filename: string): string {
    return `${prefixOf(contentId)}${assertSafeObjectName(filename)}`;
  }

  /**
   * Stores a file.
   * @param contentId - Activity ID.
   * @param filename - File name inside the activity.
   * @param data - File contents.
   * @returns Key, size and SHA-256.
   */
  async put(
    contentId: string,
    filename: string,
    data: Readable,
  ): Promise<{ key: string; size: number; sha256: string }> {
    const key = keyForUpload(data, () => this.key(contentId, filename));
    const { size, sha256 } = await limitedUpload(
      this.s3,
      { Bucket: this.bucket, Key: key },
      data,
      this.maxFileSize,
    );
    return { key, size, sha256 };
  }

  /**
   * Streams a file, or an inclusive byte range of it (video seeking).
   * @param key - Object key from the database.
   * @param rangeStart - First byte.
   * @param rangeEnd - Last byte.
   * @returns The file's bytes; the promise resolves when the storage has answered for the first of them.
   * @throws The storage's error when the file is missing.
   */
  async get(key: string, rangeStart?: number, rangeEnd?: number): Promise<Readable> {
    const file = { bucket: this.bucket, key, start: rangeStart, end: rangeEnd };
    return openStoredFile(this.s3, file, this.onFileChanged);
  }

  /**
   * Deletes one file.
   * @param key - Object key from the database.
   */
  async delete(key: string): Promise<void> {
    await this.s3.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: key }));
  }

  /**
   * Deletes every file of an activity, including any the database does not know about.
   * @param contentId - Activity ID.
   * @throws Error when S3 reports that any file could not be deleted.
   */
  async deleteAll(contentId: string): Promise<void> {
    const Prefix = prefixOf(contentId);
    let ContinuationToken: string | undefined;
    do {
      const page = await this.s3.send(
        new ListObjectsV2Command({
          Bucket: this.bucket,
          Prefix,
          ...(ContinuationToken ? { ContinuationToken } : {}),
        }),
      );
      await this.deleteKeys(
        contentId,
        (page.Contents ?? []).flatMap(({ Key }) => Key ?? []),
      );
      ContinuationToken = page.IsTruncated ? page.NextContinuationToken : undefined;
    } while (ContinuationToken);
  }

  /**
   * Deletes files of one activity by their keys, a thousand at a time.
   * @param contentId - Activity ID, for the error.
   * @param keys - Object keys from the database; one that is not there is no error.
   * @throws Error when S3 reports that any file could not be deleted.
   */
  async deleteKeys(contentId: string, keys: readonly string[]): Promise<void> {
    for (let from = 0; from < keys.length; from += 1000) {
      const Objects = keys.slice(from, from + 1000).map((Key) => ({ Key }));
      const { Errors } = await this.s3.send(
        new DeleteObjectsCommand({ Bucket: this.bucket, Delete: { Objects } }),
      );
      // WHY: S3 answers 200 with a per-key Errors list; ignoring it would leave orphaned media after a purge.
      if (Errors?.length) {
        throw new Error(
          `could not delete ${Errors.length} file(s) of content ${contentId}: ${Errors[0]?.Code}`,
        );
      }
    }
  }
}
