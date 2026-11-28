/**
 * ReportPreview — what a problem report will send: the whole text, the address, the link that opens it in the
 * person's own mail program, and a button that copies it.
 *
 * Why: the person sees exactly what goes before anything is sent, and sends it themselves (PROD-015, D-156). Some
 *      people have their mail only in the browser, where a `mailto:` link opens nothing, so the text can be copied.
 * Spec: PROD-015, UD-003, UD-006
 * Invariants:
 *   - The text shown, the text copied and the text in the link are the same (`reportText`); a text too long for the
 *     link says so, and the link then asks in the mail to paste the copied text.
 *   - The heading takes focus when the preview appears, so keyboard and screen-reader users land on it (WCAG 2.4.3).
 *   - The copy result is announced in a status region that stays mounted (../../components/useAnnouncement.ts), with
 *     ✓ or ✗ beside the words, never colour alone.
 *   - The text wraps at any width, so the page never scrolls sideways (UD-008), and keeps the page's font: it is
 *     what the mail will say, not code.
 * Collaborators: ./ProblemReportForm.tsx, ./reportText.ts, ../../components/useAnnouncement.ts.
 * Tests: apps/web/test/features/problemReport/ProblemReportForm.test.tsx
 */
'use client';

import { useId, useState, type Ref } from 'react';
import { ERROR_ICON } from '../../components/ErrorSummary';
import { useAnnouncement } from '../../components/useAnnouncement';
import { useLocale } from '../../i18n/LocaleContext';
import { t } from '../../i18n/translate';
import { mailtoHref } from './reportText';

/** The marker beside a copy that worked. */
const DONE_ICON = '✓';

/** What the preview shows. */
export interface ReportPreviewProps {
  readonly address: string;
  readonly text: string;
  /** The heading, which the form focuses when the preview appears. */
  readonly headingRef: Ref<HTMLHeadingElement>;
}

/**
 * The preview.
 * @param props - The support address, the report's text and a ref for its heading.
 * @returns The section.
 */
export function ReportPreview({ address, text, headingRef }: ReportPreviewProps) {
  const locale = useLocale();
  const headingId = useId();
  const [status, announce] = useAnnouncement();
  const [copied, setCopied] = useState<boolean>();
  const { href, complete } = mailtoHref(address, text, locale);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      announce(t('problem.copied', locale, { address }));
    } catch {
      setCopied(false);
      announce(t('problem.copyFailed', locale));
    }
  };
  return (
    <section aria-labelledby={headingId} className="mt-8">
      <h2 id={headingId} ref={headingRef} tabIndex={-1}>
        {t('problem.previewHeading', locale)}
      </h2>
      <p>{t('problem.previewIntro', locale)}</p>
      <p>{t('problem.sendTo', locale, { address })}</p>
      <pre className="m-0 mb-4 whitespace-pre-wrap wrap-anywhere border-l-4 border-hvl-band bg-hvl-surface p-3 [font-family:inherit]">
        {text}
      </pre>
      {complete ? null : <p className="font-bold">{t('problem.tooLong', locale)}</p>}
      <div className="flex flex-wrap gap-4">
        <a href={href} className="button-primary">
          {t('problem.send', locale)}
        </a>
        <button type="button" className="button-secondary" onClick={() => void copy()}>
          {t('problem.copy', locale)}
        </button>
      </div>
      <p role="status" className="mt-2">
        {copied === undefined ? null : <span aria-hidden="true">{copied ? DONE_ICON : ERROR_ICON} </span>}
        {status}
      </p>
    </section>
  );
}
