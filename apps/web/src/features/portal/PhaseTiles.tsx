/**
 * PhaseTiles — «Planlegg etter fasane» on the start page: a tile for each phase around the *samling*, in the order a
 * course runs (Forarbeid, Samling, Mellomarbeid, Etterarbeid), each with its name, its description from `content/`
 * and a colour stripe (D-183).
 *
 * Why: the owner's mock-ups lead an author from the start page into planning by phase (step 65; PED-001, PED-003). A
 *      phase's tile opens the pattern catalogue filtered to that phase; the *samling*, which is never authored, opens
 *      the guide.
 * Spec: PED-001, PED-003, UD-003, UD-005
 * Invariants:
 *   - Names and descriptions come only from content through `getStudioOverview` (D-083); nothing shows until it has
 *     loaded, and nothing when it fails, since the tiles are a shortcut, not the only way in.
 *   - Each tile is one link (no other control inside): its name is underlined as link text, the stripe is decoration.
 *   - No counts: activities per phase wait for a step of their own (D-183).
 * Collaborators: ./PortalHome.tsx, ../../api/studioApi.ts, ../../config/paths.ts (`catalogueHref`, `GUIDE_PATH`),
 *   ../../styles/warmLook.css (`.phase-stripe`).
 * Tests: apps/web/test/features/StartPageLook.test.tsx
 */
'use client';

import type { StudioOverview } from '@hvl-interaktiv/api-contract';
import Link from 'next/link';
import { useEffect, useId, useState } from 'react';
import { getStudioOverview } from '../../api/studioApi';
import { catalogueHref, GUIDE_PATH } from '../../config/paths';
import { useLocale } from '../../i18n/LocaleContext';
import { t } from '../../i18n/translate';

/** One tile: where it leads, its words and its stripe's colour class. */
interface Tile {
  readonly key: string;
  readonly href: string;
  readonly name: string;
  readonly description: string;
  readonly stripe: string;
}

/** The stripes in the order of the tiles: Sjøgrønn, Mørk blå 1, Oransje and `primary-dark` (Mørk blå 2, Blågrå lys in
 * dark mode); decoration beside each written name (D-183). */
const STRIPES = [
  'bg-hvl-brand-sea-green',
  'bg-hvl-accent',
  'bg-hvl-brand-orange',
  'bg-hvl-primary-dark',
] as const;

/**
 * The tiles in course order: the first phase, the *samling*, then the rest.
 * @param overview - The studio's overview from content.
 * @param locale - The page's language.
 * @returns The four tiles.
 */
function tilesOf(overview: StudioOverview, locale: ReturnType<typeof useLocale>): Tile[] {
  const phases = [...overview.phases].sort((a, b) => a.order - b.order);
  const toTile = (phase: StudioOverview['phases'][number]) => ({
    key: phase.key,
    href: catalogueHref({ phase: phase.key }),
    name: phase.label[locale],
    description: phase.description[locale],
  });
  const anchor = {
    key: 'samling',
    href: GUIDE_PATH,
    name: overview.anchor.label[locale],
    description: overview.anchor.description[locale],
  };
  const [first, ...rest] = phases.map(toTile);
  return [...(first ? [first] : []), anchor, ...rest].map((tile, index) => ({
    ...tile,
    stripe: STRIPES[index % STRIPES.length] ?? STRIPES[0],
  }));
}

/**
 * The phase tiles.
 * @returns The section, or nothing until the overview has loaded.
 */
export function PhaseTiles() {
  const locale = useLocale();
  const headingId = useId();
  const [overview, setOverview] = useState<StudioOverview>();
  useEffect(() => {
    let active = true;
    void getStudioOverview().then((result) => {
      if (active && result.ok) setOverview(result.data);
    });
    return () => {
      active = false;
    };
  }, []);
  if (!overview) return null;
  return (
    <section aria-labelledby={headingId} className="mt-10">
      <h2 id={headingId}>{t('home.phasesHeading', locale)}</h2>
      <p className="mt-0 mb-5 max-w-measure">{t('home.phasesIntro', locale)}</p>
      <ul className="m-0 grid list-none grid-cols-[repeat(auto-fit,minmax(min(13rem,100%),1fr))] gap-4 p-0">
        {tilesOf(overview, locale).map((tile) => (
          <li key={tile.key}>
            <Link
              href={tile.href}
              className="flex h-full flex-col gap-2 rounded-card bg-hvl-surface p-5 text-hvl-ink no-underline shadow-card"
            >
              <span aria-hidden="true" className={`phase-stripe ${tile.stripe}`} />
              <span className="text-lg font-bold text-hvl-primary-dark underline">{tile.name}</span>
              <span className="text-hvl-ink-muted">{tile.description}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
