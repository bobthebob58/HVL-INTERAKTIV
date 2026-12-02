/**
 * AdminWorkspace — the admin page's work: the search, one page of every activity, the pages, and archiving,
 * restoring and handing over.
 *
 * Why: an admin sees who owns what, hands an activity over when a teacher leaves HVL and restores what was archived
 *      (PROD-017, PROD-016, D-182). The list can be long, so it comes 50 at a time and can be searched.
 * Spec: PROD-017, PROD-016, UD-006, UD-008
 * Invariants:
 *   - A search (./AdminSearch.tsx) starts again from page 1.
 *   - «Førre side» shows from page 2 and «Neste side» while more pages follow; the page and the number of pages are
 *     said in words. A later page that comes back empty (its last activity was removed or handed on) goes back to
 *     the last page that has any.
 *   - Archiving asks first with the Canvas count (../sharing/useArchiveQuestion.tsx); a restore and a hand-over say
 *     what happened in the status region and reload the page; a refusal is shown in words with ✗ until the next
 *     action, search or page. A press on «Hent fram att» sends nothing while that restore is on its way, nor after
 *     it until a list arrives without it (../sharing/restoreGuard.ts).
 *   - A11Y: after an action whose fresh list removes the pressed button, the focus goes to that row's first button
 *     or the table's caption (./useFocusAfterAction.ts); a refusal takes the focus to its message, which the browser
 *     then brings into view above the table (WCAG 2.4.3, D-190).
 * Collaborators: ../../api/adminApi.ts, ../../api/archiveApi.ts, ./AdminSearch.tsx, ./AdminContentTable.tsx,
 *   ./AdminPager.tsx, ./HandOverDialog.tsx, ./useFocusAfterAction.ts, ../sharing/useArchiveQuestion.tsx,
 *   ../sharing/restoreGuard.ts.
 * Tests: apps/web/test/features/AdminView.test.tsx, apps/web/test/features/AdminFocus.test.tsx,
 *   apps/web/test/features/RestoreOnce.test.tsx
 */
'use client';

import type { AdminContentItem, AdminContentPage } from '@hvl-interaktiv/api-contract';
import { useEffect, useRef, useState } from 'react';
import { ADMIN_PAGE_SIZE, listAllContent } from '../../api/adminApi';
import { useApiAuth } from '../../api/ApiAuthContext';
import { restoreContent } from '../../api/archiveApi';
import { useAnnouncement } from '../../components/useAnnouncement';
import { useLocale } from '../../i18n/LocaleContext';
import { t } from '../../i18n/translate';
import { createRestoreGuard } from '../sharing/restoreGuard';
import { SharingProblem } from '../sharing/SharingFeedback';
import { useArchiveQuestion } from '../sharing/useArchiveQuestion';
import { AdminContentTable } from './AdminContentTable';
import { AdminPager } from './AdminPager';
import { AdminSearch } from './AdminSearch';
import { HandOverDialog } from './HandOverDialog';
import { useFocusAfterAction } from './useFocusAfterAction';

/**
 * The admin page's search, table, pages and dialogs.
 * @returns The workspace.
 */
export function AdminWorkspace() {
  const locale = useLocale();
  const auth = useApiAuth();
  const [wanted, setWanted] = useState({ q: '', page: 1 });
  const [data, setData] = useState<AdminContentPage | 'loading' | 'failed'>('loading');
  const [revision, setRevision] = useState(0);
  const [announcement, announce] = useAnnouncement();
  const [problem, setProblem] = useState<string>();
  const [handingOver, setHandingOver] = useState<AdminContentItem>();
  const { region, after: focusAfter } = useFocusAfterAction(data);
  const problemLine = useRef<HTMLDivElement>(null);
  /** Shows the fresh list after an action on one activity, and keeps the focus with that activity's row. */
  const reload = (rowId: string) => {
    focusAfter(rowId);
    setRevision((value) => value + 1);
  };
  // WHY: a second press while a restore is on its way would be refused, and say «failed» after «restored».
  const [restoring] = useState(createRestoreGuard);
  // A11Y: the refusal shows above a table of up to 50 rows; the focus takes it into view (D-190).
  useEffect(() => {
    if (problem) problemLine.current?.focus();
  }, [problem]);
  /** Goes to a search or a page; an earlier refusal no longer applies. */
  const go = (next: { q: string; page: number }) => {
    setProblem(undefined);
    setWanted(next);
  };

  useEffect(() => {
    let active = true;
    void listAllContent(wanted.q, wanted.page, auth).then((result) => {
      if (!active) return;
      const last = result.ok ? Math.max(1, Math.ceil(result.data.total / ADMIN_PAGE_SIZE)) : wanted.page;
      if (result.ok && result.data.items.length === 0 && last < wanted.page)
        return setWanted({ ...wanted, page: last });
      // WHY: a restored activity's button sends nothing until a list arrives that no longer shows it archived.
      if (result.ok)
        restoring.listed(new Set(result.data.items.filter((i) => i.archivedAt !== null).map((i) => i.id)));
      setData(result.ok ? result.data : 'failed');
    });
    return () => {
      active = false;
    };
  }, [wanted, auth, revision, restoring]);

  const { ask, dialog } = useArchiveQuestion({
    onArchived: (target) => {
      announce(t('admin.archived', locale, { title: target.title }));
      reload(target.id);
    },
    onFailed: setProblem,
  });
  const restore = (item: AdminContentItem) => {
    if (!restoring.begin(item.id)) return;
    setProblem(undefined);
    void restoreContent(item.id, auth).then((result) => {
      if (!result.ok) {
        restoring.failed(item.id);
        return setProblem(result.error?.message ?? t('home.restoreFailed', locale, { title: item.title }));
      }
      restoring.sent(item.id);
      announce(t('home.restored', locale, { title: item.title }));
      reload(item.id);
    });
  };
  const pages = typeof data === 'object' ? Math.max(1, Math.ceil(data.total / ADMIN_PAGE_SIZE)) : 1;

  return (
    <>
      <AdminSearch onSearch={(q) => go({ q, page: 1 })} />
      <p role="status" className="sr-only">
        {announcement}
      </p>
      {problem ? (
        <div ref={problemLine} tabIndex={-1}>
          <SharingProblem text={problem} />
        </div>
      ) : null}
      {data === 'loading' ? <p role="status">{t('common.loading', locale)}</p> : null}
      <div ref={region}>
        {data === 'failed' ? (
          <p role="alert" tabIndex={-1}>
            {t('common.loadFailed', locale)}
          </p>
        ) : null}
        {typeof data === 'object' && data.items.length === 0 ? (
          <p tabIndex={-1}>{t('admin.empty', locale)}</p>
        ) : null}
        {typeof data === 'object' && data.items.length > 0 ? (
          <div className="mt-6">
            <AdminContentTable
              items={data.items}
              total={data.total}
              actions={{
                onHandOver: (item) => {
                  setProblem(undefined);
                  setHandingOver(item);
                },
                onArchive: (item) => {
                  setProblem(undefined);
                  ask(item);
                },
                onRestore: restore,
              }}
            />
          </div>
        ) : null}
      </div>
      {typeof data === 'object' && data.items.length > 0 ? (
        <AdminPager
          page={data.page}
          pages={pages}
          onPage={(page) => {
            focusAfter();
            go({ ...wanted, page });
          }}
        />
      ) : null}
      <HandOverDialog
        target={handingOver}
        onClose={() => setHandingOver(undefined)}
        onDone={(target, ownerName) => {
          // WHY: a hand-over can be answered after its dialog was closed; another activity's open dialog stays.
          setHandingOver((open) => (open?.id === target.id ? undefined : open));
          announce(t('admin.handedOver', locale, { title: target.title, name: ownerName }));
          reload(target.id);
        }}
      />
      {dialog}
    </>
  );
}
