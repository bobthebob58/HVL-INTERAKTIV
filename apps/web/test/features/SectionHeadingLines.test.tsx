/**
 * Tests the short Sjøgrønn line under the section headings beyond the start page's first two (D-199): the archived
 * activities' heading «Arkivert» and the check tab's heading «Resultat av sjekken». The line is decoration beside the
 * heading's words (UD-003), drawn by `.section-heading` in apps/web/src/styles/pointerTouches.css; the start page's
 * other headings are held in ./SignalColours.test.tsx.
 *
 * Spec: UD-003, UD-001
 */
// @vitest-environment jsdom
import '../support/dialogShim';
import type { ContentDetail } from '@hvl-interaktiv/api-contract';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ApiAuthProvider } from '../../src/api/ApiAuthContext';
import { CheckPanel } from '../../src/features/activity/CheckPanel';
import { ArchivedList } from '../../src/features/portal/ArchivedList';
import { fakeFetch } from '../support/fakeFetch';

const ID = '7d3c1a8e-5b2f-4c1d-9e8f-0a1b2c3d4e5f';
const AT = '2026-10-23T10:00:00.000Z';
const DETAIL: ContentDetail = {
  id: ID,
  title: 'Celler og vev',
  mainLibrary: 'H5P.QuestionSet',
  status: 'draft',
  visibility: 'private',
  updatedAt: AT,
  publishedAt: null,
  role: 'owner',
  mayEdit: true,
  mayPublish: true,
};

describe('[UD-003] the section headings’ line, beside the words (D-199)', () => {
  it('[UD-003] «Arkivert» on the start page carries the short Sjøgrønn line', () => {
    // Act
    render(
      <ArchivedList
        items={[{ id: ID, title: 'Celler og vev', archivedAt: AT, removeAfter: '2026-11-22T10:00:00.000Z' }]}
        onRestore={() => undefined}
      />,
    );
    // Assert
    expect(screen.getByRole('heading', { name: 'Arkivert' }).classList.contains('section-heading')).toBe(
      true,
    );
  });

  it('[UD-003] «Resultat av sjekken» on the check tab carries the short Sjøgrønn line', () => {
    // Arrange
    fakeFetch({
      [`GET /api/content/${ID}/findings`]: { status: 200, body: { updatedAt: AT, findings: [] } },
    });
    // Act
    render(
      <ApiAuthProvider auth={{ kind: 'portal', csrfToken: 'csrf-1' }}>
        <CheckPanel
          detail={DETAIL}
          revision={0}
          onGoToField={() => undefined}
          onStatusChange={() => undefined}
        />
      </ApiAuthProvider>,
    );
    // Assert
    const heading = screen.getByRole('heading', { name: 'Resultat av sjekken' });
    expect(heading.classList.contains('section-heading')).toBe(true);
  });
});
