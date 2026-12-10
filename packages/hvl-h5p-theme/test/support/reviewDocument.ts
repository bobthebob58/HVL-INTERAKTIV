/**
 * reviewDocument — opens a simulated player document (jsdom) with the generated stylesheet, H5P's dispatcher and the
 * activity's element, runs src/xapiSingleChoiceSet.js, src/taskReviewTasks.js and src/taskReview.js in it, in the
 * player's order, and reads the list «Ting å sjå på att» back as words.
 *
 * Why: the list's tests (PROD-019) drive H5P's xAPI events by hand, with P1's recorded statements
 *      (apps/server/test/fixtures/xapi/), so each test states what a student sees, not how the page is put together.
 * Spec: PROD-019, UD-003, UD-010
 * Invariants:
 *   - Scripts run only through `window.eval` of the package's own files (`runScripts: 'outside-only'`).
 *   - The page has the shape of apps/server/src/h5p/render/playerPage.ts: `<html lang>` in the interface language,
 *     the activity's element with the content's `lang`, and `H5PIntegration.contents` keyed `cid-<id>`.
 * Collaborators: ../../src/xapiSingleChoiceSet.js, ../../src/taskReviewTasks.js, ../../src/taskReview.js,
 *   ../../scripts/buildFeedbackPrefixes.mjs, ./bridgeDocument.ts (`CONTENT_ID`).
 * Tests: packages/hvl-h5p-theme/test/taskReview.test.ts, packages/hvl-h5p-theme/test/taskReviewNames.test.ts,
 *   packages/hvl-h5p-theme/test/taskReviewRoot.test.ts, packages/hvl-h5p-theme/test/taskReviewGuards.test.ts,
 *   packages/hvl-h5p-theme/test/taskReviewWrongTasks.test.ts,
 *   packages/hvl-h5p-theme/test/taskReviewSingleChoiceSet.test.ts
 */
import { readFileSync } from 'node:fs';
import { JSDOM, VirtualConsole } from 'jsdom';
import { prefixCss, readInputs } from '../../scripts/buildFeedbackPrefixes.mjs';
import { CONTENT_ID, type Statement } from './bridgeDocument.js';

const source = (name: string) => readFileSync(new URL(`../../src/${name}`, import.meta.url), 'utf8');
/** The list's scripts, in load order (rules, then drawing). */
export const REVIEW_SCRIPTS = ['taskReviewTasks.js', 'taskReview.js'].map(source);
/** The Single Choice Set correction the player loads before the list's rules. */
const CORRECTION_SCRIPT = source('xapiSingleChoiceSet.js');
const STYLESHEET = prefixCss(readInputs());

/** Options of `openReviewDocument`; each has a learner's default in the portal. */
export interface ReviewOptions {
  /** The main library with its version, e.g. `H5P.Column 1.18`. */
  readonly mainLibrary?: string;
  /** `<html lang>`: the interface language. */
  readonly uiLanguage?: string;
  /** `lang` of the activity's element: the content's language. */
  readonly contentLanguage?: string;
  /** The page is H5P's editor (`window.H5PEditor` is set). */
  readonly editor?: boolean;
  /** The class of the frame the page sits in, e.g. Core's `h5p-iframe`. */
  readonly frameClass?: string;
  /** `H5P.externalEmbed`, which Core sets to false inside the frames it makes. */
  readonly externalEmbed?: boolean;
  /** The page holds a second activity (two `cid-` entries). */
  readonly secondContent?: boolean;
  /** The Single Choice Set correction runs before the list, as in the player (true by default). */
  readonly correction?: boolean;
}

/** What the list shows: its heading, its lines and its tasks, with each task's language. */
export interface ShownReview {
  readonly heading: string;
  readonly lines: string[];
  readonly tasks: { text: string; lang: string | null }[];
}

/**
 * Opens a player document and runs the list's script.
 * @param options - The activity's type, the languages and where the page sits.
 * @returns Controls: `dispatch` an H5P event, `shown()` the list or null, `announced()` the status region's words,
 *   `resizes()` how often H5P was asked to resize, `settle()` the script's timers.
 */
export function openReviewDocument(options: ReviewOptions = {}) {
  const dom = new JSDOM(
    `<!doctype html><html lang="${options.uiLanguage ?? 'nn'}"><head><style>${STYLESHEET}</style></head>` +
      `<body><div class="h5p-content" data-content-id="${CONTENT_ID}" lang="${options.contentLanguage ?? 'nn'}">` +
      '<div class="h5p-container"></div></div></body></html>',
    {
      url: 'https://interaktiv.hvl.no/h5p/play/x',
      runScripts: 'outside-only',
      virtualConsole: new VirtualConsole(),
    },
  );
  const window = dom.window as unknown as Record<string, unknown>;
  const listeners: ((this: unknown, event: unknown) => void)[] = [];
  let resizes = 0;
  const instance = {};
  window.H5P = {
    isFramed: true,
    externalEmbed: options.externalEmbed,
    instances: [instance],
    externalDispatcher: {
      on: (type: string, fn: (this: unknown, event: unknown) => void) =>
        type === 'xAPI' && listeners.push(fn),
    },
    trigger: (target: unknown, type: string) => {
      if (target === instance && type === 'resize') resizes += 1;
    },
  };
  window.H5PIntegration = {
    contents: {
      [`cid-${CONTENT_ID}`]: { library: options.mainLibrary ?? 'H5P.Column 1.18', url: CONTENT_ID },
      ...(options.secondContent ? { 'cid-other': { library: 'H5P.Column 1.18', url: 'other' } } : {}),
    },
  };
  if (options.editor) window.H5PEditor = {};
  if (options.frameClass !== undefined) {
    const frame = dom.window.document.createElement('iframe');
    frame.className = options.frameClass;
    Object.defineProperty(dom.window, 'frameElement', { get: () => frame });
  }
  if (options.correction !== false) dom.window.eval(CORRECTION_SCRIPT);
  for (const script of REVIEW_SCRIPTS) dom.window.eval(script);
  const document = dom.window.document;
  const words = (node: Element | null | undefined) => (node?.textContent ?? '').replace(/\s+/g, ' ').trim();
  return {
    dom,
    document,
    /** Raises H5P's `xAPI` event with this statement, from `source` (the instance H5P calls the listener on). */
    dispatch: (statement: Statement, source?: unknown) =>
      listeners.forEach((fn) => fn.call(source, { data: { statement } })),
    /** The list under the activity, or null when none shows. */
    shown: (): ShownReview | null => {
      const box = document.querySelector('.hvl-review');
      if (!box || box.hasAttribute('hidden')) return null;
      return {
        heading: words(box.querySelector('h2')),
        lines: [...box.querySelectorAll('p')].map(words),
        tasks: [...box.querySelectorAll('li')].map((li) => ({
          text: words(li),
          lang: li.closest('[lang]')?.getAttribute('lang') ?? null,
        })),
      };
    },
    /** The words of the status region, or null when the page has none. */
    announced: () => {
      const region = document.querySelector('.hvl-review-announcer');
      return region ? words(region) : null;
    },
    resizes: () => resizes,
    listening: () => listeners.length,
    /** Lets the script's timers run (the announcement is set a moment after it is cleared). */
    settle: () => new Promise((resolve) => dom.window.setTimeout(resolve, 200)),
  };
}

/** A task's `answered` statement: `raw` of `max`, its question, and its parent (the activity by default). */
export function taskAnswer(
  id: string,
  raw: number,
  max: number,
  options: { question?: unknown; name?: unknown; parent?: string } = {},
): Statement {
  return {
    verb: { id: 'http://adlnet.gov/expapi/verbs/answered' },
    object: {
      id: `${CONTENT_ID}?subContentId=${id}`,
      definition: {
        extensions: { 'http://h5p.org/x-api/h5p-subContentId': id },
        ...(options.question === undefined ? {} : { description: { 'en-US': options.question } }),
        ...(options.name === undefined ? {} : { name: { 'en-US': options.name } }),
      },
    },
    context: { contextActivities: { parent: [{ id: options.parent ?? CONTENT_ID }] } },
    result: { score: { raw, max } },
  };
}

/** The activity's own `completed`, with its score (none when `raw` is undefined). */
export function activityCompleted(raw?: number, max?: number): Statement {
  return {
    verb: { id: 'http://adlnet.gov/expapi/verbs/completed' },
    object: { id: CONTENT_ID, definition: {} },
    context: { contextActivities: {} },
    ...(raw === undefined ? {} : { result: { score: { raw, max } } }),
  };
}
