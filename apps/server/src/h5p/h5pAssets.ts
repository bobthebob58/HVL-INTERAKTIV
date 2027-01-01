/**
 * h5pAssets — the files the player and the editor add to Lumi's lists: the two H5P Core 1.28 scripts that
 * h5p-server's editor list leaves out, the one editor script H5P would load in a way our page policy refuses, and
 * HVL's theme for H5P (tokens, Daylight mapping, theme, feedback prefixes, content and editor markup repairs, editor
 * message boxes and lists, reduced motion, the line under a video whose answers a «Kolonne» waits for, the list «Ting
 * å sjå på att» (Things to look at again) under a finished activity).
 * Why: Lumi 11.0.40 lists every core style, but its editor list lacks two core scripts that the player list has;
 *      without them a content type calls a missing H5P.Tooltip. Lumi joins our lists to its own and removes no
 *      duplicate, so a file Lumi lists is never named here. The editor's picture tool loads its script
 *      (`libs/cropper.js`) on demand as inline script, which no H5P page of ours allows (D-070), so that file is one
 *      of the editor frame's scripts from the start (D-153). HVL's theme must reach every document H5P renders in
 *      (UD-011): files in Lumi's `customization.global` lists go into the player page, into
 *      `H5PIntegration.core`, which H5P Core copies into the iframes it writes for iframe content
 *      (`H5P.getHeadTags`), and into `H5PIntegration.editor.assets`, which the editor's iframe loads. So the theme
 *      is added here too, after the core files and before the libraries' own styles.
 *      The files are added through Lumi's `customization.global` options instead of patching Lumi. The markup
 *      repairs (D-080), the editor's messages and texts (D-158, D-165, D-166), the two repairs of its lists (D-234),
 *      reduced motion (UD-009), the points a «Kolonne» and a Summary count and keep after a break (D-240), the
 *      line under a video a Kolonne waits for (D-243) and the list «Ting å sjå på att» (D-200, for every viewer) with
 *      the Single Choice Set correction it reads (D-151, D-209) load like the prefix script. The xAPI bridge
 *      (LTI-010) runs only in the player and only for learners (D-102): its scripts come last, never in the editor,
 *      and the player page drops them for anyone else (./render/xapiBridgeConfig.ts).
 * Spec: H5P-001, H5P-005, UD-003, UD-009, UD-011, UD-013, UD-030, LTI-010, LTI-012, H5P-009, PROD-019, PROD-020
 * Invariants:
 *   - With these additions, the player and the editor load every style and script that Core 1.28's own
 *     H5PCore lists (`h5p.classes.php`), checked by a test against the fetched core.
 *   - Core URLs are built by Lumi's UrlGenerator, so they carry the same base URL and cache buster as Lumi's own;
 *     so is the picture tool's script, which comes after the core scripts and before the theme's.
 *   - Theme URLs are `<baseUrl>/theme/<name>?version=<content hash>`; only the names in `HVL_THEME_FILES` are served
 *     there (../http/routes/staticRoutes.ts). The tokens come before the Daylight mapping, which comes before the
 *     theme, the feedback styles, the indicator styles (drop zones, task dots) and the prefixes; the theme's scripts
 *     come after every core script, and each script after what it reads (`columnReportRules.js`, `columnResults.js`,
 *     `sendAnswersLine.js`; the correction, `taskReviewTasks.js`, `taskReview.js`).
 *   - The bridge's files (`XAPI_BRIDGE_FILES`) are never in `HVL_THEME_FILES`, which also feeds the editor; they come
 *     last in the player's scripts, after the theme's, and are served under the same `/theme/` path (D-115).
 *   - The files are resolved through the packages' `exports` at start-up; a missing file stops the server.
 * Collaborators: ./H5pEditorFactory.ts, ./H5pPlayerFactory.ts, Lumi's playerAssetList.json and editorAssetList.json,
 *   ../http/routes/staticRoutes.ts, packages/design-tokens, packages/hvl-h5p-theme.
 * Tests: apps/server/test/h5p/H5pFactories.test.ts, apps/server/test/h5p/hvlThemeAssets.test.ts,
 *   apps/server/test/h5p/hvlTheme.browser.int.test.ts, apps/server/test/h5p/a11yRepairs.browser.int.test.ts,
 *   apps/server/test/h5p/xapiBridge.browser.int.test.ts, apps/server/test/h5p/editorListRows.browser.int.test.ts,
 *   apps/server/test/h5p/editorBranchingChoices.browser.int.test.ts,
 *   apps/server/test/h5p/editorCancelledRemoval.browser.int.test.ts,
 *   apps/server/test/h5p/columnResults.browser.int.test.ts, apps/server/test/h5p/summaryRestore.browser.int.test.ts,
 *   apps/server/test/h5p/sendAnswersLine.browser.int.test.ts
 */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import type { IUrlGenerator } from '@lumieducation/h5p-server';

// UPSTREAM: https://github.com/Lumieducation/H5P-Nodejs-library/blob/v11.0.40/packages/h5p-server/src/editorAssetList.json
// Remove when a pinned h5p-server release lists these files; the first test in H5pFactories.test.ts then fails.
/** Core 1.28 scripts missing from Lumi's editor list (the player list has them). */
export const EDITOR_MISSING_CORE_SCRIPTS: readonly string[] = ['js/request-queue.js', 'js/h5p-tooltip.js'];

// SECURITY: an H5P page allows no inline script (D-070, ../http/h5pPageCsp.ts), and that is not relaxed for this:
// the script the editor would run as inline script is loaded as a file instead.
// UPSTREAM: https://github.com/h5p/h5p-editor-php-library/blob/ab2daa18bd61b19e7f8729e22eec88f3b637a868/scripts/h5peditor-image-popup.js (no issue filed yet; docs/upstream/h5p-editor-cropper-loader.md)
// Remove when the pinned editor loads the file with a `<script src>`; a test in H5pFactories.test.ts then fails.
/**
 * Scripts the pinned H5P editor loads on demand in a way the page policy refuses, loaded with the editor frame
 * instead. The picture tool («Rediger bilete») fetches `libs/cropper.js` at its first opening with jQuery's
 * `dataType: 'script'`; jQuery runs a same-origin script's text as an inline script, the policy refuses it, and
 * the tool threw `Cropper is not defined` (D-153).
 */
export const EDITOR_ON_DEMAND_SCRIPTS: readonly string[] = ['libs/cropper.js'];

/** Where the H5P router serves the theme files, below the H5P base URL. */
export const THEME_PATH = '/theme';

/** One file of HVL's H5P theme. */
export interface ThemeFile {
  /** The served name, e.g. `hvl-h5p-theme.css`. */
  readonly name: string;
  /** Absolute path of the file in its workspace package. */
  readonly path: string;
  /** The first 12 hex digits of the file's SHA-256, used as the cache buster. */
  readonly version: string;
}

/** Served name → package export, in load order. */
const THEME_SOURCES: readonly (readonly [string, string])[] = [
  ['tokens.css', '@hvl-interaktiv/design-tokens/tokens.css'],
  ['h5p-daylight.css', '@hvl-interaktiv/design-tokens/h5p-daylight.css'],
  ['hvl-h5p-theme.css', '@hvl-interaktiv/hvl-h5p-theme/hvl-h5p-theme.css'],
  ['hvl-h5p-targets.css', '@hvl-interaktiv/hvl-h5p-theme/hvl-h5p-targets.css'],
  ['hvl-h5p-feedback.css', '@hvl-interaktiv/hvl-h5p-theme/hvl-h5p-feedback.css'],
  ['hvl-h5p-indicators.css', '@hvl-interaktiv/hvl-h5p-theme/hvl-h5p-indicators.css'],
  ['hvl-feedback-prefixes.css', '@hvl-interaktiv/hvl-h5p-theme/hvl-feedback-prefixes.css'],
  ['feedbackPrefixes.js', '@hvl-interaktiv/hvl-h5p-theme/feedbackPrefixes.js'],
  ['a11yRepairs.js', '@hvl-interaktiv/hvl-h5p-theme/a11yRepairs.js'],
  ['a11yEditorRepairs.js', '@hvl-interaktiv/hvl-h5p-theme/a11yEditorRepairs.js'],
  ['editorErrors.js', '@hvl-interaktiv/hvl-h5p-theme/editorErrors.js'],
  ['editorErrorLinks.js', '@hvl-interaktiv/hvl-h5p-theme/editorErrorLinks.js'],
  ['editorListRows.js', '@hvl-interaktiv/hvl-h5p-theme/editorListRows.js'],
  ['editorBranchingChoices.js', '@hvl-interaktiv/hvl-h5p-theme/editorBranchingChoices.js'],
  ['editorTexts.js', '@hvl-interaktiv/hvl-h5p-theme/editorTexts.js'],
  ['playerTexts.js', '@hvl-interaktiv/hvl-h5p-theme/playerTexts.js'],
  ['reducedMotion.js', '@hvl-interaktiv/hvl-h5p-theme/reducedMotion.js'],
  ['columnReportRules.js', '@hvl-interaktiv/hvl-h5p-theme/columnReportRules.js'],
  ['columnResults.js', '@hvl-interaktiv/hvl-h5p-theme/columnResults.js'],
  ['summaryRestore.js', '@hvl-interaktiv/hvl-h5p-theme/summaryRestore.js'],
  ['sendAnswersLine.js', '@hvl-interaktiv/hvl-h5p-theme/sendAnswersLine.js'],
  ['xapiSingleChoiceSet.js', '@hvl-interaktiv/hvl-h5p-theme/xapiSingleChoiceSet.js'],
  ['taskReviewTasks.js', '@hvl-interaktiv/hvl-h5p-theme/taskReviewTasks.js'],
  ['taskReview.js', '@hvl-interaktiv/hvl-h5p-theme/taskReview.js'],
];

/** Served name → package export of the xAPI bridge's scripts, in load order (rules, sender, bridge; D-115, D-177). */
const XAPI_BRIDGE_SOURCES: readonly (readonly [string, string])[] = [
  ['xapiBranchingChoices.js', '@hvl-interaktiv/hvl-h5p-theme/xapiBranchingChoices.js'],
  ['xapiStatements.js', '@hvl-interaktiv/hvl-h5p-theme/xapiStatements.js'],
  ['xapiBatching.js', '@hvl-interaktiv/hvl-h5p-theme/xapiBatching.js'],
  ['xapiSending.js', '@hvl-interaktiv/hvl-h5p-theme/xapiSending.js'],
  ['xapiBridge.js', '@hvl-interaktiv/hvl-h5p-theme/xapiBridge.js'],
];

const resolvePackageFile = createRequire(import.meta.url).resolve;

const themeFile = ([name, specifier]: readonly [string, string]): ThemeFile => {
  const path = resolvePackageFile(specifier);
  const version = createHash('sha256').update(readFileSync(path)).digest('hex').slice(0, 12);
  return Object.freeze({ name, path, version });
};

/** HVL's theme files, in load order, with their content versions (read once at start-up). */
export const HVL_THEME_FILES: readonly ThemeFile[] = THEME_SOURCES.map(themeFile);

/**
 * The xAPI bridge's scripts (LTI-010), in load order: player only, never in `HVL_THEME_FILES` (which the editor also
 * gets), and left out of the page for anyone but a learner (D-102, D-115).
 */
export const XAPI_BRIDGE_FILES: readonly ThemeFile[] = XAPI_BRIDGE_SOURCES.map(themeFile);

/** Every file served under `THEME_PATH`: the theme and the bridge. */
export const SERVED_THEME_FILES: readonly ThemeFile[] = [...HVL_THEME_FILES, ...XAPI_BRIDGE_FILES];

/** The `customization.global` option of Lumi's player and editor. */
export interface GlobalAssets {
  readonly scripts: string[];
  readonly styles: string[];
}

/** The part of Lumi's URL generator the asset lists need: Core's file URLs and the base URL. */
export type AssetUrls = Pick<IUrlGenerator, 'coreFile' | 'editorLibraryFile' | 'baseUrl'>;

/**
 * The URLs of the theme's styles or scripts.
 * @param urls - Lumi's URL generator (for the base URL).
 * @param kind - `.css` files or `.js` files.
 * @returns Absolute paths with the content version, in load order.
 */
export function themeUrls(urls: Pick<IUrlGenerator, 'baseUrl'>, kind: '.css' | '.js'): string[] {
  return HVL_THEME_FILES.filter((file) => file.name.endsWith(kind)).map((file) => fileUrl(urls, file));
}

const fileUrl = (urls: Pick<IUrlGenerator, 'baseUrl'>, file: ThemeFile): string =>
  `${urls.baseUrl()}${THEME_PATH}/${file.name}?version=${file.version}`;

/**
 * Tells whether a script URL is one of the xAPI bridge's, so the player page can leave it out (D-102).
 * @param url - A URL from the player's script lists, e.g. `/h5p/theme/xapiBridge.js?version=…`.
 * @returns True when its path ends in `/theme/<name>` of a file in `XAPI_BRIDGE_FILES`.
 * @spec LTI-010
 */
export function isXapiBridgeUrl(url: string): boolean {
  const path = url.split(/[?#]/)[0] ?? '';
  return XAPI_BRIDGE_FILES.some((file) => path.endsWith(`${THEME_PATH}/${file.name}`));
}

/**
 * The HVL theme and, last, the xAPI bridge for the player.
 * @param urls - Lumi's URL generator for the same config as the player.
 * @returns Absolute URLs to pass as `customization.global`.
 */
export function playerGlobalAssets(urls: AssetUrls): GlobalAssets {
  return {
    // WHY: last, so the bridge registers after Core's x-api scripts and before the libraries' root `attempted` (D-115).
    scripts: [...themeUrls(urls, '.js'), ...XAPI_BRIDGE_FILES.map((file) => fileUrl(urls, file))],
    styles: themeUrls(urls, '.css'),
  };
}

/**
 * The two extra core scripts, the picture tool's script and the HVL theme for the editor.
 * @param urls - Lumi's URL generator for the same config as the editor.
 * @returns Absolute URLs to pass as `customization.global`.
 */
export function editorGlobalAssets(urls: AssetUrls): GlobalAssets {
  return {
    scripts: [
      ...EDITOR_MISSING_CORE_SCRIPTS.map((file) => urls.coreFile(file)),
      ...EDITOR_ON_DEMAND_SCRIPTS.map((file) => urls.editorLibraryFile(file)),
      ...themeUrls(urls, '.js'),
    ],
    styles: themeUrls(urls, '.css'),
  };
}
