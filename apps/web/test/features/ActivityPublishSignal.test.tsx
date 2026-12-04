/**
 * Tests that the activity page tells the page frame when its activity has just been published (D-201), so a tab
 * that came from the Canvas picker can say to go back to Canvas: once, when the activity the page reloads has turned
 * from a draft to published; never for an activity that was published when the page opened.
 *
 * Spec: PROD-001, LTI-005
 */
// @vitest-environment jsdom
import type { ContentDetail } from '@hvl-interaktiv/api-contract';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ActivityView } from '../../src/features/activity/ActivityView';
import { CANVAS_PUBLISHED_EVENT } from '../../src/features/canvasReturn/useCanvasPublishedSignal';
import { CONTENT_SAVED } from '../../src/messaging/frameMessages';
import { fakeFetch, type FakeRoutes } from '../support/fakeFetch';

const ID = '7d3c1a8e-5b2f-4c1d-9e8f-0a1b2c3d4e5f';
const DRAFT: ContentDetail = {
  id: ID,
  title: 'Celler og vev',
  mainLibrary: 'H5P.Column',
  status: 'draft',
  visibility: 'private',
  updatedAt: '2026-10-23T10:00:00.000Z',
  publishedAt: null,
  role: 'owner',
  mayEdit: true,
  mayPublish: true,
};
const PUBLISHED: ContentDetail = { ...DRAFT, status: 'published', publishedAt: '2026-10-23T10:05:00.000Z' };

/** The page's routes; the activity is what `now()` says each time the page asks. */
const routes = (now: () => ContentDetail): FakeRoutes => ({
  'GET /auth/session': { status: 200, body: { roles: ['author'], locale: 'nn', csrfToken: 'csrf-1' } },
  [`GET /api/content/${ID}`]: () => ({ status: 200, body: now() }),
  [`GET /api/content/${ID}/findings`]: { status: 200, body: { updatedAt: DRAFT.updatedAt, findings: [] } },
  'GET /api/me': {
    status: 200,
    body: { kind: 'portal', locale: 'nn', roles: ['author'], dismissedNotices: [] },
  },
});

/** Opens the page on the editor tab, then has the page fetch the activity again, as after any save. */
async function openThenReload(first: ContentDetail, then: ContentDetail): Promise<ReturnType<typeof vi.fn>> {
  let current = first;
  const requests = fakeFetch(routes(() => current));
  const heard = vi.fn();
  window.addEventListener(CANVAS_PUBLISHED_EVENT, heard);
  render(<ActivityView contentId={ID} />);
  fireEvent.click(await screen.findByRole('tab', { name: 'Rediger' }));
  const frame = screen.getByTitle('Rediger: Celler og vev') as HTMLIFrameElement;
  const asked = requests.filter((request) => request.path === `/api/content/${ID}`).length;
  current = then;
  act(() => {
    window.dispatchEvent(
      new MessageEvent('message', {
        data: { type: CONTENT_SAVED, contentId: ID },
        origin: window.location.origin,
        source: frame.contentWindow,
      }),
    );
  });
  await waitFor(() =>
    expect(requests.filter((request) => request.path === `/api/content/${ID}`).length).toBe(asked + 1),
  );
  return heard;
}

describe('[PROD-001] the activity page tells a tab from Canvas of a publish', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('[PROD-001] once, when the activity it reloads has just been published', async () => {
    // Act
    const heard = await openThenReload(DRAFT, PUBLISHED);
    // Assert
    await waitFor(() => expect(heard).toHaveBeenCalledTimes(1));
  });

  it('[PROD-001] not for an activity that was published when the page opened', async () => {
    // Act
    const heard = await openThenReload(PUBLISHED, PUBLISHED);
    // Assert
    expect(heard).not.toHaveBeenCalled();
  });
});
