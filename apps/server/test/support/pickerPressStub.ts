/**
 * pickerPressStub — a small server for the browser tests that press the picker's controls before the page has
 * finished arriving (D-218): the real picker page with the formative-use notice and the «Lag ny aktivitet» box, its
 * stylesheets, its three scripts, and stub routes for the list, the choice and the notice, with every request
 * recorded.
 *
 * Why: a teacher can press a control as soon as it shows, while the rest of the page is still on its way. Two
 *      test files press that early, one with the scripts held back and one with the page sent in two pieces; one
 *      stub keeps their server alike.
 * Spec: LTI-005, LTI-003, PROD-011
 * Invariants:
 *   - Every request is recorded with its method, path and Authorization header, before any route answers it.
 *   - The choice is refused (500), so the picker shows its summary once it has the answer; the notice is stored
 *     (204); the list route renders the page's own list.
 *   - `holdPage` makes the next page answers stop after the form's closing tag; the rest is sent when the returned
 *     function is called. `holdList` holds the list route's answers the same way. `reset` lets everything held go
 *     and forgets the requests, so no test leaves a request waiting.
 *   - It listens on loopback only; `closeLoopbackServers` stops it.
 * Collaborators: ../../src/lti/pages/deepLinkPickerPage.ts, ./pickerRefreshStub.ts (the scripts and stylesheet),
 *   ./loopbackServers.ts.
 * Tests: apps/server/test/lti/pages/deepLinkPickerFirstMoment.browser.test.ts,
 *   apps/server/test/lti/pages/deepLinkPickerEarlyPress.browser.test.ts
 */
import express from 'express';
import { pageAssetRoutes } from '../../src/http/pages/pageAssetRoutes.js';
import { ltiPageCsp, setLtiPageHeaders } from '../../src/lti/http/ltiPageHeaders.js';
import { pickerListRegion } from '../../src/lti/pages/deepLinkPickerList.js';
import {
  DEEP_LINK_LIST_PATH,
  DEEP_LINK_RESPONSE_PATH,
  deepLinkPickerPage,
} from '../../src/lti/pages/deepLinkPickerPage.js';
import { listenOnLoopback } from './loopbackServers.js';
import { addPickerAssets, published } from './pickerRefreshStub.js';

const ACTIVITIES = [published('a1', 'Brøkar')];

/** One request the stub received: its method, path and Authorization header. */
export interface SeenRequest {
  readonly method: string;
  readonly path: string;
  readonly authorization: string | undefined;
}

/** The running stub. */
export interface PickerPressStub {
  readonly base: string;
  /** The requests received with `method` to `path`. */
  of(method: string, path: string): SeenRequest[];
  /** Holds the rest of the next page answers after `</form>`; the returned function sends it. */
  holdPage(): () => void;
  /** Holds the list route's answers; the returned function lets them go. */
  holdList(): () => void;
  /** Lets everything held go and forgets the requests (a test's clean-up). */
  reset(): void;
}

/** A gate that holds until it is opened; opening it again does nothing. */
const gate = (): { wait: Promise<void>; open: () => void } => {
  let open: () => void = () => undefined;
  const wait = new Promise<void>((resolve) => {
    open = resolve;
  });
  return { wait, open };
};

/**
 * Starts the stub.
 * @returns The running stub.
 */
export async function startPickerPressStub(): Promise<PickerPressStub> {
  const seen: SeenRequest[] = [];
  let page: ReturnType<typeof gate> | undefined;
  let list: ReturnType<typeof gate> | undefined;
  const app = express();
  app.use((req, _res, next) => {
    seen.push({ method: req.method, path: req.path, authorization: req.get('authorization') });
    next();
  });
  app.use(pageAssetRoutes());
  addPickerAssets(app);
  app.get('/lti/deeplink', async (_req, res) => {
    setLtiPageHeaders(res, ltiPageCsp(['https://hvl.instructure.com']));
    const input = { locale: 'nn' as const, activities: ACTIVITIES, multiple: false, graded: false };
    const extra = { help: { newTab: true }, create: { joined: true }, noticeVersion: 3 };
    const html = deepLinkPickerPage({ ...input, ...extra });
    if (!page) return void res.type('html').send(html);
    const cut = html.indexOf('</form>') + '</form>'.length;
    res.type('html').write(html.slice(0, cut));
    await page.wait;
    res.end(html.slice(cut));
  });
  app.get(DEEP_LINK_LIST_PATH, async (_req, res) => {
    await list?.wait;
    res.json({ html: pickerListRegion({ locale: 'nn', activities: ACTIVITIES, multiple: false }).value });
  });
  app.post(DEEP_LINK_RESPONSE_PATH, (_req, res) => void res.status(500).json({ success: false }));
  app.put('/api/me/notices/formative-use', (_req, res) => void res.status(204).end());
  app.get('/laeringsdesign', (_req, res) => void res.type('html').send('<!doctype html><title>x</title>'));
  const base = await listenOnLoopback(app);
  return {
    base,
    of: (method, path) => seen.filter((s) => s.method === method && s.path === path),
    holdPage: () => (page = gate()).open,
    holdList: () => (list = gate()).open,
    reset: () => {
      page?.open();
      list?.open();
      page = list = undefined;
      seen.length = 0;
    },
  };
}
