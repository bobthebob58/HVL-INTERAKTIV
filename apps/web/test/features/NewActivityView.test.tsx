/**
 * Tests for the new-activity page: authors get the editor frame with the formative notice and a link to the help
 * page's section on choosing a type (D-198); after the first save the page goes to the new activity; while the editor
 * asks about a save the page around it is inert, and a new version is opened (D-248); learners and signed-out visitors
 * get an explanation instead.
 *
 * Spec: H5P-002, PROD-011, PROD-003, PROD-013, PROD-018, UD-006
 */
// @vitest-environment jsdom
import { act, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { NewActivityView } from '../../src/features/activity/NewActivityView';
import { CONTENT_COPIED, CONTENT_SAVED, MODAL_CLOSED, MODAL_OPEN } from '../../src/messaging/frameMessages';
import { errorBody, fakeFetch } from '../support/fakeFetch';

const ID = '7d3c1a8e-5b2f-4c1d-9e8f-0a1b2c3d4e5f';
const session = (roles: string[]) => ({ status: 200, body: { roles, locale: 'nn', csrfToken: 'csrf-1' } });
const ME = { status: 200, body: { kind: 'portal', locale: 'nn', roles: ['author'], dismissedNotices: [] } };

describe('[H5P-002] the new-activity page', () => {
  it('[PROD-003] frames the editor with the notice and goes to the activity after the first save', async () => {
    // Arrange
    fakeFetch({ 'GET /auth/session': session(['author']), 'GET /api/me': ME });
    const navigate = vi.fn();
    render(<NewActivityView navigate={navigate} />);
    const frame = (await screen.findByTitle('Lag ny aktivitet')) as HTMLIFrameElement;
    // WHY: the save listener is added in an effect after the frame renders, and findByTitle can resolve before that
    // effect runs (CI run 56 lost the message). The notice comes from a later render (after /api/me), so once it
    // shows, the listener is in place.
    expect(await screen.findByRole('region', { name: /Til undervegsvurdering/ })).toBeTruthy();
    // Act
    act(() => {
      window.dispatchEvent(
        new MessageEvent('message', {
          data: { type: CONTENT_SAVED, contentId: ID },
          origin: window.location.origin,
          source: frame.contentWindow,
        }),
      );
    });
    // Assert
    expect(frame.getAttribute('src')).toBe('/h5p/new');
    await waitFor(() => expect(navigate).toHaveBeenCalledWith(`/aktivitet/${ID}`));
    expect(screen.getByText('Opnar aktiviteten …')).toBeTruthy();
  });

  it('[PROD-013] while the editor asks about a save the page is out of reach; then the new version is opened', async () => {
    // Arrange: an author who stayed here after the first save can meet the question at the next one
    fakeFetch({ 'GET /auth/session': session(['author']), 'GET /api/me': ME });
    const navigate = vi.fn();
    render(<NewActivityView navigate={navigate} />);
    const frame = (await screen.findByTitle('Lag ny aktivitet')) as HTMLIFrameElement;
    await screen.findByRole('region', { name: /Til undervegsvurdering/ });
    const post = (data: object) =>
      act(() => {
        const { origin } = window.location;
        window.dispatchEvent(new MessageEvent('message', { data, origin, source: frame.contentWindow }));
      });
    const inert = () =>
      [screen.getByRole('heading', { level: 1 }), frame].map(
        (element) => element.closest('[inert]') !== null,
      );
    // Act
    post({ type: MODAL_OPEN });
    const during = inert();
    post({ type: MODAL_CLOSED });
    post({ type: CONTENT_COPIED, contentId: ID });
    // Assert
    expect([during, inert()]).toEqual([
      [true, false],
      [false, false],
    ]);
    expect(navigate).toHaveBeenCalledWith(`/aktivitet/${ID}?fane=edit`);
  });

  it('[PROD-018] links to the help page’s section on choosing a type, in a new tab', async () => {
    // Arrange
    fakeFetch({ 'GET /auth/session': session(['author']), 'GET /api/me': ME });
    // Act
    render(<NewActivityView navigate={vi.fn()} />);
    // Assert: a new tab, since the editor below the link holds work that is not saved yet
    const link = await screen.findByRole('link', { name: 'Kva type passar til kva? (opnar i ny fane)' });
    expect([link.getAttribute('href'), link.getAttribute('target'), link.getAttribute('rel')]).toEqual([
      '/hjelp?lang=nn#typar',
      '_blank',
      'noopener noreferrer',
    ]);
  });

  it('[H5P-002] a learner gets an explanation and no editor', async () => {
    fakeFetch({ 'GET /auth/session': session(['learner']) });
    render(<NewActivityView navigate={vi.fn()} />);
    expect((await screen.findByRole('alert')).textContent).toContain(
      'Berre tilsette og studentar med forfattarrolle',
    );
    expect(screen.queryByTitle('Lag ny aktivitet')).toBeNull();
  });

  it('[H5P-002] signed out: the login link returns to this page', async () => {
    fakeFetch({ 'GET /auth/session': { status: 401, body: errorBody(401, 'hvl:unauthenticated') } });
    render(<NewActivityView navigate={vi.fn()} />);
    expect((await screen.findByRole('link', { name: 'Logg inn med Feide' })).getAttribute('href')).toBe(
      '/auth/feide/login?returnTo=%2Faktivitet%2Fny',
    );
  });
});
