/**
 * openNextPage — opens another page from a page with an editor, and says when the author has stayed on this one.
 *
 * Why: the page says that it opens the next activity. When the author has typed meanwhile, the browser asks about the
 *      unsaved work (apps/server/src/h5p/render/client/editorUnsaved.js, D-248), and the author may choose to stay. No
 *      browser tells a page so, and the text that something is being opened would then stand there untrue.
 * Spec: UD-006, PROD-003, PROD-007, PROD-013
 * Invariants:
 *   - `stayed` runs only when this page is still there after {@link STAYED_AFTER_MS}. The browser's question stops the
 *     page's clock, so the time the author takes to answer does not count.
 * Collaborators: ./ActivityView.tsx, ./NewActivityView.tsx, ../sharing/DuplicateButton.tsx.
 * Tests: apps/web/test/features/openNextPage.test.tsx
 */

/**
 * How long the page waits for the next one. WHY: an opened page normally replaces this one within this time. When it takes
 * longer, the text about it is taken back while it is still on its way.
 */
export const STAYED_AFTER_MS = 10_000;

/**
 * Opens the next page.
 * @param path - Its address.
 * @param navigate - How the address is opened.
 * @param stayed - Takes back what the page says about opening it, and nothing that it has said since.
 */
export function openNextPage(path: string, navigate: (path: string) => void, stayed: () => void): void {
  navigate(path);
  setTimeout(stayed, STAYED_AFTER_MS);
}
