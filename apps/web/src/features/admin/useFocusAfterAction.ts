/**
 * useFocusAfterAction — on the admin page, gives the keyboard focus a place again when an action's fresh list has
 * removed the button that held it.
 *
 * Why: after an archive «Arkiver» leaves the row, after a restore «Hent fram att» does, a hand-over can take the row
 *      out of a search, and on the last page «Neste side» is gone. The focus then fell to the top of the document,
 *      and a keyboard or screen-reader user had to find the table again (WCAG 2.4.3, UD-006, D-190).
 * Spec: UD-006, PROD-017
 * Invariants:
 *   - Acts only when a fresh list has arrived after `after()` was called, and only if the focus is then on nothing
 *     (the document's body): a button that is still there keeps it.
 *   - The focus goes to the first button of the named row when that row is listed, else to the table's caption, else
 *     (no table) to the first element in the region marked `tabindex="-1"`: the line that says nothing matches, or
 *     that the list could not be fetched. None of these enters the tab order.
 *   - The list on screen has had its effect before its buttons can be pressed, so it never uses up a request made
 *     from it. A list from an earlier fetch that arrives before the action's own fetch has started still can: if a
 *     later list then removes the button, the focus is lost.
 * Collaborators: ./AdminWorkspace.tsx, ./AdminContentTable.tsx (rows carry `data-content-id`; the caption is
 *   focusable), ../insight/ScrollTable.tsx.
 * Tests: apps/web/test/features/AdminFocus.test.tsx
 */
'use client';

import { useLayoutEffect, useRef, type RefObject } from 'react';

/** The attribute each table row names its activity by. */
export const ROW_ID_ATTRIBUTE = 'data-content-id';

/**
 * Keeps the focus with the work after an action.
 * @param listed - The list as last fetched; a new value means a fresh list has been shown.
 * @returns `region`, the ref of the element around the table, and `after`, to call when an action is done: with the
 *   activity's ID, or with nothing for a move between pages.
 */
export function useFocusAfterAction(listed: unknown): {
  readonly region: RefObject<HTMLDivElement | null>;
  readonly after: (rowId?: string) => void;
} {
  const region = useRef<HTMLDivElement>(null);
  const pending = useRef<{ rowId?: string }>(undefined);
  // WHY: a layout effect runs inside the commit that shows the list. A passive effect (useEffect) runs in a later
  // task, and a button pressed in between would have its request used up by the list already on screen: the focus
  // would stay on the body.
  useLayoutEffect(() => {
    const wanted = pending.current;
    const around = region.current;
    if (!wanted || !around) return;
    pending.current = undefined;
    // A11Y: only a focus that was lost is moved; a pressed button that is still on the page keeps it.
    if (document.activeElement && document.activeElement !== document.body) return;
    const row = [...around.querySelectorAll(`tr[${ROW_ID_ATTRIBUTE}]`)].find(
      (candidate) => candidate.getAttribute(ROW_ID_ATTRIBUTE) === wanted.rowId,
    );
    const target = row?.querySelector('button') ?? around.querySelector('caption, [tabindex="-1"]');
    if (target instanceof HTMLElement) target.focus();
  }, [listed]);
  return { region, after: (rowId) => void (pending.current = { rowId }) };
}
