/**
 * WelcomeBand — the start page's Mørk blå 2 band: the page's heading, a sentence about the service, the ways to start
 * for an author, and decorative circles in Sjøgrønn, Blågrå lys and Oransje (D-183).
 *
 * Why: the start page opens with a warm, branded welcome instead of a plain title (D-183).
 * Spec: UD-001, UD-002, UD-005, PROD-003
 * Invariants:
 *   - The band is a section named by its heading, the page's one `h1`, set in the display face (D-183).
 *   - Mørk blå 2 with white text in both modes (`header-bg`, `header-text`, D-176); the circles are decoration,
 *     hidden from screen readers and under forced colours, and never carry meaning. They are drawn only from the `xl`
 *     width, in room the band keeps free for them, so they never lie behind its text, and only their own box clips
 *     them: the band never clips, so larger text or wider spacing makes it taller instead (UD-002, WCAG 1.4.12).
 *   - The ways to start are pill links at least 3 rem high («Lag ny aktivitet», «Finn eit mønster»).
 * Collaborators: ./PortalHome.tsx, ../../styles/warmLook.css (`.button-pill`), ../../config/paths.ts.
 * Tests: apps/web/test/features/StartPageLook.test.tsx, apps/web/test/features/PortalHome.test.tsx
 */
'use client';

import Link from 'next/link';
import { useId, type ReactNode } from 'react';
import { catalogueHref, NEW_ACTIVITY_PATH } from '../../config/paths';
import { useLocale } from '../../i18n/LocaleContext';
import { t } from '../../i18n/translate';

/**
 * The circles on the band's right: decoration only.
 * @returns The drawing, hidden from screen readers and under forced colours.
 */
function BandCircles() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 hidden overflow-hidden rounded-card xl:block forced-colors:hidden"
    >
      <svg
        aria-hidden="true"
        focusable="false"
        viewBox="0 0 300 200"
        fill="none"
        className="absolute -right-6 -bottom-16 h-56 w-80"
      >
        <circle cx="210" cy="150" r="128" strokeWidth="18" className="stroke-hvl-brand-sea-green" />
        <circle cx="210" cy="150" r="80" strokeWidth="18" className="stroke-hvl-brand-blue-grey" />
        <circle cx="60" cy="48" r="14" className="fill-hvl-brand-orange" />
      </svg>
    </div>
  );
}

/**
 * An author's two ways to start: a new activity, or a pattern from the catalogue.
 * @returns The two pill links.
 */
export function StartActions() {
  const locale = useLocale();
  return (
    <div className="flex flex-wrap gap-3">
      {/* WHY: a plain link, so that Back from the editor leaves the document and the browser asks (useFullPageLinks.ts). */}
      <a href={NEW_ACTIVITY_PATH} className="button-pill button-pill-light">
        <span aria-hidden="true">+</span>
        {t('home.new', locale)}
      </a>
      <Link href={catalogueHref()} className="button-pill button-pill-outline">
        {t('home.findPattern', locale)}
      </Link>
    </div>
  );
}

/**
 * The welcome band.
 * @param props - The heading, the sentence under it, and what follows (the ways to start, for an author).
 * @returns The band.
 */
export function WelcomeBand({
  heading,
  intro,
  children,
}: {
  readonly heading: string;
  readonly intro: string;
  readonly children?: ReactNode;
}) {
  const headingId = useId();
  return (
    <section
      aria-labelledby={headingId}
      className="relative mb-8 rounded-card bg-hvl-header-bg px-6 py-8 text-hvl-header-text sm:px-10 sm:py-10 xl:pr-80"
    >
      <div className="relative z-10 max-w-2xl">
        <h1 id={headingId} className="mb-3 text-hvl-header-text sm:text-4xl">
          {heading}
        </h1>
        <p className="mt-0 mb-6 max-w-measure text-lg">{intro}</p>
        {children}
      </div>
      <BandCircles />
    </section>
  );
}
