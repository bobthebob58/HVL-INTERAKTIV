/**
 * Tests where the keyboard focus goes on the admin page after an action removes the button that held it (D-190,
 * WCAG 2.4.3): to the row's first button while the row is still listed, to the table's caption when the row or a
 * paging button has gone, and to a refusal's message. The hand-over dialog's own repairs are in
 * AdminHandOver.test.tsx.
 *
 * Why: React can run a commit's passive effects (`useEffect`) in a later task, so a button can be pressed after its
 *      list is shown and before those effects have run. One test forces that order on every run, instead of waiting
 *      for a busy machine, and checks at the press that it was forced.
 * Spec: PROD-017, PROD-016, UD-006
 * Collaborators: ../support/adminPage.tsx (the page and its answers), ../support/commitOrder.tsx (forces the order),
 *   ../support/confirmQuestion.ts, ../support/fakeFetch.ts.
 */
// @vitest-environment jsdom
import '../support/dialogShim';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { GONE, ID, LIVE, OTHER, openAdminPage, page } from '../support/adminPage';
import { watchCommits } from '../support/commitOrder';
import { confirmQuestion } from '../support/confirmQuestion';
import { errorBody } from '../support/fakeFetch';

const KARI = { userId: '0192f0c4-0000-7000-8000-00000000b002', displayName: 'Kari Kollega' };
const ARCHIVED_NOW = {
  ...LIVE,
  archivedAt: '2099-12-01T10:00:00.000Z',
  removeAfter: '2099-12-31T10:00:00.000Z',
};
const focused = () => document.activeElement;
const caption = () => screen.getByRole('table').querySelector('caption');
/** Presses a button as a keyboard does: it has the focus when it is pressed. */
const press = (button: HTMLElement) => {
  button.focus();
  fireEvent.click(button);
};
const findGive = async (dialog: HTMLElement) => {
  fireEvent.change(within(dialog).getByLabelText('Søk etter tilsette ved HVL'), {
    target: { value: 'Kari' },
  });
  return within(dialog).findByRole('button', { name: 'Gi til Kari Kollega' }, { timeout: 2000 });
};

describe('[UD-006] focus on the admin page after an action', () => {
  it('[UD-006] after an archive the focus is on the row’s first button, since «Arkiver» has left the row', async () => {
    // Arrange
    let archived = false;
    openAdminPage({
      'GET /api/admin/content': () => page([archived ? ARCHIVED_NOW : LIVE, GONE]),
      [`GET /api/content/${ID}/canvas-courses`]: { status: 200, body: { count: 0 } },
      [`POST /api/content/${ID}/archive`]: () => ((archived = true), { status: 204 }),
    });
    // Act
    press(await screen.findByRole('button', { name: 'Arkiver «Celler og vev»' }));
    confirmQuestion('Arkiver');
    await screen.findByText(/Arkivert, blir sletta .*31\. desember 2099.*/, {
      selector: 'tr:first-of-type td',
    });
    // Assert
    await waitFor(() =>
      expect(focused()).toBe(screen.getByRole('button', { name: 'Overlat «Celler og vev»' })),
    );
  });

  it('[UD-006] after a restore the focus is on the row’s first button', async () => {
    // Arrange
    let restored = false;
    openAdminPage({
      'GET /api/admin/content': () =>
        page([restored ? { ...GONE, archivedAt: null, removeAfter: null } : GONE]),
      [`POST /api/content/${OTHER}/restore`]: () => ((restored = true), { status: 204 }),
    });
    // Act
    press(await screen.findByRole('button', { name: 'Hent fram att «Gamal quiz»' }));
    await screen.findByRole('button', { name: 'Arkiver «Gamal quiz»' });
    // Assert
    await waitFor(() => expect(focused()).toBe(screen.getByRole('button', { name: 'Overlat «Gamal quiz»' })));
  });

  it('[UD-006] when the row has left the list after a hand-over, the focus is on the table’s caption', async () => {
    // Arrange
    let handedOver = false;
    openAdminPage({
      'GET /api/admin/content': () => page(handedOver ? [GONE] : [LIVE, GONE]),
      'GET /api/admin/people?q=Kari': { status: 200, body: { people: [KARI] } },
      [`POST /api/admin/content/${ID}/owner`]: () => ((handedOver = true), { status: 200, body: {} }),
    });
    // Act
    press(await screen.findByRole('button', { name: 'Overlat «Celler og vev»' }));
    fireEvent.click(await findGive(screen.getByRole('dialog')));
    await waitFor(() => expect(screen.queryByText('Celler og vev')).toBeNull());
    // Assert
    await waitFor(() => expect(focused()).toBe(caption()));
    expect(caption()?.getAttribute('tabindex')).toBe('-1');
  });

  it('[UD-006] on the last page «Neste side» is gone, and the focus is on the table’s caption', async () => {
    // Arrange
    openAdminPage({
      'GET /api/admin/content': page([LIVE], 51),
      'GET /api/admin/content?page=2': page([GONE], 51, 2),
    });
    // Act
    press(await screen.findByRole('button', { name: 'Neste side' }));
    await screen.findByText('Gamal quiz');
    // Assert
    await waitFor(() => expect(focused()).toBe(caption()));
    expect(screen.queryByRole('button', { name: 'Neste side' })).toBeNull();
  });

  it('[UD-006] «Neste side» pressed before the list’s effects have run: the focus still lands on the table’s caption', async () => {
    // Arrange
    const watch = watchCommits();
    const atPress = { commits: 0, flushes: 0 };
    const pressOnceShown = () => {
      const next = screen.queryByRole('button', { name: 'Neste side' });
      if (!next) return void (watch.next = pressOnceShown);
      Object.assign(atPress, { commits: watch.commits, flushes: watch.flushes });
      next.focus();
      next.click();
    };
    watch.next = pressOnceShown;
    // Act
    openAdminPage(
      {
        'GET /api/admin/content': page([LIVE], 51),
        'GET /api/admin/content?page=2': page([GONE], 51, 2),
      },
      undefined,
      watch.wrap,
    );
    await screen.findByText('Gamal quiz');
    // Assert
    // WHY: fewer flushes than commits at the press shows that the order was forced.
    expect(atPress.flushes).toBeLessThan(atPress.commits);
    await waitFor(() => expect(focused()).toBe(caption()));
    expect(screen.queryByRole('button', { name: 'Neste side' })).toBeNull();
  });

  it('[UD-006] a refusal takes the focus to its message, so it is brought into view', async () => {
    // Arrange
    openAdminPage({
      'GET /api/admin/content': page([GONE]),
      [`POST /api/content/${OTHER}/restore`]: {
        status: 409,
        body: errorBody(409, 'hvl:content-changed', 'Aktiviteten vart endra. Prøv igjen.'),
      },
    });
    // Act
    press(await screen.findByRole('button', { name: 'Hent fram att «Gamal quiz»' }));
    const refusal = await screen.findByText('Aktiviteten vart endra. Prøv igjen.');
    // Assert
    await waitFor(() => expect(focused()).toBe(refusal.closest('[tabindex="-1"]')));
    expect(refusal.closest('[role="alert"]')).toBeTruthy();
  });

  it('[UD-006] when the list cannot be fetched after an action, the focus is on the message that says so', async () => {
    // Arrange
    let restored = false;
    openAdminPage({
      'GET /api/admin/content': () => (restored ? { status: 500, body: {} } : page([GONE])),
      [`POST /api/content/${OTHER}/restore`]: () => ((restored = true), { status: 204 }),
    });
    // Act
    press(await screen.findByRole('button', { name: 'Hent fram att «Gamal quiz»' }));
    const failed = await screen.findByText('Klarte ikkje å hente innhaldet. Last sida på nytt.');
    // Assert
    await waitFor(() => expect(focused()).toBe(failed));
    expect(failed.getAttribute('role')).toBe('alert');
  });
});
