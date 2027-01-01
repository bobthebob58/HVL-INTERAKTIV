/**
 * columnDocument — opens a simulated player document (jsdom) with small stand-ins for H5P Core's events and
 * `newRunnable`, for H5P.Column and for a scored piece, runs src/columnReportRules.js and src/columnResults.js
 * in it, and tells what the Column sent.
 *
 * Why: the script's tests raise the reports by hand, so each test states one rule: which report the Column counts,
 *      what is saved, and when a saved report is used. The real libraries are played in
 *      apps/server/test/h5p/columnResults.browser.int.test.ts and columnResultsResumed.browser.int.test.ts.
 * Spec: LTI-012, H5P-005
 * Invariants:
 *   - The stand-ins keep what the script leans on, as H5P Core 1.28 and H5P.Column 1.22 have it: listeners run in the
 *     order they were added; Core puts the saved state on `extras` before the constructor runs; the Column makes its
 *     pieces in its constructor, listens to each task, keeps the last scored report, sends the sum in a timer while
 *     every task has one, and gives back the state object it was opened with.
 *   - Scripts run only through `window.eval` of the package's own files (`runScripts: 'outside-only'`).
 * Collaborators: ../../src/columnReportRules.js, ../../src/columnResults.js.
 * Tests: packages/hvl-h5p-theme/test/columnResults.test.ts, packages/hvl-h5p-theme/test/columnResultsSaved.test.ts,
 *   packages/hvl-h5p-theme/test/columnResultsTasks.test.ts
 */
import { readFileSync } from 'node:fs';
import { JSDOM, VirtualConsole } from 'jsdom';

const source = (name: string) => readFileSync(new URL(`../../src/${name}`, import.meta.url), 'utf8');
/** The script under test, after the checks it reads, in the player's order. */
export const COLUMN_SCRIPT = `${source('columnReportRules.js')}\n${source('columnResults.js')}`;

/** H5P's stand-ins, as source for the page. */
const H5P_STAND_INS = `
  const PART = 'http://h5p.org/x-api/h5p-subContentId';
  class Dispatcher {
    constructor() { this.listeners = []; }
    on(type, listener) { this.listeners.push([type, listener]); }
    trigger(event) { this.listeners.slice().forEach(([type, fn]) => type === event.type && fn.call(this, event)); }
  }
  class XAPIEvent {
    constructor() { this.type = 'xAPI'; this.data = { statement: {} }; }
    setScoredResult(raw, max) { this.data.statement.result = { score: { raw, max } }; }
    getVerifiedStatementValue(keys) {
      return keys.reduce((value, key) => (value === null || value[key] === undefined ? null : value[key]), this.data.statement);
    }
    getScore() { return this.getVerifiedStatementValue(['result', 'score', 'raw']); }
    getMaxScore() { return this.getVerifiedStatementValue(['result', 'score', 'max']); }
  }
  class Piece extends Dispatcher {
    constructor(params, id) {
      super();
      this.max = params.max;
      if (!params.inside) return;
      this.heard = [];
      this.inside = window.H5P.newRunnable(params.inside, id, undefined, true, { parent: this });
      this.inside.on('xAPI', (event) => this.heard.push(event.getScore()));
    }
    getMaxScore() { return this.max; }
    report(raw, max, about) {
      const event = new XAPIEvent();
      const id = about === undefined ? this.subContentId : about;
      event.data.statement.object = { definition: { extensions: id ? { [PART]: id } : {} } };
      if (raw !== null) event.setScoredResult(raw, max);
      this.trigger(event);
      return event;
    }
  }
  class Column extends Dispatcher {
    constructor(params, id, data) {
      super();
      const heard = [];
      this.sent = [];
      this.pieces = params.content.map((content, place) => {
        const piece = window.H5P.newRunnable(content, id, undefined, true, { parent: this });
        piece.on('xAPI', (event) => {
          if (event.getScore() === null) return;
          heard[place] = event;
          if (Object.keys(heard).length < params.content.length) return;
          setTimeout(() => this.sent.push(
            heard.reduce((sum, e) => sum + e.getScore(), 0) + '/' + heard.reduce((sum, e) => sum + e.getMaxScore(), 0)));
        });
        return piece;
      });
      this.getCurrentState = () => Object.assign(data.previousState || {}, { instances: [] });
    }
  }
  const classes = { 'H5P.Column': Column, 'H5P.InteractiveBook': Column };
  window.H5P = {
    XAPIEvent,
    externalDispatcher: new Dispatcher(),
    newRunnable(library, id, $attachTo, skipResize, extras) {
      if (library.userDatas) extras.previousState = library.userDatas.state;
      const instance = new (classes[library.library.split(' ')[0]] || Piece)(library.params, id, extras);
      instance.subContentId = library.subContentId;
      (library.params.onAttach || (() => {}))(instance);
      return instance;
    },
  };
`;

/** A piece of the simulated Column: its ID, its own maximum and a piece it makes itself. */
export interface SimulatedPiece {
  readonly id?: string;
  readonly max: number;
  readonly inside?: SimulatedPiece;
}
/** A piece as the tests drive it. */
export interface RunningPiece {
  max: number;
  /** Raises a scored report about the piece, or about `about` (`''`: a statement that names no ID). */
  report(raw: number | null, max?: number, about?: string): { getScore(): number | null };
  on(type: string, listener: (event: unknown) => void): void;
  trigger(event: object): void;
  /** The piece it made itself, and the scores it heard from it. */
  readonly inside?: RunningPiece;
  readonly heard?: readonly unknown[];
}
/** The state a Column gives H5P to save. */
export type ColumnState = Record<string, unknown> & {
  hvliTaskResults?: { version: number; tasks: Record<string, { id: string; raw: number; max: number }> };
};

/** Options of `openColumn`. */
export interface ColumnOptions {
  readonly pieces: readonly SimulatedPiece[];
  /** The learner's saved state. */
  readonly state?: ColumnState;
  /** The activity's version on the page; null for a page that names none. */
  readonly version?: number | null;
  /** The main library; a Column by default. */
  readonly library?: string;
  /** Whether it is the page's own activity (true by default). */
  readonly standalone?: boolean;
  /** The page is H5P's editor. */
  readonly editor?: boolean;
  /** Whether the script runs (true by default). */
  readonly script?: boolean;
  /** Runs when the Column stands but H5P has not said `initialized`. */
  readonly beforeInitialized?: (pieces: RunningPiece[]) => void;
}

/**
 * Opens the activity as H5P Core does.
 * @param options - Its pieces, the saved state and the page.
 * @returns The pieces, what the Column `sent` so far, and the `state` it gives H5P to save (as stored: JSON).
 */
export function openColumn(options: ColumnOptions) {
  const dom = new JSDOM('<!doctype html><html lang="nn"><body></body></html>', {
    url: 'https://interaktiv.hvl.no/h5p/play/x',
    runScripts: 'outside-only',
    virtualConsole: new VirtualConsole(),
  });
  const window = dom.window as unknown as Record<string, unknown>;
  const version = options.version === undefined ? 3 : options.version;
  window.H5PIntegration = {
    ajax: {
      contentUserData: `/h5p/contentUserData/x${version === null ? '' : `?contentVersion=${version}`}`,
    },
  };
  if (options.editor) window.H5PEditor = {};
  dom.window.eval(H5P_STAND_INS);
  if (options.script !== false) dom.window.eval(COLUMN_SCRIPT);
  const h5p = window.H5P as {
    externalDispatcher: { trigger(event: object): void };
    newRunnable(...args: unknown[]): {
      pieces: RunningPiece[];
      sent: string[];
      getCurrentState(): ColumnState;
    };
  };
  const asContent = ({ id, max, inside }: SimulatedPiece): object => ({
    library: 'H5P.Any 1.0',
    subContentId: id,
    params: { max, inside: inside && asContent(inside) },
  });
  const content = options.pieces.map(asContent);
  const userDatas = options.state && { state: structuredClone(options.state) };
  const column = h5p.newRunnable(
    { library: options.library ?? 'H5P.Column 1.22', params: { content }, userDatas },
    'x',
    {},
    true,
    { standalone: options.standalone ?? true },
  );
  options.beforeInitialized?.(column.pieces);
  h5p.externalDispatcher.trigger({ type: 'initialized' });
  return {
    dom,
    pieces: column.pieces,
    /** What the Column sent, once its timers have run. */
    sent: async () => {
      await new Promise((resolve) => dom.window.setTimeout(resolve, 5));
      return [...column.sent];
    },
    state: () => JSON.parse(JSON.stringify(column.getCurrentState())) as ColumnState,
  };
}
