/**
 * ScrollTable — the visible data table of an insight chart: a `<table>` with a `<caption>`, in a named region that
 * scrolls sideways on a narrow screen and can be reached with the keyboard to scroll it.
 *
 * Why: INS-008 gives every chart a visible data table alternative; a table of several columns does not fit 320 px,
 *      so it scrolls inside its own region rather than widening the page (WCAG 1.4.10), and the region takes focus so
 *      keyboard users can scroll it (WCAG 2.1.1), as the planner's table does (../planner/PlannerTable.tsx). A table
 *      of two columns fits a phone when its texts may wrap, so it can ask not to be held wide (`fit`).
 * Spec: INS-008, UD-008, UD-006
 * Invariants:
 *   - A11Y: the region is named by the table's caption (`aria-labelledby`, so a `lang` span in it is kept);
 *     header cells use `scope` (the callers' `HEAD_CELL` and `ROW_HEAD_CELL`), so each value is read with its row
 *     and column.
 *   - Borders and the header band come from the tokens (D-017).
 *   - A11Y: when the table scrolls sideways, its caption and each row's header cell stay in view (D-175).
 * Collaborators: ../../components/scrollTableClasses.ts, ./ItemDifficultySection.tsx, ./ChoiceQuestion.tsx, ./GapQuestion.tsx,
 *   ./VideoEngagementSection.tsx, ./BranchingSection.tsx.
 * Tests: apps/web/test/features/insight/InsightCharts.test.tsx,
 *   apps/web/test/features/insight/InsightBranching.test.tsx, apps/server/a11y/stickyTableColumn.a11y.test.ts
 */
'use client';

import { useId, type ReactNode } from 'react';
import { CAPTION_TEXT, SCROLL_REGION, SCROLL_TABLE } from '../../components/scrollTableClasses';

export { CORNER_CELL, DATA_CELL, HEAD_CELL, ROW_HEAD_CELL } from '../../components/scrollTableClasses';

/**
 * A captioned table in a scrolling region.
 * @param props - The caption (text, or a sentence whose quoted part carries the activity's language), the table's
 *   head and body, `fit` for a table of two columns, which then is as wide as its place allows and no wider, and
 *   `focusableCaption` for a table whose caption takes the focus from code after its rows change (never by Tab).
 * @returns The region with the table.
 */
export function ScrollTable({
  caption,
  children,
  fit = false,
  focusableCaption = false,
}: {
  readonly caption: ReactNode;
  readonly children: ReactNode;
  readonly fit?: boolean;
  readonly focusableCaption?: boolean;
}) {
  const captionId = useId();
  return (
    // WHY: `relative` makes the region the containing block of visually hidden texts in its cells, so it clips them.
    <div role="region" aria-labelledby={captionId} tabIndex={0} className={`${SCROLL_REGION} mb-4`}>
      <table className={`${fit ? 'w-full max-w-xl' : 'min-w-xl'} ${SCROLL_TABLE}`}>
        <caption
          id={captionId}
          className="mb-2 text-left font-bold"
          {...(focusableCaption ? { tabIndex: -1 } : {})}
        >
          <span className={CAPTION_TEXT}>{caption}</span>
        </caption>
        {children}
      </table>
    </div>
  );
}
