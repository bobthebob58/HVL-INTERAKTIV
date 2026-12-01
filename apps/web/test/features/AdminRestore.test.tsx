/**
 * Tests restoring on the admin page `/admin` (D-181, D-182): a refused restore is shown in words with ✗ until the
 * next action; an activity past its removal day offers no «Hent fram att», since the server refuses it; and a second
 * press after the restore is answered, but before the list comes again, sends nothing.
 *
 * Spec: PROD-016, PROD-017, UD-006
 */
// @vitest-environment jsdom
import '../support/dialogShim';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { GONE, OTHER, openAdminPage, page } from '../support/adminPage';
import { errorBody, type FakeAnswer } from '../support/fakeFetch';

describe('[PROD-016] restoring on the admin page', () => {
  it('[PROD-016] a refused restore is shown in words until the next action', async () => {
    // Arrange
    let refuse = true;
    const refusal = {
      status: 409,
      body: errorBody(409, 'hvl:content-changed', 'Aktiviteten blir endra no.'),
    };
    openAdminPage({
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

  it('[PROD-016] an archived activity past its removal day offers no «Hent fram att»', async () => {
    // Arrange
    const expired = {
      ...GONE,
      archivedAt: '2000-01-01T10:00:00.000Z',
      removeAfter: '2000-01-31T10:00:00.000Z',
    };
    openAdminPage({ 'GET /api/admin/content': page([expired]) });
    // Act
    const row = within(await screen.findByRole('table')).getAllByRole('row')[1]!;
    // Assert
    expect(within(row).queryByRole('button', { name: /^Hent fram att/ })).toBeNull();
    expect(within(row).getByRole('button', { name: 'Overlat «Gamal quiz»' })).toBeTruthy();
  });

  it('[PROD-016] a second press after the restore is answered, before the list comes again, sends nothing', async () => {
    // Arrange: the list's second answer waits until the test lets it go
    let calls = 0;
    let release: () => void = () => undefined;
    const later = new Promise<FakeAnswer>((resolve) => (release = () => resolve(page([GONE]))));
    const requests = openAdminPage({
      'GET /api/admin/content': () => ((calls += 1) === 1 ? page([GONE]) : later),
      [`POST /api/content/${OTHER}/restore`]: { status: 204 },
    });
    const button = await screen.findByRole('button', { name: 'Hent fram att «Gamal quiz»' });
    // Act
    fireEvent.click(button);
    await screen.findByText('«Gamal quiz» er henta fram att.');
    await waitFor(() => expect(calls).toBe(2));
    fireEvent.click(button);
    release();
    // Assert
    await waitFor(() => expect(calls).toBe(2));
    expect(requests.filter((r) => r.method === 'POST')).toHaveLength(1);
  });
});
