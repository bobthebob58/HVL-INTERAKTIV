/**
 * sendAnswersDocument — opens a simulated player document (jsdom) with the generated stylesheet, a «Kolonne» of
 * videos and what ../../src/columnResults.js would say about them, runs src/sendAnswersLine.js in it, and reads the
 * lines back.
 *
 * Why: the script's tests set each video's state by hand, so each test states one rule: when a line comes, when it
 *      goes, and what it says. The real libraries are played in
 *      apps/server/test/h5p/sendAnswersLine.browser.int.test.ts.
 * Spec: PROD-020, UD-010
 * Invariants:
 *   - A video has what H5P.InteractiveVideo 1.27 and 1.28 have: `libraryInfo`, `params`, `l10n`, and, only after
 *     `load()`, its star, whose button has its name in `aria-label`, and its submit screen, followed by the event
 *     `controls`.
 *   - Scripts run only through `window.eval` of the package's own file (`runScripts: 'outside-only'`).
 * Collaborators: ../../src/sendAnswersLine.js, ../../scripts/buildFeedbackPrefixes.mjs.
 * Tests: packages/hvl-h5p-theme/test/sendAnswersLine.test.ts, packages/hvl-h5p-theme/test/sendAnswersButton.test.ts
 */
import { readFileSync } from 'node:fs';
import { JSDOM, VirtualConsole } from 'jsdom';
import { prefixCss, readInputs } from '../../scripts/buildFeedbackPrefixes.mjs';

const SCRIPT = readFileSync(new URL('../../src/sendAnswersLine.js', import.meta.url), 'utf8');
const STYLESHEET = prefixCss(readInputs());

/** A piece of the simulated Kolonne. */
export interface SimulatedTask {
  /** Whether it reported in an earlier visit. */
  readonly reported?: boolean;
  /** Its library; an Interactive Video by default. */
  readonly library?: string;
  /** The activity's text for the button; undefined for an activity that has none. */
  readonly button?: string | undefined;
  /** The text of the video's submit screen, where it differs from the activity's. */
  readonly screenButton?: string;
  /** What the video makes when its clip loads: both by default. */
  readonly makes?: 'both' | 'star' | 'screen' | 'nothing';
  /** The activity's text for the star; undefined for an activity that has none. */
  readonly starName?: string | undefined;
}
/** Options of `openSendAnswers`. */
export interface SendAnswersOptions {
  readonly tasks: readonly SimulatedTask[];
  /** `<html lang>`: the interface language. */
  readonly uiLanguage?: string;
  /** `lang` of the activity's element: the content's language. */
  readonly contentLanguage?: string;
  readonly editor?: boolean;
  /** The class of the frame the page sits in, e.g. Core's `h5p-iframe`. */
  readonly frameClass?: string;
  /** Without the generated stylesheet, so the words are missing. */
  readonly noStyles?: boolean;
  /** `hvliColumnResults` is this instead. */
  readonly results?: unknown;
}

class Dispatcher {
  private readonly listeners: [string, (event: unknown) => void][] = [];
  on(type: string, listener: (event: unknown) => void): void {
    this.listeners.push([type, listener]);
  }
  trigger(type: string): void {
    this.listeners.forEach(([name, listener]) => name === type && listener.call(this, { type }));
  }
}

/**
 * Opens the activity, up to H5P's `initialized`.
 * @param options - The Kolonne's pieces, the languages and where the page sits.
 * @returns `load` a video's clip, `report` a piece, `lines()` under each piece (null without one),
 *   `resizes()` how often H5P was asked to resize, `errors()` no one caught, and `settle()` the script's timers.
 */
export function openSendAnswers(options: SendAnswersOptions) {
  const style = options.noStyles ? '' : `<style>${STYLESHEET}</style>`;
  const boxes = options.tasks.map(() => '<div class="h5p-column-content"></div>').join('');
  const errors: string[] = [];
  const virtualConsole = new VirtualConsole();
  virtualConsole.on('jsdomError', (error) => errors.push(error.message));
  const dom = new JSDOM(
    `<!doctype html><html lang="${options.uiLanguage ?? 'nn'}"><head>${style}</head><body>` +
      `<div class="h5p-content" lang="${options.contentLanguage ?? 'nn'}">${boxes}</div></body></html>`,
    {
      url: 'https://interaktiv.hvl.no/h5p/play/x',
      runScripts: 'outside-only',
      virtualConsole,
    },
  );
  const { document } = dom.window;
  const window = dom.window as unknown as Record<string, unknown>;
  const places = [...document.querySelectorAll('.h5p-column-content')];
  const pieces = options.tasks.map((task) =>
    Object.assign(new Dispatcher(), {
      libraryInfo: { machineName: task.library ?? 'H5P.InteractiveVideo' },
      params: { l10n: { summary: 'starName' in task ? task.starName : 'Oppsummering' } },
      l10n: { endcardSubmitButton: 'button' in task ? task.button : 'Send inn svar' },
    } as Record<string, unknown>),
  );
  const reported = options.tasks.map((task) => task.reported === true);
  const externalDispatcher = new Dispatcher();
  let resizes = 0;
  window.H5P = {
    externalDispatcher,
    instances: [{}],
    trigger: (_instance: unknown, type: string) => {
      if (type === 'resize') resizes += 1;
    },
  };
  window.hvliColumnResults =
    'results' in options
      ? options.results
      : { tasks: () => pieces.map((piece, i) => ({ piece, reported: reported[i] })) };
  if (options.editor) window.H5PEditor = {};
  if (options.frameClass !== undefined) {
    const frame = document.createElement('iframe');
    frame.className = options.frameClass;
    Object.defineProperty(dom.window, 'frameElement', { get: () => frame });
  }
  dom.window.eval(SCRIPT);
  externalDispatcher.trigger('initialized');
  return {
    document,
    pieces,
    load: (index = 0) => {
      const task = options.tasks[index];
      const makes = task?.makes ?? 'both';
      if (makes === 'both' || makes === 'star') {
        const star = document.createElement('div');
        star.append(document.createElement('div'));
        star.firstElementChild!.setAttribute(
          'aria-label',
          // WHY: H5P's own default, where the activity has no text.
          task && 'starName' in task ? (task.starName ?? 'Open summary dialog') : 'Oppsummering',
        );
        places[index]?.append(star);
        Object.assign(pieces[index]!, { $star: [star] });
      }
      if (makes === 'both' || makes === 'screen') {
        const submitButton = task?.screenButton ?? task?.button;
        Object.assign(pieces[index]!, { endscreen: { l10n: { submitButton } } });
      }
      pieces[index]?.trigger('controls');
    },
    report: (index = 0) => {
      reported[index] = true;
      externalDispatcher.trigger('xAPI');
    },
    lines: () =>
      places.map((place) => {
        const next = place.nextElementSibling;
        return next?.classList.contains('hvl-send-answers') ? (next.textContent ?? '') : null;
      }),
    resizes: () => resizes,
    errors: () => errors,
    settle: () => new Promise((resolve) => dom.window.setTimeout(resolve, 20)),
  };
}
