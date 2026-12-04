/**
 * useActivityPatternId — the pattern the activity on the portal's activity page was made from.
 *
 * Why: «Rediger» shows the pattern's guidance (PED-012, D-202). In the portal the pattern is part of the activity's
 *      learning design, which only people who may edit the activity can read (`GET /api/content/:id/learning-design`);
 *      in Canvas the launch names it instead (../../lti/LtiPlayView.tsx).
 * Spec: PED-012, PED-030
 * Invariants:
 *   - Read once per activity: the pattern is set when the activity is made and never changes (read only, D-087).
 *   - No request for someone who may not edit; unknown, unreadable or absent is `undefined`, never a guess.
 *   - An answer for another activity, or one that arrives after the tab is gone, is dropped.
 * Collaborators: ../../../api/learningDesignApi.ts, ../tabs/EditTab.tsx.
 * Tests: apps/web/test/features/PatternGuideWiring.test.tsx
 */
'use client';

import type { ContentDetail } from '@hvl-interaktiv/api-contract';
import { useEffect, useState } from 'react';
import { useApiAuth } from '../../../api/ApiAuthContext';
import { getLearningDesign } from '../../../api/learningDesignApi';

/**
 * The activity's pattern.
 * @param detail - The activity as the page loaded it.
 * @returns The pattern's ID, or `undefined` while it is unknown, unset or not this person's to read.
 */
export function useActivityPatternId(detail: ContentDetail): string | undefined {
  const auth = useApiAuth();
  const { id, mayEdit } = detail;
  const [read, setRead] = useState<{ readonly id: string; readonly patternId?: string }>();
  useEffect(() => {
    if (!mayEdit) return undefined;
    let active = true;
    void getLearningDesign(id, auth).then((result) => {
      if (active) setRead({ id, patternId: result.ok ? result.data.patternId : undefined });
    });
    return () => {
      active = false;
    };
  }, [id, mayEdit, auth]);
  return mayEdit && read?.id === id ? read.patternId : undefined;
}
