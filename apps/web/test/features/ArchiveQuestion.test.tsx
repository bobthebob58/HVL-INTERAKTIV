/**
 * Tests the archive question's repairs (D-189, D-190), on the admin page where two activities can be pressed: the
 * question opens at once for the activity that was pressed and says Canvas is being checked; a press on another
 * activity while it is open changes nothing, so «Arkiver» archives the first; the count is given as «at least», and
 * with no counted course, or a count that could not be read, the question still says what happens in Canvas; a count
 * that answers after its question was closed never fills the next one.
 *
 * Spec: PROD-016, UD-006
 */
// @vitest-environment jsdom
import '../support/dialogShim';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { archiveCanvasLine } from '../../src/features/sharing/useArchiveQuestion';
import { GONE, ID, LIVE, OTHER, openAdminPage, page } from '../support/adminPage';
import { confirmQuestion } from '../support/confirmQuestion';
import type { FakeAnswer } from '../support/fakeFetch';

const SECOND = { ...LIVE, id: OTHER, title: 'Blodomløpet' };
const counted = (count: number): FakeAnswer => ({ status: 200, body: { count } });
/** An answer that comes when the test lets it. */
const later = () => {
  let answer: (value: FakeAnswer) => void = () => undefined;
  const pending = new Promise<FakeAnswer>((resolve) => (answer = resolve));
  return { pending, answer };
};
const GENERAL =
  'Er han lagd inn i Canvas, ser studentane der «Ikkje tilgjengeleg» til du hentar han fram att.';

describe('[PROD-016] the archive question', () => {
  it('[PROD-016] opens at once, says Canvas is being checked, then says «at least» so many courses', async () => {
    // Arrange
    const slow = later();
    openAdminPage({
      'GET /api/admin/content': page([LIVE, GONE]),
      [`GET /api/content/${ID}/canvas-courses`]: () => slow.pending,
    });
    // Act
    fireEvent.click(await screen.findByRole('button', { name: 'Arkiver «Celler og vev»' }));
    const asked = screen.getByRole('dialog', { name: 'Arkivere «Celler og vev»?' });
    const checking = asked.querySelector('[role="status"]')?.textContent;
    slow.answer(counted(3));
    // Assert
    expect(checking).toBe('Sjekkar om han er i bruk i Canvas …');
    await waitFor(() =>
      expect(asked.querySelector('[role="status"]')?.textContent).toBe(
        'Han er i bruk i minst 3 emne i Canvas. Studentane der ser «Ikkje tilgjengeleg» til du hentar han fram att.',
      ),
    );
    expect(asked.textContent).toContain('Du kan hente han fram att i 30 dagar.');
  });

  it('[PROD-016] a press on another activity while the question is open changes nothing: «Arkiver» archives the first', async () => {
    // Arrange
    const slow = later();
    const requests = openAdminPage({
      'GET /api/admin/content': page([LIVE, SECOND]),
      [`GET /api/content/${ID}/canvas-courses`]: () => slow.pending,
      [`GET /api/content/${OTHER}/canvas-courses`]: counted(0),
      [`POST /api/content/${ID}/archive`]: { status: 204 },
      [`POST /api/content/${OTHER}/archive`]: { status: 204 },
    });
    // Act
    fireEvent.click(await screen.findByRole('button', { name: 'Arkiver «Celler og vev»' }));
    fireEvent.click(screen.getByRole('button', { name: 'Arkiver «Blodomløpet»' }));
    slow.answer(counted(1));
    await waitFor(() => expect(screen.getByRole('dialog').textContent).toContain('minst eitt emne'));
    const name = screen.getByRole('dialog').getAttribute('aria-labelledby');
    const title = document.getElementById(name ?? '')?.textContent;
    confirmQuestion('Arkiver');
    // Assert
    expect(title).toBe('Arkivere «Celler og vev»?');
    await screen.findByText('«Celler og vev» er arkivert.');
    expect(requests.filter((r) => r.method === 'POST').map((r) => r.path)).toEqual([
      `/api/content/${ID}/archive`,
    ]);
    expect(requests.some((r) => r.path === `/api/content/${OTHER}/canvas-courses`)).toBe(false);
  });

  it('[PROD-016] a count that answers after its question was closed does not fill the next question', async () => {
    // Arrange
    const first = later();
    const second = later();
    openAdminPage({
      'GET /api/admin/content': page([LIVE, SECOND]),
      [`GET /api/content/${ID}/canvas-courses`]: () => first.pending,
      [`GET /api/content/${OTHER}/canvas-courses`]: () => second.pending,
    });
    // Act
    fireEvent.click(await screen.findByRole('button', { name: 'Arkiver «Celler og vev»' }));
    confirmQuestion('Avbryt');
    fireEvent.click(screen.getByRole('button', { name: 'Arkiver «Blodomløpet»' }));
    first.answer(counted(7));
    await new Promise((resolve) => setTimeout(resolve, 20));
    const afterStale = screen.getByRole('dialog').querySelector('[role="status"]')?.textContent;
    second.answer(counted(2));
    // Assert
    expect(afterStale).toBe('Sjekkar om han er i bruk i Canvas …');
    await waitFor(() => expect(screen.getByRole('dialog').textContent).toContain('minst 2 emne'));
  });

  it.each([
    ['nn', GENERAL, 'Han er i bruk i minst eitt emne i Canvas.', 'Sjekkar om han er i bruk i Canvas …'],
    [
      'nb',
      'Er den lagt inn i Canvas, ser studentene der «Ikke tilgjengelig» til du henter den frem igjen.',
      'Den er i bruk i minst ett emne i Canvas.',
      'Sjekker om den er i bruk i Canvas …',
    ],
    [
      'en',
      'If it is placed in Canvas, students there see “Not available” until you restore it.',
      'It is in use in at least one Canvas course.',
      'Checking whether it is in use in Canvas …',
    ],
  ] as const)(
    '[PROD-016] in %s the question names Canvas with no counted course, an unread count, one course and while checking',
    (locale, general, one, checking) => {
      // Act and assert
      expect(archiveCanvasLine(0, locale)).toBe(general);
      expect(archiveCanvasLine(undefined, locale)).toBe(general);
      expect(archiveCanvasLine(1, locale)).toContain(one);
      expect(archiveCanvasLine('checking', locale)).toBe(checking);
      expect(archiveCanvasLine(4, locale)).toMatch(/(minst|at least) 4 /);
    },
  );
});
