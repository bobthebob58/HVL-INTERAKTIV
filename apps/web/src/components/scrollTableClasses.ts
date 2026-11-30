/**
 * scrollTableClasses — the classes of a data table that scrolls sideways in its own region on a narrow screen: the
 * region, the table, the caption's text and the three kinds of cell, shared by the insight tables and the planner.
 *
 * Why: on a phone a wide table scrolls inside its region (WCAG 1.4.10); without help its caption and its first column
 *      scroll away, and the reader no longer knows which table or which row a value belongs to. The caption's text and
 *      each row's header cell stay at the region's left edge (`position: sticky`), as the Modern Web Guidance's
 *      responsive-table guide does it (D-175).
 * Spec: UD-008, INS-008, PED-031
 * Invariants:
 *   - The row headers and the column header above them (`CORNER_CELL`) stay at the region's left edge; a column before
 *     them (a number, a time) scrolls under them like the rest.
 *   - Borders are separate, each cell drawing its right and bottom line and the first of a row its left one, so a
 *     sticky cell keeps its lines while the others scroll under it; the table draws the top line.
 *   - A sticky cell has an opaque background from the tokens (the band for column headers, the surface for row
 *     headers), so nothing that scrolls under it shows through; under forced colours the browser paints it Canvas.
 *   - The caption's text is at most the region's width (`100cqi` of the region, a query container), so it wraps
 *     in view.
 *   - In a region narrower than 40rem the sticky column is 40 % of it, and focus scrolls a control at least that far
 *     from the region's left edge (`scroll-padding-inline-start`), so the sticky column never hides a focused control
 *     (WCAG 2.4.11) and leaves room for the columns that scroll.
 * Collaborators: ../features/insight/ScrollTable.tsx, ../features/planner/PlannerTable.tsx,
 *   ../features/studio/PhaseMatrix.tsx.
 * Tests: apps/server/a11y/stickyTableColumn.a11y.test.ts
 */

/** The region a wide table scrolls in: the query container its caption and its sticky column are measured against.
 * On a narrow screen a control that gets focus is scrolled clear of the sticky column (WCAG 2.4.11). */
export const SCROLL_REGION = 'relative @container overflow-x-auto max-[42rem]:scroll-ps-[40%]';
/** A scrolling table: separate borders, so that a sticky cell carries its own, on the surface colour (D-175). */
export const SCROLL_TABLE =
  'border-separate border-spacing-0 border-t border-hvl-ink-muted bg-hvl-surface text-left';
/** The caption's text: it stays at the region's left edge and wraps at the region's width while the table scrolls. */
export const CAPTION_TEXT = 'sticky start-0 inline-block max-w-[100cqi]';
/** Each cell draws its right and bottom line, and the first of a row its left one: a sticky cell keeps its lines. */
export const CELL_LINES = 'border-r border-b first:border-l border-hvl-ink-muted';
/** The sticky column: at the region's left edge, and in a narrow region 40 % of it, the room the focus scroll leaves. */
export const STICKY_COLUMN = 'sticky start-0 z-[1] @max-[40rem]:w-[40cqi]';
/** The classes of a column header cell (`<th scope="col">`). */
export const HEAD_CELL = `${CELL_LINES} bg-hvl-band p-2 align-bottom`;
/** The classes of the column header above the row headers: it stays put with them (D-175). */
export const CORNER_CELL = `${HEAD_CELL} ${STICKY_COLUMN}`;
/** The classes of a row header cell (`<th scope="row">`): it stays in view when the table scrolls sideways (D-175). */
export const ROW_HEAD_CELL = `${CELL_LINES} ${STICKY_COLUMN} bg-hvl-surface p-2 align-top font-normal`;
/** The classes of a data cell. */
export const DATA_CELL = `${CELL_LINES} p-2 align-top`;
