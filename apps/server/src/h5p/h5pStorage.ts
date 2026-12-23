/**
 * h5pStorage — assembles the production storage adapters the H5P editor and player need (H5P-004 table).
 *
 * Why: one place shows which interface is backed by which store, so evaluators can compare it with the
 *      spec table, and the editor factory (./H5pEditorFactory.ts) receives everything ready-made.
 * Spec: H5P-004, H5P-005
 * Invariants:
 *   - Content: PostgreSQL + S3 · Libraries: shared folder + cache (D-026) · Temporary files: S3 ·
 *     Key-value: Redis · Locks: Redis · Learner state: PostgreSQL, keyed by the pseudonym (H5P-005, D-028).
 *   - Upload limits come from the H5P config (SEC-005), so storage and engine agree.
 * Collaborators: ./storage/*, ../infra/prismaClient.ts, ../infra/redisClient.ts, ../infra/s3Client.ts.
 * Tests: apps/server/test/h5p/sharedState.int.test.ts,
 *   apps/server/test/h5p/PrismaContentUserDataStorage.int.test.ts
 */
import { createRequire } from 'node:module';
import type { S3Client } from '@aws-sdk/client-s3';
import type {
  IContentStorage,
  IContentUserDataStorage,
  IKeyValueStorage,
  ILibraryStorage,
  ILockProvider,
  ITemporaryFileStorage,
} from '@lumieducation/h5p-server';
import type { Env } from '../config/env.js';
import type { Database } from '../infra/prismaClient.js';
import type { Redis } from '../infra/redisClient.js';
import { MAX_FILE_SIZE } from './H5pConfigFactory.js';
import { createLibraryStorage } from './storage/libraryStorageFactory.js';
import { PrismaContentStorage } from './storage/PrismaContentStorage.js';
import { PrismaContentUserDataStorage } from './storage/PrismaContentUserDataStorage.js';
import { RedisKeyValueStorage } from './storage/RedisKeyValueStorage.js';
import { S3ContentFileStore } from './storage/S3ContentFileStore.js';
import { S3TemporaryFileStorage } from './storage/S3TemporaryFileStorage.js';

// WHY: h5p-redis-lock is CommonJS with `exports.default`. Node and Vitest unwrap such a default differently
// on `import`; `require` returns the same object in both.
const { default: RedisLockProvider } = createRequire(import.meta.url)(
  '@lumieducation/h5p-redis-lock',
) as typeof import('@lumieducation/h5p-redis-lock');

/** Every storage adapter of the H5P engine. */
export interface H5pStorage {
  keyValueStorage: IKeyValueStorage;
  libraryStorage: ILibraryStorage;
  contentStorage: IContentStorage;
  temporaryStorage: ITemporaryFileStorage;
  lockProvider: ILockProvider;
  /** Learner resume state; Lumi must be given the state view of the actor (D-036). */
  contentUserDataStorage: IContentUserDataStorage;
}

/** Clients and settings the adapters are built from. */
export interface H5pStorageDeps {
  env: Pick<Env, 'S3_CONTENT_BUCKET' | 'S3_TEMPORARY_BUCKET'>;
  db: Database;
  redis: Redis;
  s3: S3Client;
  /** Absolute library folder (resolved H5P_LIBRARY_DIR). */
  libraryDir: string;
}

/**
 * Builds the storage adapters.
 * @param deps - Connected clients, bucket names and the library folder.
 * @returns The adapters, ready to pass to H5PEditor / H5PPlayer.
 */
export function createH5pStorage(deps: H5pStorageDeps): H5pStorage {
  return {
    keyValueStorage: new RedisKeyValueStorage(deps.redis),
    libraryStorage: createLibraryStorage(deps.libraryDir),
    contentStorage: new PrismaContentStorage(
      deps.db,
      new S3ContentFileStore(deps.s3, deps.env.S3_CONTENT_BUCKET, MAX_FILE_SIZE),
    ),
    temporaryStorage: new S3TemporaryFileStorage(deps.s3, deps.env.S3_TEMPORARY_BUCKET, MAX_FILE_SIZE),
    // WHY: h5p-redis-lock 10.0.4 states `redis` ^4.7.0 as its peer and is handed this version 6 client; its
    // parameter is the client library's default client type, not the type for our settings, hence the cast. It
    // only calls the client it is handed and loads no `redis` of its own; the lock test in
    // sharedState.int.test.ts runs it on this client (D-221).
    lockProvider: new RedisLockProvider(
      deps.redis as unknown as ConstructorParameters<typeof RedisLockProvider>[0],
    ),
    contentUserDataStorage: new PrismaContentUserDataStorage(deps.db),
  };
}
