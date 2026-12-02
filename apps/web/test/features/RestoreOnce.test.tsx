/**
 * Tests that a restore is sent once (D-190): while one is on its way, a list that arrives for another reason does not
 * free its button, on the start page and on the admin page; and a list of archived activities that could not be
 * fetched says so. The help page names the start page's button by its own text.
 *
 * Spec: PROD-016, PROD-017, UD-003
 */
// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PortalHome } from '../../src/features/portal/PortalHome';
import en from '../../src/i18n/locales/en.json';
import nb from '../../src/i18n/locales/nb.json';
import nn from '../../src/i18n/locales/nn.json';
import { GONE, OTHER, openAdminPage, page } from '../support/adminPage';
import { fakeFetch, type FakeAnswer } from '../support/fakeFetch';

const A = '7d3c1a8e-5b2f-4c1d-9e8f-0a1b2c3d4e5f';
const B = '0192f0c4-0000-7000-8000-00000000c00b';
const archived = (id: string, title: string) => ({
  id,
  title,
  archivedAt: '2026-12-01T10:00:00.000Z',
  removeAfter: '2099-12-31T10:00:00.000Z',
});
const session = {
  status: 200,
  body: { roles: ['author'], locale: 'nn', hvlMember: true, studentAuthor: false, csrfToken: 'csrf-1' },
};
/** An answer that comes when the test lets it. */
const later = () => {
  let answer: (value: FakeAnswer) => void = () => undefined;
  const pending = new Promise<FakeAnswer>((resolve) => (answer = resolve));
  return { pending, answer };
};
const posts = (requests: { method: string; path: string }[], path: string) =>
  requests.filter((r) => r.method === 'POST' && r.path === path).length;

describe('[PROD-016] a restore is sent once', () => {
  it('[PROD-016] on the start page, another restore’s fresh list does not free a restore still on its way', async () => {
    // Arrange
    const slow = later();
    let restoredB = false;
    const requests = fakeFetch({
      'GET /auth/session': session,
      'GET /api/content': { status: 200, body: { items: [] } },
      'GET /api/archived-content': () => ({
        status: 200,
        body: { items: restoredB ? [archived(A, 'Celler')] : [archived(A, 'Celler'), archived(B, 'Vev')] },
      }),
      [`POST /api/content/${A}/restore`]: () => slow.pending,
      [`POST /api/content/${B}/restore`]: () => ((restoredB = true), { status: 204 }),
    });
    render(<PortalHome />);
    // Act
    fireEvent.click(await screen.findByRole('button', { name: 'Hent fram att «Celler»' }));
    fireEvent.click(screen.getByRole('button', { name: 'Hent fram att «Vev»' }));
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Hent fram att «Vev»' })).toBeNull());
    fireEvent.click(screen.getByRole('button', { name: 'Hent fram att «Celler»' }));
    slow.answer({ status: 204 });
    // Assert
    await screen.findByText('«Celler» er henta fram att.');
    expect(posts(requests, `/api/content/${A}/restore`)).toBe(1);
  });

  it('[PROD-017] on the admin page, a search’s fresh list does not free a restore still on its way', async () => {
    // Arrange
    const slow = later();
    const requests = openAdminPage({
      'GET /api/admin/content': page([GONE]),
      'GET /api/admin/content?q=quiz': page([GONE]),
      [`POST /api/content/${OTHER}/restore`]: () => slow.pending,
    });
    // Act
    fireEvent.click(await screen.findByRole('button', { name: 'Hent fram att «Gamal quiz»' }));
    fireEvent.change(screen.getByLabelText('Søk etter tittel eller eigar'), { target: { value: 'quiz' } });
    fireEvent.click(screen.getByRole('button', { name: 'Søk' }));
    await waitFor(() => expect(requests.at(-1)?.path).toBe('/api/admin/content?q=quiz'));
    await new Promise((resolve) => setTimeout(resolve, 20));
    fireEvent.click(screen.getByRole('button', { name: 'Hent fram att «Gamal quiz»' }));
    slow.answer({ status: 204 });
    // Assert
    await screen.findByText('«Gamal quiz» er henta fram att.');
    expect(posts(requests, `/api/content/${OTHER}/restore`)).toBe(1);
  });

  it('[UD-003] a list of archived activities that could not be fetched says so, in words', async () => {
    // Arrange
    fakeFetch({
      'GET /auth/session': session,
      'GET /api/content': { status: 200, body: { items: [] } },
      'GET /api/archived-content': { status: 500, body: {} },
    });
    // Act
    render(<PortalHome />);
    // Assert
    const said = await screen.findByText(
      'Klarte ikkje å hente dei arkiverte aktivitetane. Last sida på nytt.',
    );
    expect(said.closest('[role="alert"]')).toBeTruthy();
  });

  it.each([
    ['nn', nn],
    ['nb', nb],
    ['en', en],
  ] as const)(
    '[PROD-016] in %s the help page names the start page’s button by its own text',
    (_locale, texts) => {
      expect(texts.help.create2).toContain(texts.home.new);
    },
  );
});
