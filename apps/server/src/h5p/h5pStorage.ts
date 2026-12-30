/**
 * h5pStorage — assembles the production storage adapters the H5P editor and player need (H5P-004 table).
 *
 * Why: one place shows which interface is backed by which store, so evaluators can compare it with the
 *      spec table, and the editor factory (./H5pEditorFactory.ts) receives everything ready-made.
 * Spec: H5P-004, H5P-005, NFR-006
 * Invariants:
 *   - Content: PostgreSQL + S3 · Libraries: shared folder + cache (D-026) · Temporary files: S3 ·
 *     Key-value: Redis · Locks: Redis, the service's own class (D-222) · Learner state: PostgreSQL, keyed by the
 *     pseudonym (H5P-005, D-028).
 *   - Upload limits come from the H5P config (SEC-005), so storage and engine agree.
 *   - A library folder that holds no `library.json` gives one warning that names it, until it is whole again (D-238).
 *   - A stored file that was replaced or removed while it was read gives one info line (D-228): it is ordinary use, and
 *     on a file address nothing else tells why the answer was cut.
 *     PRIVACY: the line names the storage, never the file or the activity (DATA-009).
 * Collaborators: ./storage/*, ../infra/prismaClient.ts, ../infra/redisClient.ts, ../infra/s3Client.ts.
 * Tests: apps/server/test/h5p/sharedState.int.test.ts,
 *   apps/server/test/h5p/PrismaContentUserDataStorage.int.test.ts,
 *   apps/server/test/h5p/storage/leaseLockWait.int.test.ts, apps/server/test/http/storedFileChanged.int.test.ts
 */
import type { S3Client } from '@aws-sdk/client-s3';
import type {
  IContentStorage,
  IContentUserDataStorage,
  IKeyValueStorage,
  ILibraryStorage,
  ILockProvider,
  ITemporaryFileStorage,
} from '@lumieducation/h5p-server';
import type { Logger } from 'pino';
import type { Env } from '../config/env.js';
import type { Database } from '../infra/prismaClient.js';
import type { Redis } from '../infra/redisClient.js';
import { MAX_FILE_SIZE } from './H5pConfigFactory.js';
import { createLibraryStorage } from './storage/libraryStorageFactory.js';
import { newActivityRemoval } from './storage/newActivityRemoval.js';
import { PrismaContentStorage } from './storage/PrismaContentStorage.js';
import { PrismaContentUserDataStorage } from './storage/PrismaContentUserDataStorage.js';
import { removedFileDeletion, type DeleteRemovedFiles } from './storage/removedFileDeletion.js';
import { RedisKeyValueStorage } from './storage/RedisKeyValueStorage.js';
import { RedisLeaseLock } from './storage/RedisLeaseLock.js';
import { S3ContentFileStore } from './storage/S3ContentFileStore.js';
import { S3TemporaryFileStorage } from './storage/S3TemporaryFileStorage.js';

/** Every storage adapter of the H5P engine. */
export interface H5pStorage {
  keyValueStorage: IKeyValueStorage;
  libraryStorage: ILibraryStorage;
  contentStorage: IContentStorage;
  temporaryStorage: ITemporaryFileStorage;
  lockProvider: ILockProvider;
  /** Learner resume state; Lumi must be given the state view of the actor (D-036). */
  contentUserDataStorage: IContentUserDataStorage;
  /**
   * Removes an activity whose first save failed (./storage/newActivityRemoval.ts); left out by the file storages of the
   * tests, whose own delete the editor then uses.
   */
  removeNewActivity?: (contentId: string) => Promise<void>;
  /** Deletes removed files of an activity (./storage/removedFileDeletion.ts); none in the tests' file storages. */
  deleteRemovedFiles?: DeleteRemovedFiles;
}

/** The server's own adapters, with what the clean-up job of removed files needs (./jobs/RemovedFileCleanupJob.ts). */
export type ServerH5pStorage = H5pStorage & { deleteRemovedFiles: DeleteRemovedFiles };

/** Clients and settings the adapters are built from. */
export interface H5pStorageDeps {
  env: Pick<Env, 'S3_CONTENT_BUCKET' | 'S3_TEMPORARY_BUCKET'>;
  db: Database;
  redis: Redis;
  s3: S3Client;
  /** Absolute library folder (resolved H5P_LIBRARY_DIR). */
  libraryDir: string;
  /**
   * Where the library-install lock reports a lock it lost or could not give back, the file storages a file that
   * changed while it was read, and the library storage a folder it leaves out; none in tests of other adapters.
   */
  logger?: Pick<Logger, 'info' | 'warn' | 'error'>;
}

/**
 * Builds the storage adapters.
 * @param deps - Connected clients, bucket names and the library folder.
 * @returns The adapters, ready to pass to H5PEditor / H5PPlayer.
 */
export function createH5pStorage(deps: H5pStorageDeps): ServerH5pStorage {
  const { s3, env, logger } = deps;
  const tellFileChanged = (storage: 'content' | 'temporary') => (): void =>
    logger?.info({ storage }, 'a stored file changed while it was read');
  const contentFiles = new S3ContentFileStore(
    s3,
    env.S3_CONTENT_BUCKET,
    MAX_FILE_SIZE,
    tellFileChanged('content'),
  );
  const contentStorage = new PrismaContentStorage(deps.db, contentFiles);
  return {
    keyValueStorage: new RedisKeyValueStorage(deps.redis),
    libraryStorage: createLibraryStorage(deps.libraryDir, (folder) =>
      logger?.warn({ folder }, 'a library folder without library.json is left out'),
    ),
    contentStorage,
    removeNewActivity: newActivityRemoval(contentStorage, deps.db),
    deleteRemovedFiles: removedFileDeletion(deps.db, contentFiles),
    temporaryStorage: new S3TemporaryFileStorage(
      s3,
      env.S3_TEMPORARY_BUCKET,
      MAX_FILE_SIZE,
      undefined,
      tellFileChanged('temporary'),
    ),
    lockProvider: new RedisLeaseLock(deps.redis, logger),
    contentUserDataStorage: new PrismaContentUserDataStorage(deps.db),
  };
}
