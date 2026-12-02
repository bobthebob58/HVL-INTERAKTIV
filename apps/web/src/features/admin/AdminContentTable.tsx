/**
 * AdminContentTable — the admin page's table: each activity's title, owner, state, last change and actions.
 *
 * Why: an admin needs to see who owns what and act on one activity at a time (PROD-017, D-182). A table lets the eye
 *      run down a column; it scrolls sideways at phone width with the title column fixed (D-175).
 * Spec: PROD-017, PROD-016, UD-003, UD-008
 * Invariants:
 *   - The state is a word, never colour alone: «Utkast», «Publisert», or «Arkivert, blir sletta <dag>» (UD-003).
 *   - A11Y: a captioned table whose title cells are row headers; every action button names its activity (visible
 *     verb first, the title for screen readers) so the buttons can be told apart (WCAG 2.4.6, 2.5.3).
 *   - A live activity offers «Overlat» and «Arkiver»; an archived one «Overlat», and «Hent fram att» until its
 *     removal day (after it the server refuses a restore, D-181). The owner's unknown name is said in words.
 *   - PRIVACY: no learner's answer, result or count is shown; the owner by display name only.
 *   - A11Y: each row names its activity (`data-content-id`) and the caption can take the focus from code, so the
 *     focus has a place after an action removes the pressed button (./useFocusAfterAction.ts, D-190).
 * Collaborators: ./AdminWorkspace.tsx, ./useFocusAfterAction.ts, ../insight/ScrollTable.tsx,
 *   ../../components/StatusBadge.tsx, ../../i18n/formatDate.ts.
 * Tests: apps/web/test/features/AdminView.test.tsx, apps/web/test/features/AdminFocus.test.tsx
 */
'use client';

import type { AdminContentItem } from '@hvl-interaktiv/api-contract';
import { formatDateTime, formatLongDate } from '../../i18n/formatDate';
import { useLocale } from '../../i18n/LocaleContext';
import { t, type MessageKey } from '../../i18n/translate';
import { CORNER_CELL, DATA_CELL, HEAD_CELL, ROW_HEAD_CELL, ScrollTable } from '../insight/ScrollTable';
import { ROW_ID_ATTRIBUTE } from './useFocusAfterAction';

/** Whether an archived activity can still be restored: its removal day has not come (D-181). */
const restorable = (item: AdminContentItem): boolean =>
  item.removeAfter !== null && Date.parse(item.removeAfter) > Date.now();

/** The table's actions on one activity. */
export interface AdminRowActions {
  readonly onHandOver: (item: AdminContentItem) => void;
  readonly onArchive: (item: AdminContentItem) => void;
  readonly onRestore: (item: AdminContentItem) => void;
}

const COLUMNS: readonly MessageKey[] = [
  'admin.colOwner',
  'admin.colState',
  'admin.colUpdated',
  'admin.colActions',
];

function ActionButton({ verb, title, onClick }: { verb: string; title: string; onClick: () => void }) {
  return (
    <button type="button" className="button-secondary" onClick={onClick}>
      {verb}
      <span className="sr-only"> «{title}»</span>
    </button>
  );
}

/**
 * The table of activities.
 * @param props - One page of activities, the total, and the row actions.
 * @returns The captioned table.
 */
export function AdminContentTable({
  items,
  total,
  actions,
}: {
  readonly items: readonly AdminContentItem[];
  readonly total: number;
  readonly actions: AdminRowActions;
}) {
  const locale = useLocale();
  const state = (item: AdminContentItem): string =>
    item.removeAfter
      ? t('admin.stateArchived', locale, { date: formatLongDate(item.removeAfter, locale) })
      : t(item.status === 'published' ? 'status.published' : 'status.draft', locale);
  return (
    <ScrollTable caption={t('admin.tableCaption', locale, { count: total })} focusableCaption>
      <thead>
        <tr>
          <th scope="col" className={CORNER_CELL}>
            {t('admin.colTitle', locale)}
          </th>
          {COLUMNS.map((key) => (
            <th key={key} scope="col" className={HEAD_CELL}>
              {t(key, locale)}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {items.map((item) => (
          <tr key={item.id} {...{ [ROW_ID_ATTRIBUTE]: item.id }}>
            <th scope="row" className={ROW_HEAD_CELL}>
              {item.title}
            </th>
            <td className={DATA_CELL}>{item.ownerName ?? t('admin.ownerUnknown', locale)}</td>
            <td className={DATA_CELL}>{state(item)}</td>
            <td className={DATA_CELL}>{formatDateTime(item.updatedAt, locale)}</td>
            <td className={DATA_CELL}>
              <div className="flex flex-wrap gap-2">
                <ActionButton
                  verb={t('admin.handOver', locale)}
                  title={item.title}
                  onClick={() => actions.onHandOver(item)}
                />
                {item.archivedAt === null ? (
                  <ActionButton
                    verb={t('archive.button', locale)}
                    title={item.title}
                    onClick={() => actions.onArchive(item)}
                  />
                ) : null}
                {restorable(item) ? (
                  <ActionButton
                    verb={t('home.restore', locale)}
                    title={item.title}
                    onClick={() => actions.onRestore(item)}
                  />
                ) : null}
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </ScrollTable>
  );
}
