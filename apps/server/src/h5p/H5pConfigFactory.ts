/**
 * H5pConfigFactory — builds the H5P engine configuration: Core API 1.28, the new Hub, our size limits
 * and our file allowlist.
 *
 * Why: h5p-server loads stored settings over its defaults, and its default file lists and sizes are not the ones the
 *      service allows. Building the config here, and re-applying the enforced values after loading, means no stored
 *      or default value can bring the old Hub or looser limits back.
 * Spec: H5P-001, SEC-005, SEC-002
 * Invariants:
 *   - `coreApiVersion` is 1.28; both Hub endpoints are on hub-api.h5p.org (F1/F2 workarounds below).
 *   - `maxFileSize` 50 MB, `maxTotalSize` 200 MB, narrowed `contentWhitelist` (SEC-002 list).
 *   - An upload is kept for as long as a login lasts at most, not Lumi's two hours (D-230).
 *   - `libraryWhitelist` adds web fonts for library folders only; content files never accept fonts or scripts.
 *   - A package is refused when a library in it needs one that is neither in the package nor installed.
 *   - Usage statistics and the H5P Content Hub (sharing to h5p.com) are off: no learner or author data
 *     leaves HVL without a decision. Finished data is off and state is saved every 5 s (D-037).
 *   - A library install may hold its lock for ten minutes, not Lumi's ten seconds, and waits 20 seconds for a lock
 *     another node holds (D-222; ./storage/RedisLeaseLock.ts).
 *   - Only the settings in `STORAGE_LOADABLE_SETTINGS` keep a stored value; URLs, library config,
 *     customisation, add-ons, proxy and allowlists always come from Lumi's defaults or from this file.
 * Collaborators: ./h5pServerInit.ts, ./storage/RedisKeyValueStorage.ts, ../config/env.ts.
 * Tests: apps/server/test/h5p/H5pConfigFactory.test.ts, apps/server/test/h5p/uploadLifetime.test.ts
 */
import { createHash } from 'node:crypto';
import { H5PConfig, type IKeyValueStorage } from '@lumieducation/h5p-server';

/** The H5P core API version this service is built for (H5P-001). */
export const CORE_API_VERSION = { major: 1, minor: 28 } as const;
/** Core release served to browsers and reported to the Hub; matches CORE_TAG in tools/h5p-core. */
export const H5P_CORE_VERSION = '1.28.0';
/** Content-type list endpoint of the new Hub. */
export const HUB_CONTENT_TYPES_ENDPOINT = 'https://hub-api.h5p.org/v1/content-types/';
/** Site registration endpoint of the new Hub. */
export const HUB_REGISTRATION_ENDPOINT = 'https://hub-api.h5p.org/v1/sites';
/** Largest single file in content or a package: 50 MB (SEC-005). */
export const MAX_FILE_SIZE = 50 * 1024 * 1024;
/** Largest unpacked package: 200 MB (SEC-005). */
export const MAX_TOTAL_SIZE = 200 * 1024 * 1024;
/** How long an install waits for the lock of a library another node is installing: Lumi's 20 seconds. */
export const INSTALL_LOCK_WAIT_MS = 20_000;
/**
 * How long a library install may hold its lock: ten minutes, the ceiling the activity write lock uses. Lumi's ten
 * seconds are in practice the limit for a whole package, and work that hangs frees the library then (D-222).
 */
export const INSTALL_LOCK_MAX_HOLD_MS = 600_000;
/**
 * File extensions allowed in content, narrowed to what the ten types need (SEC-002).
 * SECURITY: no `svg`: an SVG can carry script, so it is refused on both upload paths (SEC-001, D-155).
 */
export const CONTENT_WHITELIST =
  'json png jpg jpeg gif webp webm mp4 mp3 m4a ogg wav vtt webvtt pdf txt csv docx xlsx pptx odt ods odp';
/**
 * Extra extensions allowed in library folders (Lumi adds the content list to these). Real libraries ship icon fonts
 * (FontAwesome, JoubelUI, FontIcons), so packages from the Hub or GitHub need them (D-047, D-078). They also ship
 * their icons as `svg`, which this list therefore names itself: only admins install libraries (SEC-003).
 */
export const LIBRARY_WHITELIST = 'js css svg eot ttf woff woff2 otf';
/**
 * How long an upload is kept, whether it has been saved in an activity or not: twelve hours, the longest a login lasts
 * (`SESSION_ABSOLUTE_MS`, D-057), so an upload does not run out while its author is still at work. Lumi's own two hours
 * are shorter than that. The clean-up job deletes it then; a save does not (D-230, D-233).
 */
export const UPLOAD_LIFETIME_MS = 12 * 60 * 60 * 1000;
/** How often the player saves learner state, in milliseconds (`H5P-005`: the H5P default of 5 s). */
export const CONTENT_USER_STATE_SAVE_INTERVAL_MS = 5000;
/** The new Hub rejects a `local_id` longer than this (finding F1). */
export const LOCAL_ID_MAX_LENGTH = 15;

/** Options for `createH5pConfig`. */
export interface H5pConfigOptions {
  /** Pre-registered Hub site UUID (H5P_SITE_UUID). Workaround F2: with a UUID, no registration call is made. */
  siteUuid?: string | undefined;
  /** Version string reported to the Hub as `platform_version`. */
  platformVersion: string;
}

/**
 * Derives the `local_id` sent to the Hub, short enough for the new Hub (finding F1).
 * @param seed - A stable installation value, e.g. the site UUID.
 * @returns 15 lowercase hex characters.
 *
 * UPSTREAM: since https://github.com/Lumieducation/H5P-Nodejs-library/commit/fcc7063 the installed h5p-server cuts
 *   its own ID to this length and refuses a longer one (docs/reference/h5p-core-1.28-seed-packages/README.md §4). This
 *   one keeps the ID tied to the installation; Lumi's own comes from the machine (`node-machine-id`).
 */
export function localIdFor(seed: string): string {
  return createHash('sha256').update(seed).digest('hex').slice(0, LOCAL_ID_MAX_LENGTH);
}

/**
 * Settings that may keep a value loaded from storage: the Hub registration result and harmless timings
 * or toggles. Every other setting comes from Lumi's defaults or from this file.
 */
export const STORAGE_LOADABLE_SETTINGS: ReadonlySet<string> = new Set([
  'uuid',
  'contentHubMetadataRefreshInterval',
  'contentTypeCacheRefreshInterval',
  'disableFullscreen',
  'exportMaxContentPathLength',
  'fetchingDisabled',
  'siteType',
]);

/**
 * Sets every value we enforce. Called after `load()`, so stored settings cannot override them.
 * @param config - A loaded config.
 * @param options - Installation options.
 */
export function applyEnforcedSettings(config: H5PConfig, options: H5pConfigOptions): void {
  // SECURITY: a stored baseUrl, file-URL override, libraryConfig, customisation or allowlist would decide
  // which scripts every player and editor page loads, so everything outside the allowlist is reset to
  // Lumi's defaults. Such values are set in code (e.g. the files origin, D-110), never from storage.
  const defaults = new H5PConfig() as unknown as Record<string, unknown>;
  const target = config as unknown as Record<string, unknown>;
  for (const key of Object.keys(defaults)) {
    if (key !== 'storage' && !STORAGE_LOADABLE_SETTINGS.has(key))
      target[key] = structuredClone(defaults[key]);
  }
  config.coreApiVersion = { ...CORE_API_VERSION };
  config.h5pVersion = H5P_CORE_VERSION;
  config.hubContentTypesEndpoint = HUB_CONTENT_TYPES_ENDPOINT;
  config.hubRegistrationEndpoint = HUB_REGISTRATION_ENDPOINT;
  config.maxFileSize = MAX_FILE_SIZE;
  config.maxTotalSize = MAX_TOTAL_SIZE;
  config.temporaryFileLifetime = UPLOAD_LIFETIME_MS;
  config.contentWhitelist = CONTENT_WHITELIST;
  // SECURITY: fonts and scripts are accepted only inside library folders, which only admins install (D-004).
  //           Content files keep the narrowed SEC-002 list, because Lumi checks `content/` against it alone.
  config.libraryWhitelist = LIBRARY_WHITELIST;
  // SECURITY: a package whose library needs one that is neither in it nor installed is refused before anything is
  // installed, whatever Lumi's own default becomes.
  config.validateLibraryDependencies = true;
  config.platformName = 'HVL Interaktiv';
  config.platformVersion = options.platformVersion;
  // PRIVACY: no usage statistics to H5P Group, and no publishing to the public Content Hub (DATA-011).
  config.sendUsageStatistics = false;
  config.contentHubEnabled = false;
  // PRIVACY: no separate "finished" record per learner. Scores reach the learning platform (Canvas) from the
  // learner's xAPI statements through LTI Assignment and Grade Services (AGS) (D-037, DATA-012).
  config.setFinishedEnabled = false;
  config.contentUserStateSaveInterval = CONTENT_USER_STATE_SAVE_INTERVAL_MS;
  // WHY: when the limit for the work passes, Lumi fails the import and removes the unpacked folder while the copy
  // still runs, so the limit is one that only work that hangs reaches (D-222).
  config.installLibraryLockMaxOccupationTime = INSTALL_LOCK_MAX_HOLD_MS;
  config.installLibraryLockTimeout = INSTALL_LOCK_WAIT_MS;
  // UPSTREAM: finding F2, https://github.com/h5p/h5p-wordpress-plugin/commit/79235d0 — a known UUID skips registration.
  // The installed h5p-server also registers on a 2xx answer other than 200; a known UUID saves the call (spec 01 §1).
  if (options.siteUuid) config.uuid = options.siteUuid;
}

/**
 * Creates and loads the H5P configuration.
 * @param storage - Shared settings store (Redis in production); omit for an in-memory config.
 * @param options - Installation options.
 * @returns The loaded config with every enforced value applied.
 */
export async function createH5pConfig(
  storage: IKeyValueStorage | undefined,
  options: H5pConfigOptions,
): Promise<H5PConfig> {
  const config = new H5PConfig(storage);
  await config.load();
  applyEnforcedSettings(config, options);
  return config;
}
