/**
 * EditTab — the **Rediger** tab of the activity page: the formative-use notice and H5P's editor, framed from Express.
 *
 * Why: authors edit an activity on its own page (PROD-003, D-067). The notice reminds them that H5P scores are
 *      formative (PROD-011). The editor reports each save (`hvli:content-saved`) to the page, which owns the reaction.
 *      An activity made from a pattern has the pattern's guidance beside the editor (PED-012, D-202).
 * Spec: PROD-003, PROD-011, H5P-006, UD-006, PED-012
 * Invariants:
 *   - Shown only to people who may edit (`mayEdit`, ./activityTabs.ts); Express checks again on every editor request.
 *   - The frame has a title that names the activity (WCAG 4.1.2), and tells the page when it has loaded, so a waiting
 *     «Gå til feltet» reaches it.
 * Collaborators: ./activityTab.ts, ./activityTabs.ts, ../../../components/H5pFrame.tsx,
 *   ../../../components/FormativeUseNotice.tsx, ../../../config/paths.ts, ../patternGuide/EditorWithPatternGuide.tsx,
 *   ../patternGuide/useActivityPatternId.ts.
 * Tests: apps/web/test/features/ActivityView.test.tsx, apps/web/test/features/PatternGuideWiring.test.tsx
 */
'use client';

import { H5pFrame } from '../../../components/H5pFrame';
import { FormativeUseNotice } from '../../../components/FormativeUseNotice';
import { editorPath } from '../../../config/paths';
import { useLocale } from '../../../i18n/LocaleContext';
import { t } from '../../../i18n/translate';
import { EditorWithPatternGuide } from '../patternGuide/EditorWithPatternGuide';
import { useActivityPatternId } from '../patternGuide/useActivityPatternId';
import type { ActivityTabProps } from './activityTab';

/** The **Rediger** tab's `id`. */
export const EDIT_TAB_ID = 'edit';

/**
 * The editor panel.
 * @param props - The activity and the frames.
 * @returns The formative-use notice and the titled editor frame.
 */
export function EditTab({ detail, frames }: ActivityTabProps) {
  const locale = useLocale();
  const patternId = useActivityPatternId(detail);
  return (
    <>
      <FormativeUseNotice />
      <EditorWithPatternGuide patternId={patternId}>
        <H5pFrame
          editor
          src={editorPath(detail.id)}
          title={t('activity.editFrame', locale, { title: detail.title })}
          frameRef={frames.editorRef}
          onLoad={frames.onEditorLoad}
        />
      </EditorWithPatternGuide>
    </>
  );
}
