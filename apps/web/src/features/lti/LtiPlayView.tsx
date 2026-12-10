/**
 * LtiPlayView — the Canvas page's content: the activity's title and the tabs **Spel** and, for those who may edit,
 * **Rediger** with the formative-use notice, **Innsikt** (this course's aggregated results) and **Poeng til Canvas**
 * (the scores sent to this course's gradebook).
 *
 * Why: LTI-006 gives learners the player and authors the player plus **Rediger** (D-062, D-067). The ltik arrives in
 *      the address bar once (D-069): the page reads it, keeps it in memory only, removes it from the address bar at
 *      once, and passes it to the framed H5P pages in their query and to the API as `Authorization: Bearer`.
 * Spec: LTI-006, LTI-003, PROD-011, UD-010, PROD-013, PED-032, LTI-012, PROD-010, PED-012
 * Invariants:
 *   - The ltik is never written to storage, a cookie or a log; it is read from the address bar exactly once.
 *   - Without an ltik the page says to open the activity again from Canvas.
 *   - After a save in the editor the player reloads, so the author sees the change.
 *   - While the editor's save choice is open, the page's own controls are inert (PROD-013, D-093); Canvas offers no
 *     copy, so no copy is opened here (D-098).
 *   - The title carries the activity's own language when it differs from the page's (WCAG 3.1.2, UD-010); so do the
 *     activity's texts on the Innsikt tab.
 *   - Before the player, the **Spel** tab shows the estimated time and the purpose from the launch (PED-032), which
 *     Express read after the View check (D-087); the purpose carries the activity's language.
 *   - PEDAGOGY: a learner reads under the player that the points are for learning as they go, not for an exam, and that
 *     they can carry on later (D-183; formative only, CLAUDE.md §1). It promises nothing about Canvas's gradebook,
 *     where a graded assignment does show the points (LTI-012). Those who may edit do not get the note; a course's
 *     teacher who may not edit does (the launch tells only `mayEdit`), and the words hold for them too.
 *   - **Rediger** has the pattern's guidance beside the editor when the launch names a pattern (PED-012, D-202).
 * Collaborators: ../../lti/launchHeader.ts (the launch facts), ./LtiChrome.tsx, ../../components/Tabs.tsx,
 *   ../../messaging/useEditorSaveChoice.ts, ../../components/LearnerInfo.tsx,
 *   ../../components/H5pFrame.tsx, ../../components/FormativeUseNotice.tsx, ../../api/ApiAuthContext.tsx,
 *   ../gradeSync/GradeSyncPanel.tsx, ../insight/InsightPanel.tsx, ../activity/patternGuide/EditorWithPatternGuide.tsx.
 * Tests: apps/web/test/features/LtiPlayView.test.tsx, apps/web/test/features/learnerInfoViews.test.tsx,
 *   apps/web/test/features/LearnerPracticeNote.test.tsx, apps/web/test/features/PatternGuideWiring.test.tsx
 */
'use client';

import { useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { ApiAuthProvider } from '../../api/ApiAuthContext';
import type { ApiAuth } from '../../api/apiRequest';
import { H5pFrame } from '../../components/H5pFrame';
import { LearnerInfo } from '../../components/LearnerInfo';
import { ltiFramePath } from '../../config/paths';
import { FormativeUseNotice } from '../../components/FormativeUseNotice';
import { Tabs, type TabItem } from '../../components/Tabs';
import { useLocale } from '../../i18n/LocaleContext';
import { partLanguage } from '../../i18n/partLanguage';
import { t } from '../../i18n/translate';
import type { AppLaunch } from '../../lti/launchHeader';
import { useEditorSaved } from '../../messaging/useEditorSaved';
import { useEditorSaveChoice } from '../../messaging/useEditorSaveChoice';
import { EditorWithPatternGuide } from '../activity/patternGuide/EditorWithPatternGuide';
import { GradeSyncPanel } from '../gradeSync/GradeSyncPanel';
import { InsightPanel } from '../insight/InsightPanel';
import { takeLtik } from './ltikFromAddress';

const noSubscription = () => () => undefined;

/** The tabs' identifiers. */
const PLAY_TAB = 'play';
const EDIT_TAB = 'edit';
const GRADE_SYNC_TAB = 'grade-sync';
const INSIGHT_TAB = 'insight';

/**
 * The message for a page opened without a launch.
 * @returns The heading and the explanation.
 */
export function NoLaunch() {
  const locale = useLocale();
  return (
    <>
      <h1>{t('lti.noLaunchTitle', locale)}</h1>
      <p>{t('lti.noLaunchBody', locale)}</p>
    </>
  );
}

/**
 * The Canvas page's content.
 * @param props - The launch Express resolved.
 * @returns The tabs, or the reopen message without an ltik.
 */
export function LtiPlayView({ launch }: { readonly launch: AppLaunch }) {
  const locale = useLocale();
  // SECURITY: LTI-003: the ltik is taken from the address bar once and kept in memory only (./ltikFromAddress.ts).
  const ltik = useSyncExternalStore(noSubscription, takeLtik, () => undefined);
  const auth = useMemo<ApiAuth | undefined>(() => (ltik ? { kind: 'lti', ltik } : undefined), [ltik]);
  const [tab, setTab] = useState(PLAY_TAB);
  const [revision, setRevision] = useState(0);
  const playerRef = useRef<HTMLIFrameElement>(null);
  const editorRef = useRef<HTMLIFrameElement>(null);
  useEditorSaved(editorRef, () => setRevision((value) => value + 1));
  useEditorSaveChoice(editorRef);

  if (ltik === undefined) return <p role="status">{t('common.loading', locale)}</p>;
  if (ltik === null || !auth) return <NoLaunch />;

  const tabs: TabItem[] = [
    {
      id: PLAY_TAB,
      label: t('activity.tabPlay', locale),
      panel: (
        <>
          <LearnerInfo
            estimatedStudentMinutes={launch.estimatedStudentMinutes}
            learnerPurpose={launch.learnerPurpose}
            language={launch.language}
          />
          <H5pFrame
            key={revision}
            src={ltiFramePath(PLAY_TAB, ltik)}
            title={t('activity.playFrame', locale, { title: launch.title })}
            frameRef={playerRef}
          />
          {launch.mayEdit ? null : (
            <p className="mt-4 max-w-measure">
              <strong>{t('lti.practicePrefix', locale)}</strong> {t('lti.practiceNote', locale)}
            </p>
          )}
        </>
      ),
    },
  ];
  if (launch.mayEdit) {
    tabs.push({
      id: EDIT_TAB,
      label: t('activity.tabEdit', locale),
      panel: (
        <>
          <FormativeUseNotice />
          {/* PED-012: the launch names the pattern, since a Canvas login may not read the learning design (D-202). */}
          <EditorWithPatternGuide patternId={launch.patternId}>
            <H5pFrame
              editor
              src={ltiFramePath(EDIT_TAB, ltik)}
              title={t('activity.editFrame', locale, { title: launch.title })}
              frameRef={editorRef}
            />
          </EditorWithPatternGuide>
        </>
      ),
    });
    // LTI-006: «Innsikt før samlinga» for this course alone: the launch fixes the context (D-106), and the server limits
    // the view to it. WHY: the launch tells only `mayEdit`, as for «Poeng til Canvas» below.
    tabs.push({
      id: INSIGHT_TAB,
      label: t('insight.tab', locale),
      panel: (
        <InsightPanel
          contentId={launch.contentId}
          title={launch.title}
          language={launch.language}
          fixedContext
        />
      ),
    });
    // LTI-012: the scores sent to this course's gradebook, for authors (D-104); the server limits them to the launch's
    // course (D-106). WHY: the launch tells only `mayEdit`, so a course copy's teacher who may not edit gets no tab yet.
    tabs.push({
      id: GRADE_SYNC_TAB,
      label: t('gradeSync.tab', locale),
      panel: <GradeSyncPanel contentId={launch.contentId} />,
    });
  }
  return (
    <ApiAuthProvider auth={auth}>
      <h1 lang={partLanguage(launch.language, locale)}>{launch.title}</h1>
      {tabs.length > 1 ? (
        <Tabs
          label={t('activity.tabsLabel', locale)}
          tabs={tabs}
          selectedId={tab}
          onSelect={setTab}
          manualActivation
        />
      ) : (
        tabs[0]?.panel
      )}
    </ApiAuthProvider>
  );
}
