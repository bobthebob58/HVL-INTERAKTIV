/**
 * HandOverDialog — the admin's hand-over of an activity: says what it means, finds the new owner with the people
 * search and gives the activity to the person chosen.
 *
 * Why: when a teacher leaves HVL, an admin gives their activities to a colleague (PROD-017, D-182, Q27). The
 *      previous owner loses access, as the owner chose, so the dialog says so before anyone is chosen.
 * Spec: PROD-017, UD-006
 * Invariants:
 *   - Only findable HVL staff can be found (the admin people search, D-090); the server checks again and refuses the
 *     owner themselves, and its message is shown in words with ✗.
 *   - Each result is a «Gi til <namn>» button; nothing is sent before one is pressed, and a press while a hand-over
 *     is on its way sends nothing. «Avbryt», «Lukk» and Escape close it and send nothing.
 *   - A11Y: it is ../../components/Dialog.tsx: focus moves in, never reaches the page behind, and returns to the
 *     «Overlat» button that opened it.
 * Collaborators: ../../components/Dialog.tsx, ../sharing/PeopleSearch.tsx, ../../api/adminApi.ts, ./AdminWorkspace.tsx.
 * Tests: apps/web/test/features/AdminView.test.tsx
 */
'use client';

import type { AdminContentItem, Person } from '@hvl-interaktiv/api-contract';
import { useRef, useState } from 'react';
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
  const [problem, setProblem] = useState<string>();
  // WHY: a second press while the first hand-over is on its way would send it twice; the second is refused.
  const busy = useRef(false);
  const close = () => {
    setProblem(undefined);
    onClose();
  };
  const give = async (person: Person) => {
    if (!target || busy.current) return;
    busy.current = true;
    setProblem(undefined);
    const result = await handOverContent(target.id, person.userId, auth).finally(
      () => (busy.current = false),
    );
    if (result.ok) onDone(target, result.data.ownerName ?? shownName(person, locale));
    else setProblem(result.error?.message ?? t('admin.handOverFailed', locale));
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
      {problem ? <SharingProblem text={problem} /> : null}
      <div className="mt-4">
        <button type="button" className="button-secondary" onClick={close}>
          {t('common.cancel', locale)}
        </button>
      </div>
    </Dialog>
  );
}
