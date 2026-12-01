/**
 * AdminWorkspace — the admin page's work: the search, one page of every activity, the pages, and archiving,
 * restoring and handing over.
 *
 * Why: an admin sees who owns what, hands an activity over when a teacher leaves HVL and restores what was archived
 *      (PROD-017, PROD-016, D-182). The list can be long, so it comes 50 at a time and can be searched.
 * Spec: PROD-017, PROD-016, UD-006, UD-008
 * Invariants:
 *   - The search is a `<search>` landmark with a labelled field; it is sent on «Søk», cleaned of what nobody types
 *     and trimmed (D-142), and starts again from page 1.
 *   - «Førre side» shows from page 2 and «Neste side» while more pages follow; the page and the number of pages are
 *     said in words. A later page that comes back empty (its last activity was removed or handed on) goes back to
 *     the last page that has any.
 *   - Archiving asks first with the Canvas count (../sharing/useArchiveQuestion.tsx); a restore and a hand-over say
 *     what happened in the status region and reload the page; a refusal is shown in words with ✗ until the next
 *     action, search or page. A press on «Hent fram att» sends nothing while that restore is on its way, nor after
 *     it until the list is fetched again.
 * Collaborators: ../../api/adminApi.ts, ../../api/archiveApi.ts, ./AdminContentTable.tsx, ./HandOverDialog.tsx,
 *   ../sharing/useArchiveQuestion.tsx, ../../config/typedText.ts.
 * Tests: apps/web/test/features/AdminView.test.tsx
 */
'use client';

import type { AdminContentItem, AdminContentPage } from '@hvl-interaktiv/api-contract';
import { useEffect, useId, useRef, useState } from 'react';
import { ADMIN_PAGE_SIZE, listAllContent } from '../../api/adminApi';
import { useApiAuth } from '../../api/ApiAuthContext';
import { restoreContent } from '../../api/archiveApi';
import { useAnnouncement } from '../../components/useAnnouncement';
import { cleanOneLine } from '../../config/typedText';
import { useLocale } from '../../i18n/LocaleContext';
import { t } from '../../i18n/translate';
import { SharingProblem } from '../sharing/SharingFeedback';
import { useArchiveQuestion } from '../sharing/useArchiveQuestion';
import { AdminContentTable } from './AdminContentTable';
import { HandOverDialog } from './HandOverDialog';

/**
 * The admin page's search, table, pages and dialogs.
 * @returns The workspace.
 */
export function AdminWorkspace() {
  const locale = useLocale();
  const auth = useApiAuth();
  const fieldId = useId();
  const [field, setField] = useState('');
  const [wanted, setWanted] = useState({ q: '', page: 1 });
  const [data, setData] = useState<AdminContentPage | 'loading' | 'failed'>('loading');
  const [revision, setRevision] = useState(0);
  const [announcement, announce] = useAnnouncement();
  const [problem, setProblem] = useState<string>();
  const [handingOver, setHandingOver] = useState<AdminContentItem>();
  const reload = () => setRevision((value) => value + 1);
  // WHY: a second press while a restore is on its way would be refused, and say «failed» after «restored».
  const restoring = useRef(new Set<string>());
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
      // WHY: a restore's button stays on the page until this fresh list arrives; until then it sends nothing.
      restoring.current.clear();
      setData(result.ok ? result.data : 'failed');
    });
    return () => {
      active = false;
    };
  }, [wanted, auth, revision]);

  const { ask, dialog } = useArchiveQuestion({
    onArchived: (target) => {
      announce(t('admin.archived', locale, { title: target.title }));
      reload();
    },
    onFailed: setProblem,
  });
  const restore = (item: AdminContentItem) => {
    if (restoring.current.has(item.id)) return;
    restoring.current.add(item.id);
    setProblem(undefined);
    void restoreContent(item.id, auth).then((result) => {
      if (!result.ok) {
        restoring.current.delete(item.id);
        return setProblem(result.error?.message ?? t('home.restoreFailed', locale, { title: item.title }));
      }
      announce(t('home.restored', locale, { title: item.title }));
      reload();
    });
  };
  const pages = typeof data === 'object' ? Math.max(1, Math.ceil(data.total / ADMIN_PAGE_SIZE)) : 1;

  return (
    <>
      <search>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            go({ q: cleanOneLine(field), page: 1 });
          }}
        >
          <label htmlFor={fieldId} className="block font-bold">
            {t('admin.searchLabel', locale)}
          </label>
          <div className="flex flex-wrap gap-2">
            <input
              id={fieldId}
              type="search"
              name="q"
              maxLength={100}
              autoComplete="off"
              spellCheck={false}
              enterKeyHint="search"
              value={field}
              onChange={(event) => setField(event.target.value)}
              className="min-h-target w-full max-w-md rounded border-2 border-hvl-ink-muted bg-hvl-surface p-1"
            />
            <button type="submit" className="button-primary">
              {t('admin.searchButton', locale)}
            </button>
          </div>
        </form>
      </search>
      <p role="status" className="sr-only">
        {announcement}
      </p>
      {problem ? <SharingProblem text={problem} /> : null}
      {data === 'loading' ? <p role="status">{t('common.loading', locale)}</p> : null}
      {data === 'failed' ? <p role="alert">{t('common.loadFailed', locale)}</p> : null}
      {typeof data === 'object' && data.items.length === 0 ? <p>{t('admin.empty', locale)}</p> : null}
      {typeof data === 'object' && data.items.length > 0 ? (
        <>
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
                  void ask(item);
                },
                onRestore: restore,
              }}
            />
          </div>
          <nav aria-label={t('admin.pagesLabel', locale)} className="flex flex-wrap items-center gap-4">
            {data.page > 1 ? (
              <button
                type="button"
                className="button-secondary"
                onClick={() => go({ ...wanted, page: data.page - 1 })}
              >
                {t('admin.previous', locale)}
              </button>
            ) : null}
            <span>{t('admin.pageOf', locale, { page: data.page, pages })}</span>
            {data.page < pages ? (
              <button
                type="button"
                className="button-secondary"
                onClick={() => go({ ...wanted, page: data.page + 1 })}
              >
                {t('admin.next', locale)}
              </button>
            ) : null}
          </nav>
        </>
      ) : null}
      <HandOverDialog
        target={handingOver}
        onClose={() => setHandingOver(undefined)}
        onDone={(target, ownerName) => {
          setHandingOver(undefined);
          announce(t('admin.handedOver', locale, { title: target.title, name: ownerName }));
          reload();
        }}
      />
      {dialog}
    </>
  );
}
