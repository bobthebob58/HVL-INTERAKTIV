/**
 * Tests the activity page's header in the warmer look (D-183): a breadcrumb back to «Aktivitetane dine» with the
 * activity as the current page, the title as the page's one `h1`, and a row of badges that says the status, the content
 * type in words beside its icon, and the phase when the author has set one.
 *
 * Spec: UD-001, UD-003, UD-006, PED-030
 */
// @vitest-environment jsdom
import type { ContentDetail } from '@hvl-interaktiv/api-contract';
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ActivityView } from '../../src/features/activity/ActivityView';
import { fakeFetch } from '../support/fakeFetch';
import { OVERVIEW } from '../support/studioFixtures';

const ID = '7d3c1a8e-5b2f-4c1d-9e8f-0a1b2c3d4e5f';
const DETAIL: ContentDetail = {
  id: ID,
  title: 'Celler og vev',
  mainLibrary: 'H5P.QuestionSet',
  status: 'published',
  visibility: 'private',
  updatedAt: '2026-10-23T10:00:00.000Z',
  publishedAt: '2026-10-23T10:00:00.000Z',
  role: 'owner',
  mayEdit: true,
  mayPublish: true,
};

const open = (phase: string | undefined, detail: ContentDetail = DETAIL) => {
  const requests = fakeFetch({
    'GET /auth/session': { status: 200, body: { roles: ['author'], locale: 'nn', csrfToken: 'csrf-1' } },
    [`GET /api/content/${ID}`]: { status: 200, body: detail },
    [`GET /api/content/${ID}/findings`]: { status: 200, body: { updatedAt: DETAIL.updatedAt, findings: [] } },
    [`GET /api/content/${ID}/learning-design`]: {
      status: 200,
      body: { contentId: ID, phase, learningOutcomes: [], updatedAt: DETAIL.updatedAt },
    },
    'GET /api/studio': { status: 200, body: OVERVIEW },
    'GET /api/me': {
      status: 200,
      body: { kind: 'portal', locale: 'nn', roles: ['author'], dismissedNotices: [] },
    },
  });
  render(<ActivityView contentId={ID} />);
  return requests;
};

describe('[UD-001] the activity page’s header', () => {
  it('[UD-006] a breadcrumb leads back to «Aktivitetane dine», with the activity as the current page', async () => {
    // Act
    open(undefined);
    // Assert
    const trail = await screen.findByRole('navigation', { name: 'Her er du' });
    const links = within(trail).getAllByRole('link');
    expect(links.map((link) => [link.textContent, link.getAttribute('aria-current')])).toEqual([
      ['Aktivitetane dine', null],
      ['Celler og vev', 'page'],
    ]);
    expect(links[0]?.getAttribute('href')).toBe('/');
    expect(trail.querySelector('ol')).toBeTruthy();
  });

  it('[UD-003] the badges say the status and the type in words, the type beside its hidden icon', async () => {
    // Act
    open(undefined);
    // Assert
    const heading = await screen.findByRole('heading', { level: 1, name: 'Celler og vev' });
    const badges = screen.getByRole('list', { name: 'Om aktiviteten' });
    expect(within(badges).getByText('Publisert', { exact: false })).toBeTruthy();
    expect(within(badges).getByText('Spørsmålssett')).toBeTruthy();
    expect(badges.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
    expect(heading).toBeTruthy();
  });

  it('[PED-030] the phase is a badge when the author has set one', async () => {
    // Act
    open('etterarbeid');
    // Assert
    const badges = await screen.findByRole('list', { name: 'Om aktiviteten' });
    expect(await within(badges).findByText('Etter')).toBeTruthy();
  });

  it('[PED-030] someone who may not edit gets no phase badge, and the learning design is not asked for', async () => {
    // Act
    const requests = open('etterarbeid', { ...DETAIL, mayEdit: false, mayPublish: false, role: null });
    // Assert
    const badges = await screen.findByRole('list', { name: 'Om aktiviteten' });
    expect(within(badges).getAllByRole('listitem')).toHaveLength(2);
    expect(within(badges).queryByText('Etter')).toBeNull();
    expect(requests.map((request) => request.path)).not.toContain(`/api/content/${ID}/learning-design`);
  });
});
