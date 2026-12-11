/**
 * pickerRefreshStub — a small server for the browser tests of the picker's list update (D-201): the real picker
 * page with the «Lag ny aktivitet» box, its stylesheets, both scripts and the LTI page policy, and a list route
 * whose answer each test sets.
 *
 * Why: the update script swaps parts of the page in the browser; only a real browser shows what happens to focus,
 *      choices and the status region. The stub renders the region with the same function as the server, so the
 *      tests see the markup the real route sends, without a database or a launch.
 * Spec: LTI-005, UD-013
 * Invariants:
 *   - The page is rendered from `state.page`, the list route from `state.list` (or `state.listBody`, when a test
 *     wants an answer the server would never give); both may change between requests.
 *   - Every list request and every chosen answer is recorded, with the headers the tests check.
 *   - A test that needs an answer to wait holds it (`holdListAnswers`) and releases it after its own step, so no
 *     test depends on how fast the machine is.
 *   - The scripts and the tokens stylesheet are read once, when the stub starts, and sent from memory.
 *   - It listens on loopback only; `closeLoopbackServers` stops it.
 * Collaborators: ../../src/lti/pages/deepLinkPickerPage.ts, ../../src/lti/pages/deepLinkPickerList.ts,
 *   ./loopbackServers.ts.
 * Tests: apps/server/test/lti/pages/deepLinkRefresh.browser.test.ts,
 *   apps/server/test/lti/pages/deepLinkRefreshTriggers.browser.test.ts,
 *   apps/server/test/lti/pages/deepLinkRefreshChoice.browser.test.ts,
 *   apps/server/test/lti/pages/deepLinkRefreshStatus.browser.test.ts,
 *   apps/server/test/lti/pages/deepLinkRefreshEnded.browser.test.ts; `addPickerAssets` also serves
 *   apps/server/test/lti/pages/deepLinkPickerGone.browser.test.ts, which has a stub of its own, and, through
 *   ./pickerPressStub.ts, apps/server/test/lti/pages/deepLinkPickerFirstMoment.browser.test.ts and
 *   apps/server/test/lti/pages/deepLinkPickerEarlyPress.browser.test.ts.
 */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { pageAssetRoutes } from '../../src/http/pages/pageAssetRoutes.js';
import type { PickerActivity } from '../../src/lti/deepLinking/deepLinkActivities.js';
import { ltiPageCsp, setLtiPageHeaders } from '../../src/lti/http/ltiPageHeaders.js';
import { pickerListRegion } from '../../src/lti/pages/deepLinkPickerList.js';
import {
  DEEP_LINK_LIST_PATH,
  DEEP_LINK_MERGE_SCRIPT,
  DEEP_LINK_PICKER_SCRIPT,
  DEEP_LINK_REFRESH_SCRIPT,
  DEEP_LINK_RESPONSE_PATH,
  deepLinkPickerPage,
} from '../../src/lti/pages/deepLinkPickerPage.js';
import { listenOnLoopback } from './loopbackServers.js';

const TOKENS = createRequire(import.meta.url).resolve('@hvl-interaktiv/design-tokens/tokens.css');
const CLIENT = new URL('../../src/lti/pages/client/', import.meta.url);

/**
 * A route that sends one file, read once when the stub starts.
 * WHY: a handler that only sends text read before the stub listened touches no file per request (GitHub's code
 * scanning asks for a rate limit on routes that do).
 */
const sendsFile = (type: string, path: string) => {
  const body = readFileSync(path, 'utf8');
  return (_req: express.Request, res: express.Response) => void res.type(type).send(body);
};
const script = (name: string) => sendsFile('js', fileURLToPath(new URL(name, CLIENT)));

/**
 * Adds the routes of the tokens' stylesheet and the picker's three scripts, each file read once.
 * @param app - A stub's app, before it listens.
 */
export function addPickerAssets(app: express.Express): void {
  app.get('/h5p/theme/tokens.css', sendsFile('css', TOKENS));
  app.get(DEEP_LINK_PICKER_SCRIPT, script('deepLinkPicker.js'));
  app.get(DEEP_LINK_MERGE_SCRIPT, script('deepLinkListMerge.js'));
  app.get(DEEP_LINK_REFRESH_SCRIPT, script('deepLinkRefresh.js'));
}

/** One request the list route received. */
export interface ListRequest {
  readonly authorization: string | undefined;
  readonly cookie: string | undefined;
  readonly url: string;
}

/** What the stub serves, and what it saw. */
export interface PickerStubState {
  /** The activities the page renders. */
  page: PickerActivity[];
  /** The activities the list route renders next. */
  list: PickerActivity[];
  /** An answer of the list route's own, instead of the rendered list. */
  listBody?: { readonly status: number; readonly body: unknown } | undefined;
  /** While set, the list route waits for it before it answers (`holdListAnswers`). */
  listGate: Promise<void> | undefined;
  /** Lets held answers go; a test's clean-up calls it, so no request is left waiting. */
  releaseList: () => void;
  readonly listRequests: ListRequest[];
  /** The bodies the picker posted to the response route. */
  readonly chosen: unknown[];
}

/** A published activity for the stub's lists. */
export const published = (id: string, title: string): PickerActivity => ({
  id,
  title,
  mainLibrary: 'H5P.MultiChoice',
  selectable: true,
});

/** A draft for the stub's lists. */
export const draft = (id: string, title: string): PickerActivity => ({
  ...published(id, title),
  selectable: false,
});

/**
 * Holds the list route's answers until the returned function is called.
 * @param state - The stub's state.
 * @returns The function that lets the held answers go.
 */
export function holdListAnswers(state: PickerStubState): () => void {
  let release: () => void = () => undefined;
  state.listGate = new Promise<void>((resolve) => {
    release = resolve;
  });
  state.releaseList = () => {
    state.listGate = undefined;
    release();
  };
  return state.releaseList;
}

/**
 * Starts the stub.
 * @returns Its origin and its state, which the tests change and read.
 */
export async function startPickerStub(): Promise<{ base: string; state: PickerStubState }> {
  const state: PickerStubState = {
    page: [],
    list: [],
    listGate: undefined,
    releaseList: () => undefined,
    listRequests: [],
    chosen: [],
  };
  const app = express();
  app.use(pageAssetRoutes());
  addPickerAssets(app);
  app.get('/lti/deeplink', (_req, res) => {
    setLtiPageHeaders(res, ltiPageCsp(['https://hvl.instructure.com']));
    const input = { locale: 'nn' as const, activities: state.page, multiple: false, graded: false };
    res.type('html').send(deepLinkPickerPage({ ...input, help: { newTab: true }, create: { joined: true } }));
  });
  app.get(DEEP_LINK_LIST_PATH, async (req, res) => {
    state.listRequests.push({
      authorization: req.get('authorization'),
      cookie: req.get('cookie'),
      url: req.url,
    });
    await state.listGate;
    res.set('Cache-Control', 'no-store');
    if (state.listBody) return void res.status(state.listBody.status).json(state.listBody.body);
    res.json({ html: pickerListRegion({ locale: 'nn', activities: state.list, multiple: false }).value });
  });
  app.post(DEEP_LINK_RESPONSE_PATH, express.json(), (req, res) => {
    state.chosen.push(req.body);
    res.status(500).json({ success: false });
  });
  app.get('/laeringsdesign', (_req, res) => {
    res
      .type('html')
      .send('<!doctype html><html lang="nn"><title>Mønster</title><main><h1>Mønster</h1></main></html>');
  });
  return { base: await listenOnLoopback(app), state };
}
