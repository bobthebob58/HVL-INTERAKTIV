/**
 * HandOverDialog — the admin's hand-over of an activity: says what it means, finds the new owner with the people
 * search and gives the activity to the person chosen.
 *
 * Why: when a teacher leaves HVL, an admin gives their activities to a colleague (PROD-017, D-182, Q27). The
 *      previous owner loses access and is not kept as a co-author (D-182), so the dialog says so before
 *      anyone is chosen.
 * Spec: PROD-017, UD-006
 * Invariants:
 *   - Only findable HVL staff can be found (the admin people search, D-090); the server checks again and refuses the
 *     owner themselves, and its message is shown in words with ✗.
 *   - Each result is a «Gi til <namn>» button; nothing is sent before one is pressed, and a press while a hand-over
 *     of that activity is on its way sends nothing; the dialog says that it is working whenever it is open for such
 *     an activity, also after it was closed and opened again. «Avbryt», «Lukk» and Escape close it and send nothing.
 *   - A hand-over that was sent cannot be recalled by closing the dialog: when it succeeds after the close, the page
 *     is still told, so the list shows the new owner. A refusal is shown only while the dialog is open for the
 *     activity it is about: one that arrives after the close, or while another activity's dialog is open, is
 *     dropped, and a refusal is forgotten when the dialog closes (D-190).
 *   - A11Y: it is ../../components/Dialog.tsx: focus moves in, never reaches the page behind, and returns to the
 *     «Overlat» button that opened it.
 * Collaborators: ../../components/Dialog.tsx, ../sharing/PeopleSearch.tsx, ../../api/adminApi.ts, ./AdminWorkspace.tsx.
 * Tests: apps/web/test/features/AdminView.test.tsx, apps/web/test/features/AdminHandOver.test.tsx
 */
'use client';

import type { AdminContentItem, Person } from '@hvl-interaktiv/api-contract';
import { useEffect, useRef, useState } from 'react';
import { handOverContent, searchPeopleAsAdmin } from '../../api/adminApi';
import { useApiAuth } from '../../api/ApiAuthContext';
import { Dialog } from '../../components/Dialog';
import { useLocale } from '../../i18n/LocaleContext';
import { t } from '../../i18n/translate';
import { PeopleSearch, shownName } from '../sharing/PeopleSearch';
import { SharingProblem } from '../sharing/SharingFeedback';

const NOBODY: ReadonlySet<string> = new Set();

/** What the dialog needs. */
export interface HandOverDialogProps {
  /** The activity to hand over; the dialog is closed while it is undefined. */
  readonly target: AdminContentItem | undefined;
  readonly onClose: () => void;
  /** After the hand-over: the activity and the new owner's name. */
  readonly onDone: (target: AdminContentItem, ownerName: string) => void;
}

/**
 * The hand-over dialog.
 * @param props - The activity, and what happens on close and when it is done.
 * @returns The dialog, or nothing while closed.
 */
export function HandOverDialog({ target, onClose, onDone }: HandOverDialogProps) {
  const locale = useLocale();
  const auth = useApiAuth();
  /** A refusal, with the activity it is about: it shows only while the dialog is open for that activity. */
  const [problem, setProblem] = useState<{ readonly id: string; readonly text: string }>();
  /** The activities whose hand-over is on its way; the dialog says «working» while it is open for one of them. */
  const [sending, setSending] = useState<ReadonlySet<string>>(new Set());
  // WHY: a second press while the first hand-over is on its way would send it twice; the second is refused.
  const busy = useRef(new Set<string>());
  /** The activity the dialog is open for when an answer arrives. */
  const shown = useRef<string>(undefined);
  useEffect(() => {
    shown.current = target?.id;
  }, [target]);
  const close = () => {
    setProblem(undefined);
    onClose();
  };
  const give = async (person: Person) => {
    if (!target || busy.current.has(target.id)) return;
    busy.current.add(target.id);
    setProblem(undefined);
    setSending((was) => new Set(was).add(target.id));
    const result = await handOverContent(target.id, person.userId, auth);
    busy.current.delete(target.id);
    setSending((was) => new Set([...was].filter((id) => id !== target.id)));
    // WHY: the hand-over happened, whether or not the dialog is still open; the page says so and shows it.
    if (result.ok) return onDone(target, result.data.ownerName ?? shownName(person, locale));
    // WHY: a refusal is for the dialog that is open for its activity; a closed one, or another's, has moved on.
    if (shown.current !== target.id) return;
    setProblem({ id: target.id, text: result.error?.message ?? t('admin.handOverFailed', locale) });
  };
  return (
    <Dialog
      open={target !== undefined}
      title={target ? t('admin.handOverTitle', locale, { title: target.title }) : ''}
      onClose={close}
    >
      <p>{t('admin.handOverIntro', locale)}</p>
      <PeopleSearch
        exclude={NOBODY}
        onAdd={(person) => void give(person)}
        search={searchPeopleAsAdmin}
        actionLabel={(name) => t('admin.giveTo', locale, { name })}
      />
      {problem && problem.id === target?.id ? <SharingProblem text={problem.text} /> : null}
      {/* A11Y: a status region from the start, so «working» is read out when it appears (WCAG 4.1.3). */}
      <p role="status">{target && sending.has(target.id) ? t('admin.handingOver', locale) : ''}</p>
      <div className="mt-4">
        <button type="button" className="button-secondary" onClick={close}>
          {t('common.cancel', locale)}
        </button>
      </div>
    </Dialog>
  );
}
