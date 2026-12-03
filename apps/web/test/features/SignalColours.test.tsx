/**
 * Tests HVL's signal colours on the start page and the activity page (D-199): each activity card's band and type tag
 * take the colour of its type's family, a type outside the ten keeps the plain look, each phase tile's head takes its
 * phase's colour by the phase's key and not its place, the whole card is one link, and the activity page's header
 * shows the type and the phase as coloured tags. Every colour sits beside the name it marks; the section headings'
 * line and the Sjøgrønn edge of «Før du startar» are decoration beside written words.
 *
 * Spec: UD-001, UD-003, UD-005, PED-030
 */
// @vitest-environment jsdom
import type { ContentDetail, ContentSummary } from '@hvl-interaktiv/api-contract';
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { LearnerInfo } from '../../src/components/LearnerInfo';
import { ActivityView } from '../../src/features/activity/ActivityView';
import { PortalHome } from '../../src/features/portal/PortalHome';
import { AUTHORABLE_TYPES } from '../../src/i18n/contentTypeName';
import { typeSignal } from '../../src/components/signalColours';
import { fakeFetch } from '../support/fakeFetch';
import { OVERVIEW } from '../support/studioFixtures';

const ID = '7d3c1a8e-5b2f-4c1d-9e8f-0a1b2c3d4e5f';
const item = (n: number, title: string, mainLibrary: string): ContentSummary => ({
  id: ID.replace(/f$/, String(n)),
  title,
  mainLibrary,
  status: 'published',
  visibility: 'private',
  updatedAt: '2026-10-23T10:00:00.000Z',
  publishedAt: '2026-10-23T10:00:00.000Z',
  role: 'owner',
});
const ITEMS = [
  item(1, 'Spørsmål', 'H5P.MultiChoice'),
  item(2, 'Film', 'H5P.InteractiveVideo'),
  item(3, 'Kolonne om celler', 'H5P.Column'),
  item(4, 'Bilete', 'H5P.ImageHotspots'),
  item(5, 'Ukjend', 'H5P.Chart'),
];
/** The overview with the phases' order turned round, so a tile's place no longer follows its key. */
const TURNED = {
  ...OVERVIEW,
  phases: OVERVIEW.phases.map((phase) => ({ ...phase, order: 10 - phase.order })),
};

const openHome = () => {
  fakeFetch({
    'GET /auth/session': {
      status: 200,
      body: { roles: ['author'], locale: 'nn', hvlMember: true, studentAuthor: false, csrfToken: 'csrf-1' },
    },
    'GET /api/content': { status: 200, body: { items: ITEMS } },
    'GET /api/archived-content': { status: 200, body: { items: [] } },
    'GET /api/studio': { status: 200, body: TURNED },
  });
  render(<PortalHome />);
};

/** The card of a title, and the tag written beside its type's icon. */
const cardOf = async (title: string) => {
  const card = (await screen.findByRole('link', { name: title })).closest('article') as HTMLElement;
  return { card, tag: card.querySelector('.type-icon')?.nextElementSibling as HTMLElement };
};

describe('[UD-003] HVL’s signal colours (D-199)', () => {
  it('[UD-003] every one of the ten types belongs to a family with a colour', () => {
    // Act
    const missing = AUTHORABLE_TYPES.filter((type) => typeSignal(`H5P.${type} 1.0`) === undefined);
    // Assert
    expect(missing).toEqual([]);
    expect(typeSignal('H5P.Chart')).toBeUndefined();
  });

  it.each([
    ['Spørsmål', 'Fleirval', 'signal-light-blue'],
    ['Film', 'Interaktiv video', 'signal-yellow'],
    ['Kolonne om celler', 'Kolonne', 'signal-green'],
    ['Bilete', 'Bilete med klikkpunkt', 'brand-orange'],
  ])('[UD-003] the card «%s» has a band and a %s tag in %s', async (title, type, colour) => {
    // Act
    openHome();
    const { card, tag } = await cardOf(title);
    // Assert
    expect(card.className).toContain(`border-hvl-${colour}`);
    expect(card.classList.contains('card-band')).toBe(true);
    expect(tag.textContent).toBe(type);
    expect(tag.className).toContain(`bg-hvl-${colour}`);
    expect(tag.className).toContain('text-hvl-ink-on-signal');
  });

  it('[UD-003] a type outside the ten keeps the plain look: no band, no tag', async () => {
    // Act
    openHome();
    const { card, tag } = await cardOf('Ukjend');
    // Assert
    expect(card.className).not.toMatch(/border-hvl-(signal|brand)/);
    expect(card.classList.contains('card-band')).toBe(false);
    expect(tag.className).not.toMatch(/bg-hvl-/);
  });

  it('[UD-005] the title is the card’s one link, stretched over the whole card', async () => {
    // Act
    openHome();
    const { card } = await cardOf('Film');
    // Assert
    const links = within(card).getAllByRole('link');
    expect(links).toHaveLength(1);
    expect(card.querySelectorAll('a[href], button, input, select, textarea, [tabindex]')).toHaveLength(1);
    expect(links[0]?.classList.contains('card-link')).toBe(true);
    expect(card.classList.contains('relative')).toBe(true);
  });

  it('[UD-003] each phase tile’s head takes its phase’s colour by its key, not its place', async () => {
    // Act
    openHome();
    const section = (await screen.findByRole('heading', { name: 'Planlegg etter fasane' })).closest(
      'section',
    ) as HTMLElement;
    const heads = ['Etter', 'Samlinga', 'Mellom', 'Før'].map(
      (name) => within(section).getByText(name, { exact: true }).className,
    );
    // Assert: Etter comes first now, and is still Grønn
    expect(within(section).getAllByRole('link')[0]?.textContent).toMatch(/^Etter/);
    expect(heads.map((head) => /bg-hvl-([a-z-]+)/.exec(head)?.[1])).toEqual([
      'signal-green',
      'signal-yellow',
      'brand-orange',
      'signal-light-blue',
    ]);
    expect(heads.every((head) => head.includes('text-hvl-ink-on-signal'))).toBe(true);
    expect(heads.every((head) => head.split(' ').includes('underline'))).toBe(true);
  });
});

describe('[UD-003] decoration beside the words (D-199)', () => {
  it('[UD-003] the start page’s section headings carry the short Sjøgrønn line', async () => {
    // Act
    openHome();
    const headings = await Promise.all(
      ['Aktivitetane dine', 'Planlegg etter fasane'].map((name) => screen.findByRole('heading', { name })),
    );
    // Assert
    expect(headings.map((heading) => heading.classList.contains('section-heading'))).toEqual([true, true]);
  });

  it('[UD-003] «Før du startar» has a Sjøgrønn left edge', () => {
    // Act
    render(<LearnerInfo estimatedStudentMinutes={20} learnerPurpose="Du øver." language="nn" />);
    const box = screen.getByRole('region', { name: 'Før du startar' });
    // Assert
    expect(box.className.split(' ')).toEqual(
      expect.arrayContaining(['border-l-8', 'border-l-hvl-brand-sea-green']),
    );
  });
});

describe('[PED-030] the activity page’s coloured tags (D-199)', () => {
  const DETAIL: ContentDetail = {
    ...item(1, 'Celler og vev', 'H5P.QuestionSet'),
    id: ID,
    mayEdit: true,
    mayPublish: true,
  };

  it('[UD-003] the type and the phase are tags in their colours, each with its name', async () => {
    // Arrange
    fakeFetch({
      'GET /auth/session': { status: 200, body: { roles: ['author'], locale: 'nn', csrfToken: 'csrf-1' } },
      [`GET /api/content/${ID}`]: { status: 200, body: DETAIL },
      [`GET /api/content/${ID}/findings`]: {
        status: 200,
        body: { updatedAt: DETAIL.updatedAt, findings: [] },
      },
      [`GET /api/content/${ID}/learning-design`]: {
        status: 200,
        body: { contentId: ID, phase: 'underveis', learningOutcomes: [], updatedAt: DETAIL.updatedAt },
      },
      'GET /api/studio': { status: 200, body: OVERVIEW },
      'GET /api/me': {
        status: 200,
        body: { kind: 'portal', locale: 'nn', roles: ['author'], dismissedNotices: [] },
      },
    });
    // Act
    render(<ActivityView contentId={ID} />);
    const badges = await screen.findByRole('list', { name: 'Om aktiviteten' });
    const phase = (await within(badges).findByText('Mellom')).closest('li') as HTMLElement;
    const type = within(badges).getByText('Spørsmålssett').closest('li') as HTMLElement;
    // Assert
    expect(type.className).toContain('bg-hvl-signal-light-blue');
    expect(phase.className).toContain('bg-hvl-brand-orange');
    for (const tag of [type, phase]) expect(tag.className).toContain('text-hvl-ink-on-signal');
    expect(type.querySelector('.type-icon')?.classList.contains('type-icon-on-signal')).toBe(true);
  });
});
