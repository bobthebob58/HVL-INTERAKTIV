/**
 * AdminSearch — the admin page's search for a title or an owner.
 *
 * Why: the list of every activity can be long (PROD-017, D-182); an admin finds a leaving teacher's activities by
 *      the owner's name, or one activity by its title.
 * Spec: PROD-017, UD-008
 * Invariants:
 *   - A `<search>` landmark with a labelled field; the search is sent on «Søk» (or Enter), cleaned of what nobody
 *     types and trimmed (D-142). Nothing is sent while typing.
 * Collaborators: ./AdminWorkspace.tsx, ../../config/typedText.ts.
 * Tests: apps/web/test/features/AdminView.test.tsx
 */
'use client';

import { useId, useState } from 'react';
import { cleanOneLine } from '../../config/typedText';
import { useLocale } from '../../i18n/LocaleContext';
import { t } from '../../i18n/translate';

/**
 * The search form.
 * @param props - What a search does with the cleaned text.
 * @returns The landmark with its form.
 */
export function AdminSearch({ onSearch }: { readonly onSearch: (query: string) => void }) {
  const locale = useLocale();
  const fieldId = useId();
  const [field, setField] = useState('');
  return (
    <search>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onSearch(cleanOneLine(field));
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
  );
}
