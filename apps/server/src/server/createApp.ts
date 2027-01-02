/**
 * createApp — builds the Express app: health check, portal session, LTI, Feide login, the `/api` routes (me, content,
 * publishing, sharing, the studio, docs), the H5P routes and the fallback pages, in the order the security rules need.
 *
 * Why: spec 02 joins two entry points (Canvas via LTI, the portal via Feide) into one principal; the mount order
 *      decides which checks a request meets. The app is built from connected clients so tests and `main.ts` run the
 *      same code. The studio's services are built in ./studioServices.ts.
 * Spec: AUTH-001, AUTH-003, LTI-001, LTI-003, H5P-007, PROD-006, PROD-003, DOC-012, NFR-002, PED-001, LTI-011,
 *   LTI-012, LTI-008, LTI-013, INS-007, NFR-006, SEC-004, PROD-015
 * Invariants:
 *   - Order: trust proxy → request log → base headers → `/healthz` → page assets → the Hjelp marker and the chrome
 *     redirect (with the web app) → portal session → LTI (ltijs first) → Feide routes → start page (only without the
 *     web app) → `/api` → `/h5p` → the web app (GET and HEAD, when loaded) → HTML 404 → the last error handler,
 *     which ends every fault itself (../http/lastResortError.ts, D-133). With the web app, launches land on
 *     `/app/play` and H5P pages opened on their own go to their chrome page (D-067).
 *   - Right after the base headers, the files host (`FILES_BASE_URL`) gets its own router and nothing else (SEC-004).
 *   - `/api` and `/h5p` authenticate with `requestPrincipal` (ltik as Bearer or an allowed query, else the portal
 *     session with CSRF); file grants are checked on the files host alone, never inside the H5P router (D-153).
 *   - `X-Powered-By` is off; every response gets `X-Request-Id`, `nosniff`, `no-referrer`, the default policy
 *     that pages replace (../http/securityHeaders.ts, D-133), and HSTS over https.
 *   - The findings API, the publish API and the save gate of `/h5p` share one validator and one Redis write lock
 *     (D-074), and the delete of `/h5p` holds that lock too (D-117); the gate reads what the editor will store;
 *     `/api/docs` is mounted only when NODE_ENV is not production (D-077).
 *   - The studio's services are built once, from the same activity facts, identity hasher and publish flow as the
 *     publishing and findings routes, and are returned so main.ts can close them at shutdown.
 *   - The xAPI ingestion (`POST /api/h5p/xapi`) shares the activity facts; its listener of stored rows is the input
 *     `onXapiStored`, where the grade enqueuer is wired (LTI-012). The input `nrps` counts a course's learners after
 *     each launch (LTI-008), and Deep Linking labels line items as `AGS_LABEL_MODE` says (LTI-013, D-105).
 *   - SECURITY: a launch's line item URL is stored only on https in production and on an origin of `CANVAS_ORIGINS`
 *     or the platform's own (D-104), because the grade worker sends tokens there.
 *   - Insight reads the H5P content store, the NRPS learner counts and *k* (`MIN_GROUP_SIZE`, INS-006).
 * Collaborators: ../lti/ltiRoutes.ts, ./feideLoginWiring.ts, ../auth/requestPrincipal.ts,
 *   ../http/createH5pRouter.ts, ../http/h5pAuthenticate.ts, ../http/api/apiRouter.ts,
 *   ../content/contentRouteGuards.ts, ../content/ContentWriteLock.ts, ../web/webRoutes.ts,
 *   ../web/chromeRedirect.ts, ../http/pages/helpLink.ts, ./healthRoutes.ts, ./studioServices.ts, ./main.ts,
 *   ./gradeBridgeApi.ts, ../insight/http/insightApi.ts, ../http/requestLog.ts (NFR-006), ../http/filesOriginRouter.ts,
 *   ../http/lastResortError.ts.
 * Tests: apps/server/test/server/createApp.int.test.ts, apps/server/test/http/api/apiDocs.int.test.ts
 */
import express, { type Express } from 'express';
import type { Logger } from 'pino';
import { AuthAuditRecorder } from '../auth/audit/AuthAuditRecorder.js';
import { failureAuditBudget } from '../auth/audit/failureAuditBudget.js';
import { requestPrincipal } from '../auth/requestPrincipal.js';
import { portalSessionMiddleware } from '../auth/session/portalSessionMiddleware.js';
import { SessionStore } from '../auth/session/SessionStore.js';
import type { Env } from '../config/env.js';
import { contentRouteGuards } from '../content/contentRouteGuards.js';
import { RedisContentWriteLock } from '../content/ContentWriteLock.js';
import { serverPublishingDeps } from '../content/publishingDeps.js';
import type { H5pRouteDeps } from '../http/h5pRouteDeps.js';
import { PrismaContentAccessRepository } from '../h5p/permissions/ContentAccessRepository.js';
import { apiRouter } from '../http/api/apiRouter.js';
import { createFilesHostRouter, createH5pRouter } from '../http/createH5pRouter.js';
import { h5pAuthenticate } from '../http/h5pAuthenticate.js';
import { h5pErrorHandler } from '../http/h5pErrorHandler.js';
import { HttpError } from '../http/HttpError.js';
import { insightApi } from '../insight/http/insightApi.js';
import { lastResortErrorHandler } from '../http/lastResortError.js';
import { pageAssetRoutes } from '../http/pages/pageAssetRoutes.js';
import { portalHomeRoutes, portalNotFound } from '../http/pages/portalHomeRoutes.js';
import type { ContentRouteDeps } from '../http/routes/contentRoutes.js';
import { requestLog } from '../http/requestLog.js';
import { baseSecurityHeaders } from '../http/securityHeaders.js';
import type { Database } from '../infra/prismaClient.js';
import type { StudioContent } from '../learningDesign/content/loadStudioContent.js';
import type { Redis } from '../infra/redisClient.js';
import { createLtiRoutes, type LtiRouteDeps, type LtiRoutes } from '../lti/ltiRoutes.js';
import { DataEncryption } from '../security/keys/DataEncryption.js';
import { IdentityHasher } from '../security/keys/IdentityHasher.js';
import type { ContentValidator } from '../validation/types.js';
import type { WebApp } from '../web/nextWebApp.js';
import { chromeRedirect } from '../web/chromeRedirect.js';
import { offerHelpLink } from '../http/pages/helpLink.js';
import { webRoutes } from '../web/webRoutes.js';
import type { XapiStoredListener } from '../xapi/XapiIngest.js';
import { portalFeideLoginRoutes } from './feideLoginWiring.js';
import { gradeBridgeApi } from './gradeBridgeApi.js';
import { healthRoutes } from './healthRoutes.js';
import { createStudioServices, type StudioServices } from './studioServices.js';

/** What the app is built from. */
export interface AppInputs {
  readonly env: Env;
  readonly logger: Logger;
  readonly db: Database;
  readonly redis: Redis;
  /** The H5P engine (../h5p/createH5pRuntime.ts). */
  readonly h5p: H5pRouteDeps;
  /** The web app, unless `WEB_APP` is `off` (../web/nextWebApp.ts). */
  readonly web?: Pick<WebApp, 'dev' | 'handle'>;
  /** The pre-publish validator (UD-020) with its configuration bound; see `createApp` for the default. */
  readonly validator?: ContentValidator;
  /** The studio content, loaded and checked once at start-up (D-082, ../learningDesign/content/). */
  readonly studioContent: StudioContent;
  /** Called with a learner's new xAPI rows after they are stored; the grade enqueuer (LTI-012, D-104). */
  readonly onXapiStored?: XapiStoredListener;
  /** Counts a launched course's learners after the redirect (LTI-008, ../lti/nrps/nrpsServices.ts); else none. */
  readonly nrps?: LtiRouteDeps['nrps'];
}

/** The app and the parts `main.ts` needs at start-up. */
export interface App {
  readonly app: Express;
  readonly lti: LtiRoutes;
  /** The studio's services: main.ts closes them at shutdown, and tests reach them here. */
  readonly studio: StudioServices;
}

/**
 * Builds the app.
 * @param inputs - Configuration, logger, connected clients, the H5P engine and the studio content.
 * @returns The Express app, the LTI parts and the studio's services.
 */
export function createApp(inputs: AppInputs): App {
  const { env, logger, db, redis } = inputs;
  const hasher = new IdentityHasher(env.IDENTITY_HASH_KEYS);
  const encryption = new DataEncryption(env.DATA_ENCRYPTION_KEYS);
  // WHY: failed logins and launches can be caused by anyone; their audit rows have a bound (D-141).
  const audit = new AuthAuditRecorder({ db, hasher, logger, failures: failureAuditBudget(redis) });
  const sessions = new SessionStore({ redis, encryption });
  const access = new PrismaContentAccessRepository(db);
  const base = env.PUBLIC_BASE_URL;
  const lti = createLtiRoutes({
    db,
    redis,
    logger,
    hasher,
    encryption,
    secrets: env.PSEUDONYM_SECRETS,
    audit,
    access,
    player: inputs.h5p.player,
    pageCsp: inputs.h5p.pageCsp,
    editorView: inputs.h5p,
    chromePages: Boolean(inputs.web),
    canvasOrigins: env.CANVAS_ORIGINS,
    requireHttps: env.NODE_ENV === 'production',
    tokenMaxAgeSeconds: env.LTI_TOKEN_MAX_AGE_SECONDS,
    publicBaseUrl: base,
    platforms: env.LTI_PLATFORMS,
    allowedFeideOrgs: env.ALLOWED_FEIDE_ORGS,
    labelMode: env.AGS_LABEL_MODE,
    nrps: inputs.nrps,
  });
  const authenticate = requestPrincipal(lti.resolveLtik);
  // WHY: the validator is built from configuration loaded at start-up (D-073) and passed in by main.ts; it is
  // given only content within the limits for one activity to read (../content/publishingDeps.ts, D-127).
  const publishing = serverPublishingDeps(db, inputs.validator, new RedisContentWriteLock(redis));
  const studio = createStudioServices({ ...inputs, access, hasher, publishing });
  // WHY: the content routes inside the H5P router run the same publish gate and hold the same lock (D-074, D-117).
  const guards = contentRouteGuards(publishing, inputs.h5p.editor);
  const h5pRoutes: ContentRouteDeps = { ...inputs.h5p, ...guards, duplicator: studio.duplicator, hasher };
  const gradeBridge = gradeBridgeApi({ access, db, redis, logger, onXapiStored: inputs.onXapiStored });
  const content = inputs.h5p.editor.contentStorage;
  const insight = insightApi({ db, redis, content, minGroupSize: env.MIN_GROUP_SIZE });

  const app = express();
  app.disable('x-powered-by');
  // SECURITY: `req.ip` (audit hash, rate limits) trusts only as many proxies as are really in front (TRUST_PROXY).
  app.set('trust proxy', env.TRUST_PROXY);
  const hsts = { https: base.startsWith('https:'), includeSubDomains: env.HSTS_INCLUDE_SUBDOMAINS };
  app.use(requestLog(logger), baseSecurityHeaders(hsts));
  app.use(createFilesHostRouter(inputs.h5p, env));
  app.use(healthRoutes({ database: () => db.$queryRaw`SELECT 1`, redis: () => redis.ping() }));
  app.use(pageAssetRoutes());
  // WHY: with the web app, an H5P page opened on its own goes to the chrome page that frames it (D-067), and /hjelp
  // exists, so the server's own pages show the Hjelp header unless our chrome frames them (UD-013, D-067).
  if (inputs.web) app.use(offerHelpLink(), chromeRedirect());
  app.use(portalSessionMiddleware(sessions));
  app.use(lti.router);
  app.use(portalFeideLoginRoutes({ ...inputs, sessions, audit, hasher }));
  // WHY: the logout form's redirect goes on to Feide, and browsers apply `form-action` to it (D-070, D-133).
  const formActionOrigins = [new URL(env.FEIDE_ISSUER).origin];
  // WHY: with the web app, `/` is its start page (D-067); the server-rendered one serves WEB_APP=off.
  if (!inputs.web) app.use(portalHomeRoutes({ formActionOrigins }));
  app.use(
    '/api',
    authenticate,
    apiRouter({
      publishing,
      access,
      studio,
      ...gradeBridge,
      insight,
      serveDocs: env.NODE_ENV !== 'production',
    }),
    (_req, _res, next) => next(new HttpError(404, 'error.notFound')),
  );
  // WHY: a studio copy saves through the editor too, so its refusal names a piece as the H5P routes do (D-204).
  app.use('/api', h5pErrorHandler(logger, h5pRoutes.pieceTitle));
  app.use('/h5p', authenticate, createH5pRouter(h5pRoutes, h5pAuthenticate()));
  app.use('/h5p', h5pErrorHandler(logger, h5pRoutes.pieceTitle));
  const webOptions = { canvasOrigins: env.CANVAS_ORIGINS, supportAddress: env.SUPPORT_EMAIL };
  if (inputs.web) app.use(webRoutes(inputs.web, { ...webOptions, formActionOrigins }));
  app.use(portalNotFound());
  app.use(lastResortErrorHandler(logger));
  return { app, lti, studio };
}
