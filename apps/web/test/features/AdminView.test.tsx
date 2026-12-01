/**
 * Tests the admin page `/admin` (D-182): only an admin gets the list; it is a table of every activity with its
 * owner's name, its state (a word, with the removal day for an archived one) and its last change; the search and the
 * pages ask the server; a hand-over picks the new owner with the admin people search, names what it means and says
 * when it is done; an admin archives with the Canvas question and restores in one press; a refusal is shown until
 * the next action, and a later page that comes back empty goes back to the last page.
 *
 * Spec: PROD-017, PROD-016, UD-006, UD-008
 */
// @vitest-environment jsdom
import '../support/dialogShim';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ADMIN_CONTENT_PAGE_SIZE } from '@hvl-interaktiv/api-contract';
import { ADMIN_PAGE_SIZE } from '../../src/api/adminApi';
import { AdminView } from '../../src/features/admin/AdminView';
import { confirmQuestion } from '../support/confirmQuestion';
import { errorBody, fakeFetch, type FakeRoutes } from '../support/fakeFetch';

const ID = '7d3c1a8e-5b2f-4c1d-9e8f-0a1b2c3d4e5f';
const OTHER = '0192f0c4-0000-7000-8000-00000000c002';
const KARI = { userId: '0192f0c4-0000-7000-8000-00000000b002', displayName: 'Kari Kollega' };
const session = (roles: string[]) => ({
  status: 200,
  body: { roles, locale: 'nn', hvlMember: true, studentAuthor: false, csrfToken: 'csrf-1' },
});
const LIVE = {
  id: ID,
  title: 'Celler og vev',
  ownerName: 'Eva Eigar',
  status: 'published',
  archivedAt: null,
  removeAfter: null,
  updatedAt: '2026-11-30T10:00:00.000Z',
};
const GONE = {
  ...LIVE,
  id: OTHER,
  title: 'Gamal quiz',
  ownerName: null,
  status: 'draft',
  archivedAt: '2026-12-01T10:00:00.000Z',
  removeAfter: '2026-12-31T10:00:00.000Z',
};
const page = (items: unknown[], total = items.length, at = 1) => ({
  status: 200,
  body: { items, page: at, pageSize: 50, total },
});

const open = (routes: FakeRoutes, roles = ['learner', 'admin']) => {
  const requests = fakeFetch({ 'GET /auth/session': session(roles), ...routes });
  render(<AdminView />);
  return requests;
};

describe('[PROD-017] the admin page', () => {
  it('[PROD-017] counts the pages with the contract’s page size', () => {
    expect(ADMIN_PAGE_SIZE).toBe(ADMIN_CONTENT_PAGE_SIZE);
  });

  it('[PROD-017] someone who is not an admin is told so, and the list is never asked for', async () => {
    // Act
    const requests = open({}, ['author']);
    // Assert
    expect((await screen.findByRole('alert')).textContent).toBe('Berre administratorar kan opne denne sida.');
    expect(requests.some((r) => r.path.startsWith('/api/admin/'))).toBe(false);
  });

  it('[PROD-017] a table shows each activity’s title, owner, state in words and last change', async () => {
    // Act
    open({ 'GET /api/admin/content': page([LIVE, GONE]) });
    // Assert
    const table = await screen.findByRole('table', { name: 'Alle aktivitetar (2)' });
    const rows = within(table).getAllByRole('row').slice(1);
    expect(within(rows[0]!).getByRole('rowheader').textContent).toBe('Celler og vev');
    expect(rows[0]!.textContent).toContain('Eva Eigar');
    expect(rows[0]!.textContent).toContain('Publisert');
    expect(rows[1]!.textContent).toContain('Ukjent namn');
    expect(rows[1]!.textContent).toMatch(/Arkivert, blir sletta .*31\. desember 2026/);
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((cell) => cell.textContent),
    ).toEqual(['Tittel', 'Eigar', 'Status', 'Sist endra', 'Handlingar']);
  });

  it('[PROD-017] the search and the next page ask the server', async () => {
    // Arrange
    const requests = open({
      'GET /api/admin/content': page([LIVE], 51),
      'GET /api/admin/content?q=kari': page([LIVE], 1),
      'GET /api/admin/content?page=2': page([GONE], 51, 2),
    });
    await screen.findByRole('table');
    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Neste side' }));
    await screen.findByText('Gamal quiz');
    fireEvent.change(screen.getByLabelText('Søk etter tittel eller eigar'), { target: { value: ' kari ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Søk' }));
    // Assert
    await waitFor(() => expect(requests.at(-1)?.path).toBe('/api/admin/content?q=kari'));
    // WHY: jsdom gives `<search>` no role yet; browsers make it the search landmark.
    expect(document.querySelector('search form')).toBeTruthy();
    expect(requests.map((r) => r.path)).toContain('/api/admin/content?page=2');
  });

  it('[PROD-017] a hand-over finds the colleague, says what it means and reports when it is done', async () => {
    // Arrange
    const requests = open({
      'GET /api/admin/content': page([LIVE]),
      'GET /api/admin/people?q=Kari': { status: 200, body: { people: [KARI] } },
      [`POST /api/admin/content/${ID}/owner`]: { status: 200, body: { ownerName: 'Kari Kollega' } },
    });
    // Act
    fireEvent.click(await screen.findByRole('button', { name: 'Overlat «Celler og vev»' }));
    const dialog = screen.getByRole('dialog', { name: 'Overlate «Celler og vev»' });
    const said = dialog.textContent ?? '';
    fireEvent.change(within(dialog).getByLabelText('Søk etter tilsette ved HVL'), {
      target: { value: 'Kari' },
    });
    const give = await within(dialog).findByRole(
      'button',
      { name: 'Gi til Kari Kollega' },
      { timeout: 2000 },
    );
    fireEvent.click(give);
    fireEvent.click(give);
    // Assert
    expect(said).toContain('mistar tilgangen');
    expect(await screen.findByText('«Celler og vev» er overlaten til Kari Kollega.')).toBeTruthy();
    const posts = requests.filter((r) => r.method === 'POST');
    expect(posts.map((post) => [post.path, post.body, post.headers['x-csrf-token']])).toEqual([
      [`/api/admin/content/${ID}/owner`, { userId: KARI.userId }, 'csrf-1'],
    ]);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('[PROD-016] an admin archives with the Canvas question, and restores an archived one in one press', async () => {
    // Arrange
    const requests = open({
      'GET /api/admin/content': page([LIVE, GONE]),
      [`GET /api/content/${ID}/canvas-courses`]: { status: 200, body: { count: 3 } },
      [`POST /api/content/${ID}/archive`]: { status: 204 },
      [`POST /api/content/${OTHER}/restore`]: { status: 204 },
    });
    // Act
    fireEvent.click(await screen.findByRole('button', { name: 'Arkiver «Celler og vev»' }));
    const asked = await screen.findByRole('dialog', { name: 'Arkivere «Celler og vev»?' });
    const said = asked.textContent ?? '';
    confirmQuestion('Arkiver');
    await screen.findByText('«Celler og vev» er arkivert.');
    const restoreButton = screen.getByRole('button', { name: 'Hent fram att «Gamal quiz»' });
    fireEvent.click(restoreButton);
    fireEvent.click(restoreButton);
    // Assert
    expect(said).toContain('Han er lagd inn i 3 emne i Canvas.');
    expect(await screen.findByText('«Gamal quiz» er henta fram att.')).toBeTruthy();
    expect(requests.filter((r) => r.method === 'POST').map((r) => r.path)).toEqual([
      `/api/content/${ID}/archive`,
      `/api/content/${OTHER}/restore`,
    ]);
  });

  it('[PROD-016] a refused restore is shown in words until the next action', async () => {
    // Arrange
    let refuse = true;
    const refusal = {
      status: 409,
      body: errorBody(409, 'hvl:content-changed', 'Aktiviteten blir endra no.'),
    };
    open({
      'GET /api/admin/content': page([GONE]),
      [`POST /api/content/${OTHER}/restore`]: () => (refuse ? ((refuse = false), refusal) : { status: 204 }),
    });
    const button = await screen.findByRole('button', { name: 'Hent fram att «Gamal quiz»' });
    // Act
    fireEvent.click(button);
    const shown = (await screen.findByRole('alert')).textContent;
    fireEvent.click(button);
    // Assert
    expect(shown).toBe('✗ Aktiviteten blir endra no.');
    await screen.findByText('«Gamal quiz» er henta fram att.');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('[PROD-017] a later page that comes back empty goes back to the last page with activities', async () => {
    // Arrange
    const requests = open({
      'GET /api/admin/content': page([LIVE], 51),
      'GET /api/admin/content?page=2': page([], 50, 2),
    });
    await screen.findByRole('table');
    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Neste side' }));
    // Assert
    await waitFor(() => expect(requests.filter((r) => r.path === '/api/admin/content')).toHaveLength(2));
    expect(await screen.findByText('Celler og vev')).toBeTruthy();
  });
});
