/**
 * main — starts the server: reads the configuration and the studio content, connects PostgreSQL, Redis and S3, builds
 * the H5P engine and the app, registers the configured LTI platforms, starts the cleanup jobs and the grade worker,
 * and listens on `PORT`.
 *
 * Why: one entry point for `npm start`, the e2e tests and production. ltijs never listens itself (D-050), and the
 *      platforms in `LTI_PLATFORMS` are synchronised before the first launch can arrive (D-051). Run as a program,
 *      this file hands `startServer` to ./serverProcess.ts, which owns the exit codes, the signals and the faults.
 * Spec: NFR-002, LTI-001, LTI-002, H5P-001, PED-001, LTI-012, LTI-008, DATA-003, DATA-004, DATA-007, MAPPE-004
 * Invariants:
 *   - The validator's hint thresholds (content/laeringsdesign/hint-thresholds.yaml) are read before any connection
 *     is made (D-073), and the studio content in `content/` (D-082) next: a bad file stops the start with every
 *     problem named, by file, line and key (./serverProcess.ts). The H5P engine gets that content's H5P texts (D-111).
 *   - The server listens only after the platform sync and the platform-key re-encryption (D-056) have finished; then
 *     it logs whether the PDF export works with its sandbox, and `stop` waits for that probe (D-110 amendments).
 *   - The xAPI ingestion hands a learner's stored rows to the grade enqueuer (LTI-012), and each resource-link launch
 *     refreshes its course's NRPS learner count (LTI-008). The grade worker (D-104) and the cleanup of its jobs' LTI
 *     subjects (DATA-002), the yearly purge (D-107) and the hourly deletion of audit rows past 2 years (D-157) start
 *     with the cleanup jobs and stop with them; each runs on
 *     one node per interval. The worker sends only to line item URLs, and the NRPS count reads only roster URLs, on
 *     `CANVAS_ORIGINS` or the platform's own origins, https in production (D-104, D-106 amendments).
 *   - The first log line names the mode (`NODE_ENV`) and where the data lives (database and Redis hosts, the S3
 *     region and endpoint host), for the deployment checklist; never a user, password, path or query (DATA-004,
 *     D-109 amendment). A warning follows when the mode is not `production` (D-133). The next line gives the
 *     memory limits, with a warning when they do not fit (./memoryBudget.ts, D-134), and the next how many reverse
 *     proxies are trusted, with a warning when production trusts none (./proxyTrustWarning.ts, D-153). A standstill
 *     of a second or more is written as a warning (./eventLoopWatch.ts, D-144), from the jobs' start to their stop.
 *   - A port that cannot be opened fails the start instead of leaving a process that serves nothing.
 *   - Upload folders an earlier run left in the temporary area are removed at start (../http/staleUploadFolders.ts).
 *   - `stop` stops the jobs, stops accepting connections, closes the studio's services (the PDF export's browser,
 *     D-096), then the clients, even when a service fails to close.
 *   - The web app is loaded only when `WEB_APP` is not `off`; only its development server takes WebSocket upgrades,
 *     only under `/_next/`, and without cookies, tokens or the ltik, like every request it gets (D-068).
 * Collaborators: ./createApp.ts, ./studioServices.ts, ../h5p/createH5pRuntime.ts, ../lti/platforms/syncLtiPlatforms.ts,
 *   ../lti/platforms/reencryptPlatformKeys.ts, ../lti/storage/LtiRecordCleanupJob.ts, ../grades/GradeJobEnqueuer.ts,
 *   ../grades/GradeSyncWorker.ts, ../grades/GradeSubjectCleanupJob.ts, ../privacy/purge/RetentionPurgeJob.ts,
 *   ../privacy/auditRetention/AuditRetentionJob.ts, ../content/ArchivedContentRemovalJob.ts,
 *   ../lti/nrps/nrpsServices.ts, ../config/env.ts, ../config/storageResidency.ts, ../config/validationContext.ts,
 *   ../validation/validateContent.ts, ../learningDesign/content/loadStudioContent.ts, ../web/nextWebApp.ts,
 *   ../web/webRoutes.ts (`webUpgrades`), ../learningDesign/mappe/pdf/pdfAvailability.ts, ./serverProcess.ts,
 *   ./memoryBudget.ts, ./proxyTrustWarning.ts, ./eventLoopWatch.ts.
 * Tests: apps/server/test/server/main.smoke.test.ts, apps/server/test/server/startupContent.test.ts,
 *   apps/server/test/server/startupLanguageOverlay.test.ts
 */
import type { Server } from 'node:http';
import { pathToFileURL } from 'node:url';
import type { Env } from '../config/env.js';
import { deploymentLocations } from '../config/storageResidency.js';
import { serverArchiveRemovalJob } from '../content/ArchivedContentRemovalJob.js';
import { loadValidationContext } from '../config/validationContext.js';
import { GradeJobEnqueuer } from '../grades/GradeJobEnqueuer.js';
import { GradeSubjectCleanupJob } from '../grades/GradeSubjectCleanupJob.js';
import { GradeSyncWorker } from '../grades/GradeSyncWorker.js';
import { createH5pRuntime } from '../h5p/createH5pRuntime.js';
import { removeStaleUploadFolders } from '../http/staleUploadFolders.js';
import { createPrismaClient } from '../infra/prismaClient.js';
import { connectRedis } from '../infra/redisClient.js';
import { createS3Client } from '../infra/s3Client.js';
import { loadStudioContent } from '../learningDesign/content/loadStudioContent.js';
import { logPdfAvailability } from '../learningDesign/mappe/pdf/pdfAvailability.js';
import { reencryptPlatformKeys } from '../lti/platforms/reencryptPlatformKeys.js';
import { syncLtiPlatforms } from '../lti/platforms/syncLtiPlatforms.js';
import { createNrpsServices } from '../lti/nrps/nrpsServices.js';
import { LtiRecordCleanupJob } from '../lti/storage/LtiRecordCleanupJob.js';
import { createLogger } from '../logging/logger.js';
import { AuditRetentionJob } from '../privacy/auditRetention/AuditRetentionJob.js';
import { RetentionPurgeJob } from '../privacy/purge/RetentionPurgeJob.js';
import { DataEncryption } from '../security/keys/DataEncryption.js';
import { createContentValidator } from '../validation/validateContent.js';
import { loadWebApp } from '../web/nextWebApp.js';
import { webUpgrades } from '../web/webRoutes.js';
import { createApp } from './createApp.js';
import { EventLoopWatch } from './eventLoopWatch.js';
import { logMemoryBudget, memoryBudgetOf, readMemoryFacts } from './memoryBudget.js';
import { logProxyTrust } from './proxyTrustWarning.js';
import { runServerProcess } from './serverProcess.js';
import { closeStudioServices } from './studioServices.js';

/** A started server and how to stop it. */
export interface RunningServer {
  readonly server: Server;
  /** Stops jobs, connections and clients. */
  stop(): Promise<void>;
}

/** How `startServer` reads its files; every field has the production default. */
export interface StartOptions {
  /** The studio content folder; defaults to the repository's `content/`. Tests pass a fixture folder. */
  readonly studioContentRoot?: string;
}

/**
 * Starts the server.
 * @param env - The parsed configuration.
 * @param options - Where the studio content is read from.
 * @returns The listening server and its stop function.
 * @throws InvalidValidationContextError or StudioContentError, before any connection is made, for a bad content file.
 */
export async function startServer(env: Env, options: StartOptions = {}): Promise<RunningServer> {
  const validator = createContentValidator(loadValidationContext(env));
  const studioContent = loadStudioContent(options.studioContentRoot);
  const logger = createLogger({ level: env.LOG_LEVEL });
  // PRIVACY: the mode, hosts and the storage region only, for the deployment checklist (DATA-004, D-109 amendment).
  logger.info({ mode: env.NODE_ENV, ...deploymentLocations(env) }, 'deployment locations');
  // SECURITY: outside production most start-up checks are off; an operator must see that in the log (D-133).
  if (env.NODE_ENV !== 'production')
    logger.warn({ mode: env.NODE_ENV }, 'not in production mode: the production start-up checks did not run');
  // WHY: the container's limit against what the server may use; a warning follows when they do not fit (D-134).
  logMemoryBudget(logger, memoryBudgetOf(readMemoryFacts(env)));
  // SECURITY: behind a proxy, TRUST_PROXY=0 gives every visitor one address and one request ceiling; the setting
  // is said at every start, with a warning for 0 in production (D-153).
  logProxyTrust(logger, env);
  // WHY: a run that was stopped mid-upload could not remove its folders in the temporary area (SEC-005, D-118).
  logger.info({ removed: await removeStaleUploadFolders() }, 'stale upload folders removed');
  const db = createPrismaClient(env.DATABASE_URL);
  const redis = await connectRedis(env.REDIS_URL, logger);
  // WHY: the engine gets the H5P texts checked above, so `content/` is read once, also a test's folder (D-111).
  const languageOverlay = studioContent.h5pTexts.overlay;
  const editorTexts = studioContent.editorTexts.texts;
  const serverTexts = studioContent.h5pServerTexts.texts;
  const s3 = createS3Client(env);
  const h5p = await createH5pRuntime({
    env,
    logger,
    db,
    redis,
    s3,
    languageOverlay,
    editorTexts,
    programTexts: studioContent.editorTexts.programTexts ?? {},
    serverTexts,
  });
  const web = env.WEB_APP === 'off' ? undefined : await loadWebApp(env.WEB_APP);
  const encryption = new DataEncryption(env.DATA_ENCRYPTION_KEYS);
  // WHY: a learner's stored gradable results become grade jobs, which the grade worker below sends (LTI-012, D-104).
  const gradeJobs = new GradeJobEnqueuer({ db, encryption, logger });
  const onXapiStored = gradeJobs.onStored;
  // SECURITY: the grade worker re-checks each line item URL before it sends a token or a `sub` to it (D-104
  // amendment); the NRPS count checks its roster URL by the same rule (D-106 amendment).
  const lineItemRules = { origins: env.CANVAS_ORIGINS, requireHttps: env.NODE_ENV === 'production' };
  const nrps = createNrpsServices({
    db,
    redis,
    logger,
    maxPages: env.NRPS_MAX_PAGES,
    urlRules: lineItemRules,
  });
  const built = { env, logger, db, redis, h5p, validator, studioContent, onXapiStored, nrps: nrps.counter };
  const { app, lti, studio } = createApp(web ? { ...built, web } : built);
  const synced = await syncLtiPlatforms(env.LTI_PLATFORMS, { platforms: lti.provider.platformManager, db });
  logger.info(synced, 'LTI platforms synchronised');
  const rewritten = await reencryptPlatformKeys(db, encryption);
  // WHY: not `reencrypted`: keys ending in "encrypted" are redacted, which would hide the count (DATA-009).
  logger.info({ platformKeysRewritten: rewritten }, 'LTI platform keys on the current encryption key');
  const jobs = [
    h5p.cleanupJob,
    new LtiRecordCleanupJob({ db, redis, logger }),
    new GradeSyncWorker({
      db,
      redis,
      logger,
      encryption,
      platforms: lti.provider.platformManager,
      lineItemRules,
    }),
    new GradeSubjectCleanupJob({ db, redis, logger }),
    new RetentionPurgeJob({ db, redis, logger, env }),
    new AuditRetentionJob({ db, redis, logger }),
    serverArchiveRemovalJob({ db, redis, logger, storage: h5p.editor.contentStorage }),
    // WHY: a server that stood still for a second or more says so in its log (NFR-002, D-144).
    new EventLoopWatch(logger),
  ];
  for (const job of jobs) job.start();
  // WHY: Express 5 passes a listen failure (port taken, no permission) to this callback; it must fail the start.
  const server = await new Promise<Server>((resolve, reject) => {
    const listening = app.listen(env.PORT, (error?: Error) => (error ? reject(error) : resolve(listening)));
  });
  if (web?.dev) server.on('upgrade', webUpgrades(web));
  logger.info({ port: env.PORT, webApp: env.WEB_APP }, 'HVL Interaktiv server listening');
  // WHY: the operator learns at start whether the PDF export can print (D-096); it never throws (MAPPE-004).
  const pdfProbe = logPdfAvailability({ env, logger });
  return {
    server,
    stop: async () => {
      for (const job of jobs) job.stop();
      await Promise.all([pdfProbe, new Promise<void>((resolve) => server.close(() => resolve()))]);
      // WHY: a studio service may still use a client while it closes, so the clients close after it, even if it fails.
      try {
        await closeStudioServices(studio);
      } finally {
        await Promise.all([redis.quit(), db.$disconnect(), web?.close()]);
      }
      logger.info('HVL Interaktiv server stopped');
    },
  };
}

// WHY: tests import `startServer` without starting a second server.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  await runServerProcess(startServer);
