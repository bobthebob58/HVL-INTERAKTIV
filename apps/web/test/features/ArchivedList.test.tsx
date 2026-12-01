/**
 * Tests the start page's «Arkivert» section (D-181): an author sees their archived activities with the day each will
 * be removed and «Hent fram att»; a restore asks the server once, says so in the status region and brings the
 * activity back to the list, and a second press before the lists come again sends nothing; a refused one is shown
 * in words with ✗; the start page says once when an activity was just archived; a learner is not asked for the
 * archive, and an author with nothing archived sees no section.
 *
 * Spec: PROD-016, UD-006
 */
// @vitest-environment jsdom
import type { ContentSummary } from '@hvl-interaktiv/api-contract';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { PortalHome } from '../../src/features/portal/PortalHome';
import { errorBody, fakeFetch, type FakeAnswer, type FakeRoutes } from '../support/fakeFetch';

const ID = '7d3c1a8e-5b2f-4c1d-9e8f-0a1b2c3d4e5f';
const session = (roles: string[]) => ({
  status: 200,
  body: { roles, locale: 'nn', hvlMember: true, studentAuthor: false, csrfToken: 'csrf-1' },
});
const ARCHIVED = {
  id: ID,
  title: 'Celler og vev',
  archivedAt: '2026-12-01T10:00:00.000Z',
  removeAfter: '2026-12-31T10:00:00.000Z',
};
const LIVE: ContentSummary = {
  id: ID,
  title: 'Celler og vev',
  mainLibrary: 'H5P.MultiChoice',
  status: 'published',
  visibility: 'private',
  updatedAt: '2026-10-23T10:00:00.000Z',
  publishedAt: '2026-10-23T10:00:00.000Z',
  role: 'owner',
};

const start = (routes: FakeRoutes) => {
  const requests = fakeFetch({ 'GET /auth/session': session(['author']), ...routes });
  render(<PortalHome />);
  return requests;
};

describe('[PROD-016] the start page’s archive', () => {
  afterEach(() => window.history.replaceState({}, '', '/'));

  it('[PROD-016] lists each archived activity with the day it will be removed and «Hent fram att»', async () => {
    // Arrange
    start({
      'GET /api/content': { status: 200, body: { items: [] } },
      'GET /api/archived-content': { status: 200, body: { items: [ARCHIVED] } },
    });
    // Act
    const section = await screen.findByRole('region', { name: 'Arkivert' });
    // Assert
    expect(within(section).getByText('Celler og vev')).toBeTruthy();
    expect(section.textContent).toMatch(/Blir sletta .*31\. desember 2026/);
    expect(within(section).getByRole('button', { name: 'Hent fram att «Celler og vev»' })).toBeTruthy();
    expect(within(section).queryByRole('link', { name: 'Celler og vev' })).toBeNull();
  });

  it('[PROD-016] a restore asks once, says so, brings the activity back to the list and moves focus to it', async () => {
    // Arrange
    window.history.replaceState({}, '', '/?arkivert=1');
    let restored = false;
    const requests = start({
      'GET /api/content': () => ({ status: 200, body: { items: restored ? [LIVE] : [] } }),
      'GET /api/archived-content': () => ({ status: 200, body: { items: restored ? [] : [ARCHIVED] } }),
      [`POST /api/content/${ID}/restore`]: () => ((restored = true), { status: 204 }),
    });
    // Act: two quick presses
    const button = await screen.findByRole('button', { name: 'Hent fram att «Celler og vev»' });
    fireEvent.click(button);
    fireEvent.click(button);
    // Assert
    expect(await screen.findByRole('link', { name: 'Celler og vev' })).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Aktivitetane dine' }));
    await waitFor(() => expect(screen.queryByRole('region', { name: 'Arkivert' })).toBeNull());
    expect(screen.getByText('«Celler og vev» er henta fram att.')).toBeTruthy();
    expect(screen.queryByText(/Aktiviteten er arkivert\./)).toBeNull();
    const posts = requests.filter((r) => r.method === 'POST');
    expect(posts.map((r) => [r.path, r.headers['x-csrf-token']])).toEqual([
      [`/api/content/${ID}/restore`, 'csrf-1'],
    ]);
  });

  it('[PROD-016] a second press after the restore is answered, before the lists come again, sends nothing', async () => {
    // Arrange: the archive's second answer waits until the test lets it go
    let calls = 0;
    let release: () => void = () => undefined;
    const later = new Promise<FakeAnswer>(
      (resolve) => (release = () => resolve({ status: 200, body: { items: [] } })),
    );
    const requests = start({
      'GET /api/content': { status: 200, body: { items: [] } },
      'GET /api/archived-content': () =>
        (calls += 1) === 1 ? { status: 200, body: { items: [ARCHIVED] } } : later,
      [`POST /api/content/${ID}/restore`]: { status: 204 },
    });
    const button = await screen.findByRole('button', { name: 'Hent fram att «Celler og vev»' });
    // Act
    fireEvent.click(button);
    await screen.findByText('«Celler og vev» er henta fram att.');
    await waitFor(() => expect(calls).toBe(2));
    fireEvent.click(button);
    release();
    // Assert
    await waitFor(() => expect(screen.queryByRole('region', { name: 'Arkivert' })).toBeNull());
    expect(requests.filter((r) => r.method === 'POST')).toHaveLength(1);
  });

  it('[PROD-016] a refused restore is shown in words with ✗, and the activity stays under «Arkivert»', async () => {
    // Arrange
    start({
      'GET /api/content': { status: 200, body: { items: [] } },
      'GET /api/archived-content': { status: 200, body: { items: [ARCHIVED] } },
      [`POST /api/content/${ID}/restore`]: {
        status: 404,
        body: errorBody(404, 'hvl:activity-unavailable', 'Aktiviteten finst ikkje.'),
      },
    });
    // Act
    fireEvent.click(await screen.findByRole('button', { name: 'Hent fram att «Celler og vev»' }));
    // Assert
    expect((await screen.findByRole('alert')).textContent).toBe('✗ Aktiviteten finst ikkje.');
    expect(screen.getByRole('region', { name: 'Arkivert' })).toBeTruthy();
  });

  it('[PROD-016] after an archive the start page says once where the activity went', async () => {
    // Arrange
    window.history.replaceState({}, '', '/?arkivert=1');
    // Act
    start({
      'GET /api/content': { status: 200, body: { items: [] } },
      'GET /api/archived-content': { status: 200, body: { items: [ARCHIVED] } },
    });
    // Assert
    expect(await screen.findByText(/Aktiviteten er arkivert\./)).toBeTruthy();
    await waitFor(() => expect(window.location.search).toBe(''));
  });

  it('[PROD-016] an author with nothing archived sees no section', async () => {
    // Arrange
    const requests = start({
      'GET /api/content': { status: 200, body: { items: [LIVE] } },
      'GET /api/archived-content': { status: 200, body: { items: [] } },
    });
    // Act
    await screen.findByRole('link', { name: 'Celler og vev' });
    // Assert
    expect(screen.queryByRole('region', { name: 'Arkivert' })).toBeNull();
    expect(requests.some((r) => r.path === '/api/archived-content')).toBe(true);
  });

  it('[PROD-016] a learner’s start page does not ask for the archive', async () => {
    // Arrange
    const requests = fakeFetch({
      'GET /auth/session': session(['learner']),
      'GET /api/content': { status: 200, body: { items: [] } },
    });
    // Act
    render(<PortalHome />);
    await screen.findByText('Du er logga inn som student. Aktivitetane dine finn du i Canvas.');
    // Assert
    expect(requests.some((r) => r.path === '/api/archived-content')).toBe(false);
  });
});
