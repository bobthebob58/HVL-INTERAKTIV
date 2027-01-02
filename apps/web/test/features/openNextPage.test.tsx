/**
 * Tests that a page with an editor stops saying that it opens another page when the author has chosen to stay (D-248):
 * after the first save of a new activity, after «Lagre som ny versjon» (Save as a new version) on both pages, and
 * after «Lag ein kopi» (Make a copy), whose button can then be used again. What the page has said since then stays.
 *
 * Spec: UD-006, PROD-003, PROD-007, PROD-013
 */
// @vitest-environment jsdom
import type { ContentDetail } from '@hvl-interaktiv/api-contract';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ActivityView } from '../../src/features/activity/ActivityView';
import { NewActivityView } from '../../src/features/activity/NewActivityView';
import { STAYED_AFTER_MS } from '../../src/features/activity/openNextPage';
import { DuplicateButton } from '../../src/features/sharing/DuplicateButton';
import { t } from '../../src/i18n/translate';
import { CONTENT_COPIED, CONTENT_SAVED } from '../../src/messaging/frameMessages';
import { fakeFetch } from '../support/fakeFetch';

const ID = '7d3c1a8e-5b2f-4c1d-9e8f-0a1b2c3d4e5f';
const DETAIL: ContentDetail = {
  id: ID,
  title: 'Celler og vev',
  mainLibrary: 'H5P.MultiChoice',
  status: 'draft',
  visibility: 'private',
  updatedAt: '2026-10-29T10:00:00.000Z',
  publishedAt: null,
  role: 'owner',
  mayEdit: true,
  mayPublish: true,
};

/** The server as a signed-in author meets it. */
const signedIn = () =>
  fakeFetch({
    'GET /auth/session': { status: 200, body: { roles: ['author'], locale: 'nn', csrfToken: 'csrf-1' } },
    [`GET /api/content/${ID}`]: { status: 200, body: DETAIL },
    'GET /api/me': {
      status: 200,
      body: { kind: 'portal', locale: 'nn', roles: ['author'], dismissedNotices: [] },
    },
  });
/** What the page's status regions say. */
const statuses = () => screen.getAllByRole('status').map((region) => region.textContent?.trim());
const post = (frame: HTMLIFrameElement, type: string) =>
  act(() => {
    const data = { type, contentId: ID };
    const { origin } = window.location;
    window.dispatchEvent(new MessageEvent('message', { data, origin, source: frame.contentWindow }));
  });

describe('[UD-006] a page that opens another one', () => {
  afterEach(() => vi.useRealTimers());

  it.each([
    [
      'the new-activity page',
      (navigate: () => void) => <NewActivityView navigate={navigate} />,
      'Lag ny aktivitet',
      CONTENT_SAVED,
      t('newActivity.opening', 'nn'),
    ],
    [
      'the new-activity page after a new version',
      (navigate: () => void) => <NewActivityView navigate={navigate} />,
      'Lag ny aktivitet',
      CONTENT_COPIED,
      t('safeEditing.openingCopy', 'nn'),
    ],
    [
      'the activity page',
      (navigate: () => void) => <ActivityView contentId={ID} navigate={navigate} />,
      'Rediger: Celler og vev',
      CONTENT_COPIED,
      t('safeEditing.openingCopy', 'nn'),
    ],
  ])(
    '[UD-006] %s says so, and no more once the author has stayed',
    async (_what, view, title, type, text) => {
      // Arrange
      window.history.replaceState(null, '', '/?fane=edit');
      signedIn();
      const navigate = vi.fn();
      render(view(navigate));
      const frame = (await screen.findByTitle(title)) as HTMLIFrameElement;
      // WHY: the notice comes from a later render than the frame, so the page listens to the frame by then.
      await screen.findByRole('region', { name: /Til undervegsvurdering/ });
      vi.useFakeTimers();
      // Act
      post(frame, type);
      const opening = statuses();
      act(() => void vi.advanceTimersByTime(STAYED_AFTER_MS));
      // Assert
      expect(navigate).toHaveBeenCalledOnce();
      expect(opening).toContain(text);
      expect(statuses()).not.toContain(text);
    },
  );

  it('[UD-006] keeps the text about a save that the author makes after staying', async () => {
    // Arrange
    window.history.replaceState(null, '', '/?fane=edit');
    signedIn();
    render(<ActivityView contentId={ID} navigate={vi.fn()} />);
    const frame = (await screen.findByTitle('Rediger: Celler og vev')) as HTMLIFrameElement;
    await screen.findByRole('region', { name: /Til undervegsvurdering/ });
    vi.useFakeTimers();
    // Act
    post(frame, CONTENT_COPIED);
    post(frame, CONTENT_SAVED);
    const saved = statuses();
    await act(() => vi.advanceTimersByTimeAsync(STAYED_AFTER_MS));
    // Assert
    expect(saved).toContain(t('activity.saved', 'nn'));
    expect(statuses()).toContain(t('activity.saved', 'nn'));
  });

  it('[PROD-007] «Lag ein kopi» says so, and can be used again once the author has stayed', async () => {
    // Arrange
    fakeFetch({ [`POST /api/content/${ID}/duplicate`]: { status: 201, body: { contentId: ID } } });
    const [navigate, takeBack] = [vi.fn(), vi.fn()];
    const announce = vi.fn(() => takeBack);
    render(<DuplicateButton contentId={ID} announce={announce} navigate={navigate} />);
    const button = screen.getByRole('button', { name: 'Lag ein kopi' });
    vi.useFakeTimers();
    // Act
    fireEvent.click(button);
    await act(() => vi.advanceTimersByTimeAsync(1));
    const opening = [button.getAttribute('aria-disabled'), screen.queryByText(t('sharing.duplicated', 'nn'))];
    await act(() => vi.advanceTimersByTimeAsync(STAYED_AFTER_MS));
    // Assert
    expect(navigate).toHaveBeenCalledOnce();
    expect(opening).toEqual(['true', expect.any(HTMLElement)]);
    expect(button.getAttribute('aria-disabled')).toBeNull();
    expect(screen.queryByText(t('sharing.duplicated', 'nn'))).toBeNull();
    expect(announce).toHaveBeenLastCalledWith(t('sharing.duplicated', 'nn'));
    expect(takeBack).toHaveBeenCalledOnce();
  });
});
