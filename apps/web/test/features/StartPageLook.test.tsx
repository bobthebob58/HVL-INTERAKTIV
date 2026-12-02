/**
 * Tests the start page's warmer look (D-183): a signed-in author is welcomed in a Mørk blå 2 band with the two ways to
 * start; each activity is a card whose title comes first in the reading order and that writes its content type beside
 * the type's icon; the phase tiles link to the pattern catalogue for each phase and the *samling* to the guide; every
 * drawing is hidden from screen readers; and a learner gets neither the ways to start nor the phase tiles, whose
 * overview is not even asked for.
 *
 * Spec: UD-001, UD-003, PED-001, PROD-003
 */
// @vitest-environment jsdom
import type { ContentSummary } from '@hvl-interaktiv/api-contract';
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PortalHome } from '../../src/features/portal/PortalHome';
import { fakeFetch } from '../support/fakeFetch';
import { OVERVIEW } from '../support/studioFixtures';

const ITEM: ContentSummary = {
  id: '7d3c1a8e-5b2f-4c1d-9e8f-0a1b2c3d4e5f',
  title: 'Celler og vev',
  mainLibrary: 'H5P.MultiChoice',
  status: 'published',
  visibility: 'private',
  updatedAt: '2026-10-23T10:00:00.000Z',
  publishedAt: '2026-10-23T10:00:00.000Z',
  role: 'owner',
};

const open = (roles: string[]) => {
  const requests = fakeFetch({
    'GET /auth/session': {
      status: 200,
      body: { roles, locale: 'nn', hvlMember: true, studentAuthor: false, csrfToken: 'csrf-1' },
    },
    'GET /api/content': { status: 200, body: { items: [ITEM] } },
    'GET /api/archived-content': { status: 200, body: { items: [] } },
    'GET /api/studio': { status: 200, body: OVERVIEW },
  });
  render(<PortalHome />);
  return requests;
};

describe('[UD-001] the start page’s warmer look', () => {
  it('[UD-001] an author is welcomed in the band with the two ways to start', async () => {
    // Act
    open(['author']);
    // Assert
    const heading = await screen.findByRole('heading', { level: 1, name: 'Velkomen tilbake' });
    const band = heading.closest('section') as HTMLElement;
    expect(within(band).getByRole('link', { name: 'Lag ny aktivitet' }).getAttribute('href')).toBe(
      '/aktivitet/ny',
    );
    expect(within(band).getByRole('link', { name: 'Finn eit mønster' }).getAttribute('href')).toBe(
      '/laeringsdesign#monsterkatalog',
    );
  });

  it('[UD-003] each activity is a card that writes its type beside the icon', async () => {
    // Act
    open(['author']);
    // Assert
    const link = await screen.findByRole('link', { name: 'Celler og vev' });
    const card = link.closest('article') as HTMLElement;
    const heading = within(card).getByRole('heading', { level: 3 });
    expect(heading.contains(link)).toBe(true);
    const icon = card.querySelector('.type-icon');
    expect(icon?.nextElementSibling?.textContent).toBe('Fleirval');
    const status = within(card).getByText('Publisert', { exact: false });
    // WHY: the heading comes before the status in the reading order, though the status is drawn above it.
    expect(heading.compareDocumentPosition(status) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(card.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('[PED-001] the phase tiles link to the catalogue for each phase, and the samling to the guide', async () => {
    // Act
    open(['author']);
    // Assert
    const section = (await screen.findByRole('heading', { name: 'Planlegg etter fasane' })).closest(
      'section',
    ) as HTMLElement;
    const links = within(section).getAllByRole('link');
    expect(
      links.map((link) => [link.textContent?.split('Kva')[0]?.split('Økta')[0], link.getAttribute('href')]),
    ).toEqual([
      ['Før', '/laeringsdesign?fase=forarbeid#monsterkatalog'],
      ['Samlinga', '/laeringsdesign'],
      ['Mellom', '/laeringsdesign?fase=underveis#monsterkatalog'],
      ['Etter', '/laeringsdesign?fase=etterarbeid#monsterkatalog'],
    ]);
  });

  it('[UD-001] every drawing on the page is hidden from screen readers', async () => {
    // Act
    open(['author']);
    await screen.findByRole('heading', { name: 'Planlegg etter fasane' });
    // Assert
    const drawings = [...document.querySelectorAll('svg')];
    expect(drawings.length).toBeGreaterThan(1);
    expect(drawings.filter((svg) => svg.getAttribute('aria-hidden') !== 'true')).toEqual([]);
  });

  it('[PROD-003] a learner gets neither the ways to start nor the phase tiles', async () => {
    // Act
    const requests = open(['learner']);
    await screen.findByText('Du er logga inn som student. Aktivitetane dine finn du i Canvas.');
    await screen.findByRole('link', { name: 'Celler og vev' });
    // Assert
    expect(screen.queryByRole('link', { name: 'Lag ny aktivitet' })).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Planlegg etter fasane' })).toBeNull();
    expect(requests.map((request) => request.path)).not.toContain('/api/studio');
  });
});
