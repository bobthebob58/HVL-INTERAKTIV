/**
 * useArchiveQuestion — the question before an activity is archived: it first asks in how many Canvas courses the
 * activity is placed, then says what archiving means, naming those courses, and archives only on «Arkiver».
 *
 * Why: archiving hides an activity everywhere at once, also in Canvas courses the teacher may have forgotten, where
 *      students then see «Ikkje tilgjengeleg» (PROD-016, D-181). Like every control that takes something away, it
 *      asks first (D-125). The owner's «Deling» tab and the admin page ask the same question.
 * Spec: PROD-016, UD-006
 * Invariants:
 *   - Nothing is archived before «Arkiver» in the question; «Avbryt», «Lukk» and Escape send nothing.
 *   - The question says the activity can be restored for 30 days and is then deleted for good; with one or more
 *     Canvas courses it names how many, and if the count could not be read it says what happens in Canvas anyway.
 *   - A refusal reaches `onFailed` with the server's message in the page's language.
 * Collaborators: ../../api/archiveApi.ts, ../../components/ConfirmDialog.tsx, ./ArchiveSection.tsx,
 *   ../admin/AdminWorkspace.tsx.
 * Tests: apps/web/test/features/ArchiveSection.test.tsx, apps/web/test/features/AdminView.test.tsx
 */
'use client';

import { useState, type ReactElement } from 'react';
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

/**
 * What archiving means, with the Canvas courses it reaches.
 * @param count - The number of Canvas courses, or undefined when it could not be read.
 * @param locale - The page's locale.
 * @returns The question's explanation.
 */
export function archiveConsequence(count: number | undefined, locale: Locale): string {
  const base = t('archive.consequence', locale);
  if (count === 0) return base;
  const canvas =
    count === undefined
      ? t('archive.canvasUnknown', locale)
      : count === 1
        ? t('archive.canvasOne', locale)
        : t('archive.canvasOther', locale, { count });
  return `${base} ${canvas}`;
}

/**
 * The archive question.
 * @param handlers - What happens after an archive, and after a refusal.
 * @returns `ask`, which reads the count and opens the question, and the question's element to render.
 */
export function useArchiveQuestion(handlers: {
  readonly onArchived: (target: ArchiveTarget) => void;
  readonly onFailed: (message: string) => void;
}): { readonly ask: (target: ArchiveTarget) => Promise<void>; readonly dialog: ReactElement } {
  const locale = useLocale();
  const auth = useApiAuth();
  const [asking, setAsking] = useState<{ target: ArchiveTarget; count: number | undefined }>();

  const ask = async (target: ArchiveTarget) => {
    const counted = await countCanvasCourses(target.id, auth);
    setAsking({ target, count: counted.ok ? counted.data.count : undefined });
  };
  const confirm = async () => {
    if (!asking) return;
    const { target } = asking;
    setAsking(undefined);
    const result = await archiveContent(target.id, auth);
    if (result.ok) handlers.onArchived(target);
    else handlers.onFailed(result.error?.message ?? t('archive.failed', locale));
  };
  const dialog = (
    <ConfirmDialog
      open={asking !== undefined}
      question={asking ? t('archive.question', locale, { title: asking.target.title }) : ''}
      consequence={asking ? archiveConsequence(asking.count, locale) : ''}
      confirmLabel={t('archive.confirm', locale)}
      onConfirm={() => void confirm()}
      onCancel={() => setAsking(undefined)}
    />
  );
  return { ask, dialog };
}
