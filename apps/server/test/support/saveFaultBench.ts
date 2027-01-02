/**
 * saveFaultBench — the save routes as the server runs them, with uploads to save, faults to meet and a view of
 * everything a save can change.
 *
 * Why: a save that fails must change nothing, so its tests compare the whole of an activity before and after: the
 *      row, the files' rows, the objects in the storage, the learners' progress, and the author's uploads.
 * Spec: H5P-004, H5P-006, NFR-006
 * Invariants:
 *   - The routes, the save gate, the write lock in Redis, the editor and the storages are the server's own;
 *     ./httpTestbed.ts replaces only the authentication, and the published gate finds nothing to refuse.
 *   - The request log runs in front, so the error lines carry the ID of their request.
 *   - The stored objects are read from the bucket itself, so one that no row names is seen too.
 * Collaborators: ./httpTestbed.ts, ./storageFaults.ts, ./largeStoredFiles.ts, ./requestLogLines.ts,
 *   ./capturedLogger.ts, ../../src/content/contentRouteGuards.ts.
 * Tests: used by apps/server/test/http/saveStorageFaults*.int.test.ts, apps/server/test/http/saveLastWrite.int.test.ts,
 *   apps/server/test/http/saveWhileLearnersAnswer.int.test.ts, apps/server/test/http/pasteInSameActivity.int.test.ts,
 *   apps/server/test/http/uploadSharedByActivities.int.test.ts, apps/server/test/http/removedFile*.int.test.ts,
 *   apps/server/test/http/saveWaitsForDatabase.int.test.ts, apps/server/test/http/saveLostAnswer.int.test.ts,
 *   apps/server/test/content/saveLeaseWhileCopying.int.test.ts, apps/server/test/h5p/pasteOfPaste.int.test.ts and
 *   apps/server/test/h5p/storage/newActivityRemoval.int.test.ts
 */
import { randomBytes, randomUUID } from 'node:crypto';
import express, { type Express } from 'express';
import { contentRouteGuards } from '../../src/content/contentRouteGuards.js';
import { RedisContentWriteLock, type ContentWriteLock } from '../../src/content/ContentWriteLock.js';
import { requestLog } from '../../src/http/requestLog.js';
import { connectRedis, type Redis } from '../../src/infra/redisClient.js';
import { capturedLogger } from './capturedLogger.js';
import { openHttpTestbed, type HttpTestbed, type TestActor } from './httpTestbed.js';
import { newLearner } from './learnerStateFixtures.js';
import { putUpload, storedObjectsOf } from './largeStoredFiles.js';
import { requestAs } from './requestAs.js';
import { errorLinesOf, type LogLine } from './requestLogLines.js';
import { serviceEnv } from './services.js';
import { storageFaults, type StorageFaults } from './storageFaults.js';

const LIBRARY = 'H5P.MultiChoice 1.16';

/** What a save was answered, and what it wrote into the log. */
export interface SaveAnswer {
  readonly status: number;
  readonly code: string | undefined;
  readonly contentId: string | undefined;
  /** The error lines of the request, parsed. */
  readonly errors: LogLine[];
}

/** The routes and their helpers. */
export interface SaveFaultBench {
  readonly tb: HttpTestbed;
  readonly redis: Redis;
  readonly owner: TestActor;
  /** The app the saves go to. */
  readonly app: Express;
  readonly faults: StorageFaults;
  /** Uploads small files as the owner, as the editor does before a save; returns their names, each new. */
  upload(count: number): Promise<string[]>;
  /** The parameters that show an uploaded picture and, with a second name, an uploaded attachment. */
  paramsWith(names: readonly string[], question?: string): object;
  /** Saves a new activity (no `id`) or an existing one, as the owner unless `as` names another person. */
  save(params: object, id?: string, extra?: object, as?: TestActor): Promise<SaveAnswer>;
  /** Saves an activity that shows a picture of its own and has another person's progress. */
  activityWithPicture(): Promise<string>;
  /** Everything a save can change of an activity. */
  everythingOf(id: string): Promise<Record<string, unknown>>;
  /** The same without the files a save removed, which wait for their deletion. */
  liveOf(id: string): Promise<Record<string, unknown>>;
  /** The IDs of the owner's activities. */
  ownIds(): Promise<string[]>;
  /** Which of the uploads are still there. */
  uploadsLeft(names: readonly string[]): Promise<string[]>;
  close(): Promise<void>;
}

/**
 * Starts the routes.
 * @param lockWith - Changes the write lock the save gate uses; the real one by default.
 * @returns The bench; call `close` in `afterAll`, and `faults.heal` after each test.
 */
export async function openSaveFaultBench(
  lockWith: (lock: ContentWriteLock) => ContentWriteLock = (lock) => lock,
): Promise<SaveFaultBench> {
  const tb = await openHttpTestbed();
  const { editor } = tb.runtime;
  const redis = await connectRedis(serviceEnv().REDIS_URL);
  const owner = await tb.actor('author');
  const { logger, lines } = capturedLogger();
  const writeLock = lockWith(new RedisContentWriteLock(redis));
  const guards = contentRouteGuards(
    { db: tb.db, validator: () => [], clock: () => new Date(), writeLock },
    editor,
  );
  const app: Express = express().use(requestLog(logger), tb.appWith({ logger, ...guards }));

  const upload: SaveFaultBench['upload'] = async (count) => {
    const names = Array.from({ length: count }, () => `images/Kari-${randomUUID()}.png`);
    for (const name of names) await putUpload(editor, owner.actor.accountId, name, randomBytes(2000));
    return names;
  };
  const paramsWith: SaveFaultBench['paramsWith'] = ([picture, attachment], question = 'Kva?') => ({
    question,
    answers: ['Ja'],
    ...(picture ? { media: { path: `${picture}#tmp`, mime: 'image/png', width: 1, height: 1 } } : {}),
    ...(attachment ? { attachment: { path: `${attachment}#tmp`, mime: 'image/png' } } : {}),
  });
  const save: SaveFaultBench['save'] = async (params, id, extra = {}, as = owner) => {
    const requestId = randomUUID();
    const path = id === undefined ? '/h5p/content' : `/h5p/content/${id}`;
    const res = await requestAs(app, as, id === undefined ? 'post' : 'put', path)
      .set('X-Request-Id', requestId)
      .send({ library: LIBRARY, params: { params, metadata: { title: 'Q', license: 'U' } }, ...extra });
    const { contentId, errorCode } = res.body as { contentId?: string; errorCode?: string };
    return { status: res.status, contentId, code: errorCode, errors: errorLinesOf(lines, requestId) };
  };
  const everythingOf: SaveFaultBench['everythingOf'] = async (id) => ({
    activity: await tb.db.h5PContent.findUnique({ where: { id } }),
    files: await tb.db.h5PContentFile.findMany({ where: { contentId: id }, orderBy: { filename: 'asc' } }),
    progress: await tb.db.h5PUserData.findMany({ where: { contentId: id } }),
    objects: await storedObjectsOf(editor, id),
  });
  return {
    tb,
    redis,
    owner,
    app,
    faults: storageFaults(editor),
    upload,
    paramsWith,
    save,
    activityWithPicture: async () => {
      const { contentId } = await save(paramsWith(await upload(1)));
      if (!contentId) throw new Error('the activity was not saved');
      const progress = { dataType: 'state', contextId: 'course-1', data: '{"answers":[0]}' };
      await tb.db.h5PUserData.create({ data: { contentId, learnerKey: newLearner(), ...progress } });
      return contentId;
    },
    everythingOf,
    liveOf: async (id) => {
      const all = await everythingOf(id);
      const { whole, unfinished } = all.objects as Awaited<ReturnType<typeof storedObjectsOf>>;
      const files = all.files as { s3Key: string; removedAt: Date | null }[];
      const removed = new Set(files.filter(({ removedAt }) => removedAt).map(({ s3Key }) => s3Key));
      return {
        ...all,
        files: files.filter(({ removedAt }) => !removedAt),
        objects: { whole: whole.filter(({ key }) => !removed.has(key)), unfinished },
      };
    },
    ownIds: async () =>
      (await tb.db.h5PContent.findMany({ where: { ownerUserId: owner.actor.accountId } })).map(
        ({ id }) => id,
      ),
    uploadsLeft: async (names) => {
      const user = { id: owner.actor.accountId, name: '', email: '', type: 'local' };
      const found = await Promise.all(names.map((name) => editor.temporaryStorage.fileExists(name, user)));
      return names.filter((_name, at) => found[at]);
    },
    close: async () => {
      await redis.quit();
      await tb.close();
    },
  };
}
