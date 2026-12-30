/**
 * largeStoredFiles — puts large files into the storage as an activity's file or as an upload that is not saved yet, and
 * reads back what the storage holds of an activity.
 *
 * Why: a reader who has stopped shows only with a file larger than what the operating system holds for a connection.
 *      The storage emulator answers a whole read of an object that came in parts with a checksum that does not fit, and
 *      the server's own upload sends a large file in parts, so each file is put with one request here.
 * Spec: H5P-004, NFR-002
 * Invariants:
 *   - The objects are named and described as the storage classes name and describe them; an activity's file has its row.
 *   - What is stored is read back in ranges, so the emulator's checksum of a whole object plays no part.
 * Collaborators: ../../src/h5p/storage/S3TemporaryFileStorage.ts, ../../src/h5p/storage/PrismaContentStorage.ts (their
 *   client and buckets), ../../src/infra/prismaClient.ts.
 * Tests: used by apps/server/test/http/stoppedReaders.int.test.ts, apps/server/test/http/storedFileChanged.int.test.ts,
 *   apps/server/test/http/storedFileBroken.int.test.ts, apps/server/test/http/packageDownloadChangedFile.int.test.ts,
 *   apps/server/test/http/packageDownloadLeaving.int.test.ts, apps/server/test/http/packageDownload.int.test.ts,
 *   apps/server/test/http/uploadSharedByActivities.int.test.ts, apps/server/test/http/largeFileSaves.int.test.ts,
 *   apps/server/test/learningDesign/collaboration/duplicateChangedFile.int.test.ts,
 *   apps/server/test/learningDesign/collaboration/copyOfRemovedFile.int.test.ts and
 *   apps/server/test/learningDesign/safeEditing/pastedVideo.int.test.ts, and by the tests of
 *   apps/server/test/support/saveFaultBench.ts
 */
import { createHash } from 'node:crypto';
import {
  GetObjectCommand,
  ListMultipartUploadsCommand,
  ListObjectsV2Command,
  PutObjectCommand,
} from '@aws-sdk/client-s3';
import type { H5PEditor } from '@lumieducation/h5p-server';
import { PrismaContentStorage } from '../../src/h5p/storage/PrismaContentStorage.js';
import { S3TemporaryFileStorage } from '../../src/h5p/storage/S3TemporaryFileStorage.js';
import type { Database } from '../../src/infra/prismaClient.js';

const MIB = 1024 * 1024;

/** The size of a large file, in bytes: well above what the operating system holds for one connection. */
export const LARGE_BYTES = 12 * MIB;

/** What the storage holds of one activity. */
export interface StoredObjects {
  /** The whole objects, with their size and SHA-256. */
  readonly whole: { readonly key: string; readonly size: number; readonly sha256: string }[];
  /** The keys of objects of which only parts are stored. */
  readonly unfinished: string[];
}

/**
 * The SHA-256 of some bytes.
 * @param bytes - The bytes.
 * @returns The hash, in hexadecimal.
 */
export const sha256Of = (bytes: Uint8Array): string => createHash('sha256').update(bytes).digest('hex');

/** The storage client and the two buckets of an editor. */
function storageOf(editor: H5PEditor) {
  const { temporaryStorage: uploads, contentStorage: activities } = editor;
  if (!(uploads instanceof S3TemporaryFileStorage && activities instanceof PrismaContentStorage))
    throw new Error('the files are not in the S3 storage');
  // WHY: the client and the buckets are private to the storage classes, which share the client.
  return { s3: uploads['s3'], uploads: uploads['bucket'], activities: activities['files']['bucket'] };
}

/**
 * The key of an activity's file, as the storage names it.
 * @param contentId - The activity.
 * @param name - The file's name inside the activity.
 * @returns The key.
 */
export const activityFileKey = (contentId: string, name: string): string => `content/${contentId}/${name}`;

/**
 * The key of an upload that is not saved yet, as the storage names it.
 * @param ownerId - The account that uploaded it.
 * @param name - The upload's name.
 * @returns The key.
 */
export const uploadKey = (ownerId: string, name: string): string => `tmp/${ownerId}/${name}`;

/**
 * Stores a file of an activity, or replaces the bytes of one, with one request.
 * @param stores - The editor whose storage it is, and the database.
 * @param stores.editor - The editor.
 * @param stores.db - The database.
 * @param contentId - The activity.
 * @param name - The file's name inside the activity.
 * @param bytes - The bytes.
 */
export async function putActivityFile(
  { editor, db }: { readonly editor: H5PEditor; readonly db: Database },
  contentId: string,
  name: string,
  bytes: Buffer,
): Promise<void> {
  const { s3, activities: Bucket } = storageOf(editor);
  const s3Key = activityFileKey(contentId, name);
  await s3.send(new PutObjectCommand({ Bucket, Key: s3Key, Body: bytes }));
  const row = { s3Key, size: bytes.length, sha256: sha256Of(bytes) };
  await db.h5PContentFile.upsert({
    where: { contentId_filename: { contentId, filename: name } },
    update: row,
    create: { contentId, filename: name, ...row },
  });
}

/**
 * Stores an upload that is not saved yet, with one request.
 * @param editor - The editor whose storage it is.
 * @param ownerId - The account that uploaded it.
 * @param name - The upload's name.
 * @param bytes - The bytes.
 */
export async function putUpload(
  editor: H5PEditor,
  ownerId: string,
  name: string,
  bytes: Buffer,
): Promise<void> {
  const { s3, uploads: Bucket } = storageOf(editor);
  const Metadata = { owner: ownerId, expiresat: new Date(Date.now() + 3_600_000).toISOString() };
  await s3.send(new PutObjectCommand({ Bucket, Key: uploadKey(ownerId, name), Body: bytes, Metadata }));
}

/**
 * Reads everything the storage holds of an activity, also what the database does not know.
 * @param editor - The editor whose storage it is.
 * @param contentId - The activity.
 * @returns The whole and the unfinished objects.
 */
export async function storedObjectsOf(editor: H5PEditor, contentId: string): Promise<StoredObjects> {
  const { s3, activities: Bucket } = storageOf(editor);
  const Prefix = activityFileKey(contentId, '');
  const listed = await s3.send(new ListObjectsV2Command({ Bucket, Prefix }));
  const begun = await s3.send(new ListMultipartUploadsCommand({ Bucket }));
  const whole = [];
  for (const { Key: key = '', Size: size = 0 } of listed.Contents ?? []) {
    const hash = createHash('sha256');
    for (let from = 0; from < size; from += MIB) {
      const Range = `bytes=${from}-${Math.min(from + MIB, size) - 1}`;
      const { Body } = await s3.send(new GetObjectCommand({ Bucket, Key: key, Range }));
      hash.update((await Body?.transformToByteArray()) ?? new Uint8Array());
    }
    whole.push({ key, size, sha256: hash.digest('hex') });
  }
  const keys = (begun.Uploads ?? []).map(({ Key = '' }) => Key);
  return { whole, unfinished: keys.filter((key) => key.startsWith(Prefix)) };
}
