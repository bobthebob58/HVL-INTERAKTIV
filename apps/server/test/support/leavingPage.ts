/**
 * leavingPage — leaves a page as a person does (reload, close, a link, Back) and says whether the browser asked first
 * because of unsaved work.
 *
 * Why: the browser's own question (`beforeunload`, D-248) is no element of the page. Whether it came can only be told by
 *      what happens next: the question, or the address being opened. Both are events, so nothing waits for a fixed time.
 * Spec: UD-006, PROD-003
 * Invariants:
 *   - One way out has one outcome: `asked`, or `left` when the page's address was opened, or its tab closed, without a
 *     question. `left` alone does not prove that the document was replaced: a link within the same document gives it too.
 *     A test that needs to know which looks at the text in the form or at the path afterwards.
 *   - A frame inside the page that opens another address does not count.
 *   - A question is answered: «no» keeps the page, as the person who wants the text back does; `thenLeave` answers yes.
 * Collaborators: playwright-core 1.66.1.
 * Tests: used by apps/server/test/h5p/editorUnsaved*.browser.int.test.ts and apps/server/e2e/unsavedWork.e2e.test.ts
 */
import type { Dialog, Frame, Page } from 'playwright-core';

/**
 * What a way out of the page led to: `asked`, the browser's question came; `left`, no question came before an address was
 * opened in the page (another document, the same one again, or a place within it) or its tab was closed.
 */
export type Outcome = 'asked' | 'left';

/**
 * Leaves the page one way.
 * @param page - The page.
 * @param wayOut - What the person does; it need not wait for the next page.
 * @param thenLeave - Answers the browser's question with yes, and waits until an address is opened or the tab closed.
 * @returns Whether the browser asked.
 * @throws When neither happens within two minutes, or the dialog is not the browser's own question.
 */
export async function leave(page: Page, wayOut: () => Promise<unknown>, thenLeave = false): Promise<Outcome> {
  let onDialog: (dialog: Dialog) => void = () => undefined;
  let onNavigated: (frame: Frame) => void = () => undefined;
  let onClose: () => void = () => undefined;
  let late: NodeJS.Timeout | undefined;
  const left = new Promise<'left'>((resolve) => {
    onNavigated = (frame) => {
      if (frame === page.mainFrame()) resolve('left');
    };
    onClose = () => resolve('left');
  });
  const asked = new Promise<Dialog>((resolve) => (onDialog = resolve));
  const nothing = new Promise<never>((_resolve, reject) => {
    late = setTimeout(() => reject(new Error('no question came, and no address was opened')), 120_000);
  });
  page.on('dialog', onDialog).on('framenavigated', onNavigated).on('close', onClose);
  try {
    // WHY: a click or a reload that the question holds back never ends by itself; the outcome is what counts.
    void wayOut().catch(() => undefined);
    const first = await Promise.race([asked, left, nothing]);
    if (first === 'left') return first;
    if (first.type() !== 'beforeunload') throw new Error(`unexpected dialog: ${first.type()}`);
    if (!thenLeave) await first.dismiss();
    else await Promise.all([first.accept(), Promise.race([left, nothing])]);
    return 'asked';
  } finally {
    clearTimeout(late);
    page.off('dialog', onDialog).off('framenavigated', onNavigated).off('close', onClose);
  }
}

/** Reloads the page from within, as the browser's own button does. */
export const reload = (page: Page) => (): Promise<unknown> => page.evaluate(() => location.reload());

/** Closes the tab, as the person does. */
export const closeTab = (page: Page) => (): Promise<unknown> => page.close({ runBeforeUnload: true });
