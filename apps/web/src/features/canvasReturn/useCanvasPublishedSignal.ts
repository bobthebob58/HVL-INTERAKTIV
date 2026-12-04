/**
 * useCanvasPublishedSignal — tells the page frame when the activity open on the page has just been published.
 *
 * Why: the line for a tab that came from Canvas (./CanvasReturnLine.tsx) sits in the frame every portal page shares,
 *      far from the activity page that knows about the publish; a window event joins them without a shared store
 *      (D-201).
 * Spec: PROD-001, LTI-005
 * Invariants:
 *   - Signals only when the activity changes from a draft to published while it is open, once per change: an activity
 *     that was published when the page opened is no news, and a status that is not known yet (loading) is skipped.
 * Collaborators: ../activity/ActivityView.tsx (calls it), ./CanvasReturnLine.tsx (listens).
 * Tests: apps/web/test/features/canvasReturn.test.tsx
 */
'use client';

import { useEffect, useRef } from 'react';

/** The window event sent when the open activity has just been published. */
export const CANVAS_PUBLISHED_EVENT = 'hvli:canvas-published';

/**
 * Sends `CANVAS_PUBLISHED_EVENT` when `status` turns from a draft to published.
 * @param status - The open activity's status, or undefined while it is not known.
 */
export function useCanvasPublishedSignal(status: string | undefined): void {
  const known = useRef<string>(undefined);
  useEffect(() => {
    if (status === undefined) return;
    const was = known.current;
    known.current = status;
    if (was !== undefined && was !== 'published' && status === 'published') {
      window.dispatchEvent(new Event(CANVAS_PUBLISHED_EVENT));
    }
  }, [status]);
}
