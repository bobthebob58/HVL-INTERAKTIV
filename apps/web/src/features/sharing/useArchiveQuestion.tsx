/**
 * useArchiveQuestion — the question before an activity is archived: it opens at once for the activity that was
 * pressed, says what archiving means, asks in how many Canvas courses the activity is in use and says so when the
 * answer comes, and archives only on «Arkiver».
 *
 * Why: archiving hides an activity everywhere at once, also in Canvas courses the teacher may have forgotten, where
 *      students then see «Ikkje tilgjengeleg» (PROD-016, D-181). Like every control that takes something away, it
 *      asks first (D-125). The owner's «Deling» tab and the admin page ask the same question.
 * Spec: PROD-016, UD-006
 * Invariants:
 *   - Nothing is archived before «Arkiver» in the question; «Avbryt», «Lukk» and Escape send nothing.
 *   - The question is about the activity that was pressed, from the moment it opens: while it is open no other
 *     activity can be asked about, and a count fills in only if the question still asks about its activity. WHY: the
 *     question used to open when the count answered, so a press on a second activity replaced it, and «Arkiver»
 *     archived the second (D-190).
 *   - The question says the activity can be restored for 30 days and is then deleted for good. Its Canvas line is a
 *     status region: «checking» first, then «in use in at least N courses». The count is a lower bound (a course
 *     where nobody has opened the activity yet is not counted), so with no counted course, or a count that could
 *     not be read, the line still says what happens if the activity is placed in Canvas (D-189).
 *   - A refusal reaches `onFailed` with the server's message in the page's language.
 * Collaborators: ../../api/archiveApi.ts, ../../components/ConfirmDialog.tsx, ./ArchiveSection.tsx,
 *   ../admin/AdminWorkspace.tsx.
 * Tests: apps/web/test/features/ArchiveQuestion.test.tsx, apps/web/test/features/ArchiveSection.test.tsx,
 *   apps/web/test/features/AdminView.test.tsx
 */
'use client';

import { useRef, useState, type ReactElement } from 'react';
import { useApiAuth } from '../../api/ApiAuthContext';
import { archiveContent, countCanvasCourses } from '../../api/archiveApi';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { useLocale } from '../../i18n/LocaleContext';
import { t, type Locale } from '../../i18n/translate';

/** The activity the question is about. */
export interface ArchiveTarget {
  readonly id: string;
  readonly title: string;
}

/** What is known about the Canvas courses: still being asked, a count, or undefined when it could not be read. */
export type CanvasCount = 'checking' | number | undefined;

/**
 * What the question says about Canvas.
 * @param count - `checking`, the number of Canvas courses the activity has been opened in, or undefined when the
 *   number could not be read.
 * @param locale - The page's locale.
 * @returns The line: that Canvas is being checked, «at least» so many courses, or what happens if it is placed there.
 */
export function archiveCanvasLine(count: CanvasCount, locale: Locale): string {
  if (count === 'checking') return t('archive.canvasChecking', locale);
  // WHY: the count is a lower bound, so «none counted» is not «not in Canvas»; the general sentence covers both.
  if (count === undefined || count === 0) return t('archive.canvasUnknown', locale);
  return count === 1 ? t('archive.canvasOne', locale) : t('archive.canvasOther', locale, { count });
}

/**
 * The archive question.
 * @param handlers - What happens after an archive, and after a refusal.
 * @returns `ask`, which opens the question and reads the count, and the question's element to render.
 */
export function useArchiveQuestion(handlers: {
  readonly onArchived: (target: ArchiveTarget) => void;
  readonly onFailed: (message: string) => void;
}): { readonly ask: (target: ArchiveTarget) => void; readonly dialog: ReactElement } {
  const locale = useLocale();
  const auth = useApiAuth();
  const [asking, setAsking] = useState<{ target: ArchiveTarget; count: CanvasCount }>();
  /** Which question is open: a new number for each, so a count knows whether its question is still the open one. */
  const open = useRef<number>(undefined);
  const asked = useRef(0);

  const ask = (target: ArchiveTarget) => {
    // WHY: one question at a time; a press that reaches the page behind an open question changes nothing.
    if (open.current !== undefined) return;
    const mine = (asked.current += 1);
    open.current = mine;
    setAsking({ target, count: 'checking' });
    void countCanvasCourses(target.id, auth).then((counted) => {
      if (open.current === mine) setAsking({ target, count: counted.ok ? counted.data.count : undefined });
    });
  };
  const close = () => {
    open.current = undefined;
    setAsking(undefined);
  };
  const confirm = async () => {
    if (!asking) return;
    const { target } = asking;
    close();
    const result = await archiveContent(target.id, auth);
    if (result.ok) handlers.onArchived(target);
    else handlers.onFailed(result.error?.message ?? t('archive.failed', locale));
  };
  const dialog = (
    <ConfirmDialog
      open={asking !== undefined}
      question={asking ? t('archive.question', locale, { title: asking.target.title }) : ''}
      consequence={t('archive.consequence', locale)}
      status={asking ? archiveCanvasLine(asking.count, locale) : ''}
      confirmLabel={t('archive.confirm', locale)}
      onConfirm={() => void confirm()}
      onCancel={close}
    />
  );
  return { ask, dialog };
}
