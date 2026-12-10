/**
 * canvasReturnFlag — remembers, for one browser tab, that the teacher opened it from the Canvas picker's «Lag ny
 * aktivitet», so every page in that tab can say how to get back to Canvas.
 *
 * Why: the picker's link opens the portal at `?kjelde=canvas` (D-201); the next page the teacher opens has no such
 *      address, so the tab keeps a marker in its own short-lived memory (`sessionStorage`).
 * Spec: PROD-001, LTI-005, DATA-006
 * Invariants:
 *   - PRIVACY: one fixed value under one fixed name: nothing about the person or the activity. The browser deletes it
 *     when the tab closes; a tab the browser duplicates or restores starts with a copy, and no other tab or site sees
 *     it. The privacy page says so (`privacy.staff5`).
 *   - The only file of the web app that uses browser memory; a lint rule refuses it everywhere else
 *     (eslint.config.mjs), so the privacy papers' list of browser storage stays complete.
 *   - A browser that refuses the memory throws on any use of it; the address alone then decides, and nothing fails.
 *     The line keeps itself while the page frame stays (./CanvasReturnLine.tsx), until the next full page load.
 * Collaborators: ./CanvasReturnLine.tsx, apps/server/src/lti/pages/deepLinkCreateBox.ts (the link that sets it).
 * Tests: apps/web/test/features/canvasReturn.test.tsx, apps/server/test/lint/webStorage.test.ts,
 *   apps/web/test/features/privacyNoticeTabMemory.test.ts
 */

/** The name the marker is kept under in the tab's memory. */
export const CANVAS_RETURN_KEY = 'hvli-fra-canvas';
/** The address parameter, and its value, that the Canvas picker's link adds. */
export const CANVAS_SOURCE_PARAM = 'kjelde';
const CANVAS_SOURCE = 'canvas';
const MARKED = '1';

/**
 * Tells whether this tab came from the Canvas picker, and remembers it when the address says so.
 * @param search - The page address's query, e.g. `window.location.search`.
 * @returns True when the address or the tab's memory says the tab came from Canvas.
 */
export function readCanvasReturn(search: string): boolean {
  const fromAddress = new URLSearchParams(search).get(CANVAS_SOURCE_PARAM) === CANVAS_SOURCE;
  try {
    if (fromAddress) window.sessionStorage.setItem(CANVAS_RETURN_KEY, MARKED);
    else return window.sessionStorage.getItem(CANVAS_RETURN_KEY) === MARKED;
  } catch {
    // WHY: site data blocked; the address alone decides (see the module's invariants).
  }
  return fromAddress;
}
