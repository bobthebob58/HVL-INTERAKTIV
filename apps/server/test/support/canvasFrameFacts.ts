/**
 * canvasFrameFacts — what each frame of a mock Canvas page shows at the moment a flow fails: its place, whether it
 * is still attached, how far its document loaded, whether it counts itself as visible and focused, its first
 * heading, the mock Canvas's error text, the start of its text, and the subjects the mock platform's storage frame
 * handled; and, beside it, the browser's own list of pages and frames.
 *
 * Why: a wait for the first page inside the mock Canvas's frame (`#tool_content`) can time out with nothing to say
 *      where the launch stopped: on the platform's own error page, in a frame that never finished loading, in one
 *      that crashed, or before the storage frame was asked anything. These facts name the page each frame is on
 *      (D-214). They go into test output that CI keeps, so no ltik, JWT, query string or storage key is reported.
 *      The driver's record of a frame can stand still while the browser has moved on: the frame then reports an
 *      earlier address and cannot be read, although the page is drawn. The browser's own list shows where the
 *      frame really is, which tells such a failure from a page that did not load. A page that acts when its tab
 *      comes back (the picker's list update) learns that from the browser's visibility and focus, so both are read.
 * Spec: NFR-004, DATA-009
 * Invariants:
 *   - Addresses are host and path only, through `redactTokens`; headings and text pass `redactTokens` before they
 *     are cut, so a cut never leaves part of a token.
 *   - The storage log is read as subject and origin; its keys never leave the frame.
 *   - Every read of a frame gives up after {@link READ_TIMEOUT_MS}, so a hung frame cannot hang the record; a frame
 *     that cannot be read reports the error's first line as its `readyState`.
 *   - The browser's list is read over the DevTools protocol, which names a frame only when it runs in a process
 *     of its own, as a frame on another site does; an unreadable list is reported as its reason, never thrown.
 * Collaborators: ./flowRecorder.ts (`redactTokens`), tools/mock-platform/platformStorageFrame.mjs (the storage log),
 *   tools/mock-platform/canvasPages.mjs (`#tool_content`, `#mock-error`).
 * Tests: apps/server/test/support/canvasFrameFacts.browser.test.ts; used by apps/server/e2e/pickerCreateNew.e2e.test.ts,
 *   apps/server/e2e/archiveInCanvas.e2e.test.ts, apps/server/e2e/ltiEditor.e2e.test.ts and
 *   apps/server/e2e/ltiIframe.e2e.test.ts.
 */
import type { Frame, Page } from 'playwright-core';
import { redactTokens } from './flowRecorder.js';

/** How long one frame's read may take before it is given up. */
export const READ_TIMEOUT_MS = 1_500;

/** What one frame shows. */
export interface FrameFacts {
  /** The frame's name (`tool_content`, `post_message_forwarding`), or empty for the top page. */
  readonly name: string;
  /** Host and path of the frame's address, without the query, redacted. */
  readonly address: string;
  readonly detached: boolean;
  /** `document.readyState`, or why the frame could not be read. */
  readonly readyState?: string;
  /** `document.visibilityState`: whether the frame counts its tab as shown. */
  readonly visibility?: string;
  /** `document.hasFocus()`: whether the frame counts itself as the one the keyboard is in. */
  readonly focused?: boolean;
  /** The first `h1`'s text, redacted. */
  readonly h1?: string | null;
  /** The mock Canvas's `#mock-error` text, redacted. */
  readonly mockError?: string | null;
  /** The first 300 characters of the body's text, redacted. */
  readonly text?: string;
  /** The storage frame's handled messages, as subject and origin. */
  readonly storage?: readonly { subject: string; origin: string }[] | null;
}

/** What the page script returns; the text is cut only after redaction. */
interface Read {
  readyState: string;
  visibility: string;
  focused: boolean;
  h1: string | null;
  mockError: string | null;
  text: string;
  storage: { subject: string; origin: string }[] | null;
}

/**
 * Host and path of a frame's address, redacted; for one that is not `http(s)`, the address up to its query.
 * @param url - The frame's `url()`.
 * @returns `<host><path>`, with no query string and no token.
 * @spec DATA-009
 */
export function frameAddress(url: string): string {
  if (!/^https?:/.test(url)) return redactTokens(url.split(/[?#,]/)[0]!.slice(0, 40));
  const parsed = new URL(url);
  return redactTokens(`${parsed.host}${parsed.pathname}`);
}

/** `promise`, or a rejection after `ms`. */
function within<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  const late = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`no answer within ${ms} ms`)), ms);
  });
  return Promise.race([promise, late]).finally(() => clearTimeout(timer));
}

/** Reads one frame; never throws. */
async function frameFacts(frame: Frame): Promise<FrameFacts> {
  const place = { name: frame.name(), address: frameAddress(frame.url()) };
  if (frame.isDetached()) return { ...place, detached: true };
  const read = frame.evaluate((): Read => {
    const textOf = (selector: string) => document.querySelector(selector)?.textContent?.trim() ?? null;
    const log = (window as { mockPlatformStorage?: { log: { subject: string; origin: string }[] } })
      .mockPlatformStorage?.log;
    return {
      readyState: document.readyState,
      visibility: document.visibilityState,
      focused: document.hasFocus(),
      h1: textOf('h1'),
      mockError: textOf('#mock-error'),
      // WHY: enough text that a token starting in the first 300 characters is whole when it is redacted.
      text: (document.body?.innerText ?? '').slice(0, 20_000),
      storage: log ? log.map((entry) => ({ subject: entry.subject, origin: entry.origin })) : null,
    };
  });
  try {
    const seen = await within(read, READ_TIMEOUT_MS);
    const clean = (text: string | null) => (text === null ? null : redactTokens(text).slice(0, 200));
    return {
      ...place,
      detached: false,
      readyState: seen.readyState,
      visibility: seen.visibility,
      focused: seen.focused,
      h1: clean(seen.h1),
      mockError: clean(seen.mockError),
      text: redactTokens(seen.text).slice(0, 300),
      storage: seen.storage,
    };
  } catch (error) {
    read.catch(() => undefined);
    const reason = error instanceof Error ? error.message : String(error);
    return { ...place, detached: frame.isDetached(), readyState: redactTokens(reason.split('\n')[0] ?? '') };
  }
}

/**
 * Reads what each frame of `page` shows, the top page first.
 * @param page - The mock Canvas page (or any page) of a flow.
 * @returns One entry per frame.
 * @spec NFR-004
 */
export function canvasFrameFacts(page: Page): Promise<FrameFacts[]> {
  return Promise.all(page.frames().map(frameFacts));
}

/** A page, or a frame on another site, as the browser itself lists it. */
export interface BrowserTarget {
  /** `page` or `iframe`. */
  readonly type: string;
  /** Host and path of its address, without the query, redacted. */
  readonly address: string;
}

/**
 * Reads the browser's own list of pages and of frames that run in a process of their own, beside what the driver
 * holds in {@link canvasFrameFacts}. WHY: when the tool's frame is listed here at the page it was sent to while
 * the driver reports an earlier address and no answer, the driver lost the frame and the page is not at fault.
 * @param page - Any page of the browser context to list.
 * @returns The targets of type `page` and `iframe`, or the reason the list could not be read.
 * @spec NFR-004
 * @spec DATA-009
 */
export async function browserTargets(page: Page): Promise<BrowserTarget[] | string> {
  try {
    const session = await within(page.context().newCDPSession(page), READ_TIMEOUT_MS);
    try {
      const listed = await within(session.send('Target.getTargets'), READ_TIMEOUT_MS);
      return listed.targetInfos
        .filter((target) => target.type === 'page' || target.type === 'iframe')
        .map((target) => ({ type: target.type, address: frameAddress(target.url) }));
    } finally {
      void session.detach().catch(() => undefined);
    }
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    return redactTokens(reason.split('\n')[0] ?? '');
  }
}
