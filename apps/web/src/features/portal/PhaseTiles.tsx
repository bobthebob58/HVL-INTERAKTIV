/**
 * PhaseTiles — «Planlegg etter fasane» (Plan by phase) on the start page: a tile for each phase around the
 * *samling* (the session), in the order a course runs (Forarbeid (pre-work), Samling (session), Mellomarbeid
 * (intermediate work), Etterarbeid (post-work)), each with its name in a head of its phase's signal colour
 * and its description from `content/` (D-183, D-199).
 *
 * Why: the tiles lead an author from the start page into planning by phase (PED-001, PED-003). A
 *      phase's tile opens the pattern catalogue filtered to that phase; the *samling*, which is never authored, opens
 *      the guide.
 * Spec: PED-001, PED-003, UD-003, UD-004, UD-005, UD-009
 * Invariants:
 *   - Names and descriptions come only from content through `getStudioOverview` (D-083); nothing shows until it has
 *     loaded, and nothing when it fails, since the tiles are a shortcut, not the only way in.
 *   - Each tile is one link (no other control inside): its name is underlined as link text in near-black on its
 *     head's fill, a declared text pairing in both modes; the fill is decoration beside the name (UD-003).
 *   - A tile's colour follows its phase's key, never its place in the row (D-199).
 *   - A tile rises only where the device does not ask for less motion (`motion-safe:`, UD-009); its shadow deepens
 *     everywhere. Both follow the pointer on the list item, which stays where it is; a press on the strip a raised
 *     tile leaves below still opens its page (UD-005).
 *   - A focused tile keeps both rings of the focus indicator over its shadow (UD-004).
 *   - No counts: activities per phase wait for a step of their own (D-183).
 * Collaborators: ./PortalHome.tsx, ../../api/studioApi.ts, ../../config/paths.ts (`catalogueHref`, `GUIDE_PATH`),
 *   ../../components/signalColours.ts, ../../styles/pointerTouches.css (`.section-heading`, `.tile-link`).
 * Tests: apps/web/test/features/StartPageLook.test.tsx, apps/web/test/features/SignalColours.test.tsx,
 *   apps/server/a11y/pointerTouches.a11y.test.ts
 */
'use client';

import type { StudioOverview } from '@hvl-interaktiv/api-contract';
import Link from 'next/link';
import { useEffect, useId, useState } from 'react';
import { getStudioOverview } from '../../api/studioApi';
import { phaseSignal } from '../../components/signalColours';
import { catalogueHref, GUIDE_PATH } from '../../config/paths';
import { useLocale } from '../../i18n/LocaleContext';
import { t } from '../../i18n/translate';

/** One tile: where it leads and its words. */
interface Tile {
  readonly key: string;
  readonly href: string;
  readonly name: string;
  readonly description: string;
}

/**
 * A tile's shape and its pointer touches, read from its list item (`group`), which does not move: a deeper shadow,
 * and a 2 px rise only without a reduced-motion wish; while raised, its link reaches over the strip it leaves
 * (`tile-link`, UD-005). A11Y: UD-004: its shadow would hide the focus ring's inner ring, so the focused tile draws
 * both, with the deeper shadow under the pointer.
 */
const TILE =
  'tile-link relative flex h-full flex-col gap-2 rounded-card bg-hvl-surface p-5 text-hvl-ink no-underline shadow-card group-hover:shadow-card-raised focus-visible:[box-shadow:var(--hvl-focus-shadow),var(--hvl-shadow-card)] group-hover:focus-visible:[box-shadow:var(--hvl-focus-shadow),var(--hvl-shadow-card-raised)] motion-safe:transition-[translate] motion-safe:group-hover:-translate-y-0.5';

/** A tile's head, across its top edge; its fill comes from the phase. */
const HEAD = '-mx-5 -mt-5 rounded-t-card px-5 py-3 text-lg font-bold underline';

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
  return [...(first ? [first] : []), anchor, ...rest];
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
      <h2 id={headingId} className="section-heading">
        {t('home.phasesHeading', locale)}
      </h2>
      <p className="mt-0 mb-5 max-w-measure">{t('home.phasesIntro', locale)}</p>
      <ul className="m-0 grid list-none grid-cols-[repeat(auto-fit,minmax(min(13rem,100%),1fr))] gap-4 p-0">
        {tilesOf(overview, locale).map((tile) => (
          <li key={tile.key} className="group">
            <Link href={tile.href} className={TILE}>
              <span className={`${HEAD} ${phaseSignal(tile.key)?.fill ?? 'text-hvl-primary-dark'}`}>
                {tile.name}
              </span>
              <span className="text-hvl-ink-muted">{tile.description}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
