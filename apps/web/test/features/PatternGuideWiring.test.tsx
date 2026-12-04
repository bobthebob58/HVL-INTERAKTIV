/**
 * Tests that the pattern's guidance is shown on «Rediger» to every editor (D-202): in the portal, where the activity's
 * learning design names the pattern, and in Canvas, where the launch names it, because a Canvas login may not read
 * the learning design. The pattern's public texts are fetched without the Canvas login. A learning design that
 * cannot be read shows no panel and leaves the editor, and for someone who may not edit it is not asked for.
 *
 * Spec: PED-012, LTI-006
 */
// @vitest-environment jsdom
import type { ContentDetail } from '@hvl-interaktiv/api-contract';
import { act, fireEvent, render, renderHook, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ActivityView } from '../../src/features/activity/ActivityView';
import { useActivityPatternId } from '../../src/features/activity/patternGuide/useActivityPatternId';
import { resetTakenLtikForTests } from '../../src/features/lti/ltikFromAddress';
import { LtiPlayView } from '../../src/features/lti/LtiPlayView';
import { fakeFetch } from '../support/fakeFetch';
import { DETAIL as PATTERN } from '../support/studioFixtures';

const ID = '7d3c1a8e-5b2f-4c1d-9e8f-0a1b2c3d4e5f';
const ACTIVITY: ContentDetail = {
  id: ID,
  title: 'Celler og vev',
  mainLibrary: 'H5P.DragText',
  status: 'draft',
  visibility: 'private',
  updatedAt: '2026-10-23T10:00:00.000Z',
  publishedAt: null,
  role: 'owner',
  mayEdit: true,
  mayPublish: true,
};
const PATTERN_ROUTE = { 'GET /api/studio/patterns/fixture-terms': { status: 200, body: PATTERN } };
const ME = (kind: string) => ({
  status: 200,
  body: { kind, locale: 'nn', roles: ['author'], dismissedNotices: [] },
});

/** The guidance panel once it has arrived. */
const guide = async () => within(await screen.findByRole('group'));

describe('[PED-012] the pattern’s guidance on «Rediger»', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    resetTakenLtikForTests();
    window.history.replaceState(null, '', '/');
  });

  it('[PED-012] in the portal, the learning design names the pattern', async () => {
    // Arrange
    fakeFetch({
      'GET /auth/session': { status: 200, body: { roles: ['author'], locale: 'nn', csrfToken: 'csrf-1' } },
      [`GET /api/content/${ID}`]: { status: 200, body: ACTIVITY },
      [`GET /api/content/${ID}/findings`]: {
        status: 200,
        body: { updatedAt: ACTIVITY.updatedAt, findings: [] },
      },
      [`GET /api/content/${ID}/learning-design`]: {
        status: 200,
        body: {
          contentId: ID,
          patternId: 'fixture-terms',
          learningOutcomes: [],
          updatedAt: ACTIVITY.updatedAt,
        },
      },
      'GET /api/me': ME('portal'),
      ...PATTERN_ROUTE,
    });
    render(<ActivityView contentId={ID} />);
    // Act
    fireEvent.click(await screen.findByRole('tab', { name: 'Rediger' }));
    // Assert
    expect((await guide()).getByRole('heading', { level: 2, name: 'Mønster fixture-terms' })).toBeTruthy();
    expect(screen.getByTitle('Rediger: Celler og vev')).toBeTruthy();
  });

  it('[PED-012] in Canvas, the launch names the pattern, and the pattern is read without the Canvas login', async () => {
    // Arrange
    window.history.replaceState(null, '', '/app/play?ltik=abc');
    const requests = fakeFetch({ 'GET /api/me': ME('lti'), ...PATTERN_ROUTE });
    render(
      <LtiPlayView
        launch={{
          contentId: ID,
          title: 'Celler og vev',
          mayEdit: true,
          locale: 'nn',
          patternId: 'fixture-terms',
        }}
      />,
    );
    // Act
    fireEvent.click(screen.getByRole('tab', { name: 'Rediger' }));
    // Assert
    expect((await guide()).getByRole('heading', { level: 2, name: 'Mønster fixture-terms' })).toBeTruthy();
    const read = requests.find((request) => request.path === '/api/studio/patterns/fixture-terms');
    expect(read?.headers.Authorization).toBeUndefined();
    expect(requests.map((request) => request.path)).not.toContain(`/api/content/${ID}/learning-design`);
  });

  it('[PED-012] in the portal, a learning design that cannot be read shows no panel, and the editor stays', async () => {
    // Arrange
    const requests = fakeFetch({
      'GET /auth/session': { status: 200, body: { roles: ['author'], locale: 'nn', csrfToken: 'csrf-1' } },
      [`GET /api/content/${ID}`]: { status: 200, body: ACTIVITY },
      [`GET /api/content/${ID}/findings`]: {
        status: 200,
        body: { updatedAt: ACTIVITY.updatedAt, findings: [] },
      },
      [`GET /api/content/${ID}/learning-design`]: { status: 500, body: { errorCode: 'hvl:internal' } },
      'GET /api/me': ME('portal'),
      ...PATTERN_ROUTE,
    });
    render(<ActivityView contentId={ID} />);
    // Act
    fireEvent.click(await screen.findByRole('tab', { name: 'Rediger' }));
    await waitFor(() =>
      expect(requests.map((request) => request.path)).toContain(`/api/content/${ID}/learning-design`),
    );
    await act(async () => undefined);
    // Assert
    expect(screen.getByTitle('Rediger: Celler og vev')).toBeTruthy();
    expect(document.querySelector('details')).toBeNull();
    expect(requests.map((request) => request.path)).not.toContain('/api/studio/patterns/fixture-terms');
  });

  it('[PED-012] for someone who may not edit, the learning design is not asked for', async () => {
    // Arrange
    const requests = fakeFetch({});
    // Act
    const { result } = renderHook(() => useActivityPatternId({ ...ACTIVITY, mayEdit: false }));
    await act(async () => undefined);
    // Assert
    expect(result.current).toBeUndefined();
    expect(requests).toEqual([]);
  });

  it('[PED-012] in Canvas, a launch without a pattern shows no panel', () => {
    // Arrange
    window.history.replaceState(null, '', '/app/play?ltik=abc');
    fakeFetch({ 'GET /api/me': ME('lti') });
    render(<LtiPlayView launch={{ contentId: ID, title: 'Celler og vev', mayEdit: true, locale: 'nn' }} />);
    // Act
    fireEvent.click(screen.getByRole('tab', { name: 'Rediger' }));
    // Assert
    expect(document.querySelector('details')).toBeNull();
  });
});
