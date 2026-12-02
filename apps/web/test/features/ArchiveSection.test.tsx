/**
 * Tests the «Arkiver» section of the **Deling** tab (D-181): only the owner sees it; one press asks how many Canvas
 * courses the activity is placed in and then asks before it acts, naming those courses and «Ikkje tilgjengeleg»;
 * «Avbryt» sends nothing; the action archives once and goes to the start page; a refusal is shown in words.
 *
 * Spec: PROD-016, UD-006
 */
// @vitest-environment jsdom
import '../support/dialogShim';
import type { ContentDetail } from '@hvl-interaktiv/api-contract';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ApiAuthProvider } from '../../src/api/ApiAuthContext';
import { ArchiveSection } from '../../src/features/sharing/ArchiveSection';
import { confirmQuestion } from '../support/confirmQuestion';
import { errorBody, fakeFetch, type FakeRoutes } from '../support/fakeFetch';

const ID = '7d3c1a8e-5b2f-4c1d-9e8f-0a1b2c3d4e5f';
const DETAIL: ContentDetail = {
  id: ID,
  title: 'Celler og vev',
  mainLibrary: 'H5P.Column',
  status: 'published',
  visibility: 'organisation',
  updatedAt: '2026-10-23T10:00:00.000Z',
  publishedAt: '2026-10-23T10:00:00.000Z',
  role: 'owner',
  mayEdit: true,
  mayPublish: true,
};
const COUNT = `GET /api/content/${ID}/canvas-courses`;
const ARCHIVE = `POST /api/content/${ID}/archive`;

const show = (routes: FakeRoutes, detail: ContentDetail = DETAIL) => {
  const requests = fakeFetch(routes);
  const navigate = vi.fn();
  render(
    <ApiAuthProvider auth={{ kind: 'portal', csrfToken: 'csrf-1' }}>
      <ArchiveSection detail={detail} navigate={navigate} />
    </ApiAuthProvider>,
  );
  const sent = (request: string) => requests.filter((r) => `${r.method} ${r.path}` === request).length;
  return { navigate, sent };
};

describe('[PROD-016] archiving from the Deling tab', () => {
  it('[PROD-016] the question names the Canvas courses; the action archives once and goes to the start page', async () => {
    // Arrange
    const { navigate, sent } = show({
      [COUNT]: { status: 200, body: { count: 2 } },
      [ARCHIVE]: { status: 204 },
    });
    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Arkiver' }));
    const asked = await screen.findByRole('dialog', { name: 'Arkivere «Celler og vev»?' });
    const said = asked.textContent ?? '';
    const before = sent(ARCHIVE);
    confirmQuestion('Arkiver');
    // Assert
    expect(said).toContain('Aktiviteten blir gøymd for alle med ein gong');
    expect(said).toContain('30 dagar');
    expect(said).toContain('Han er i bruk i minst 2 emne i Canvas.');
    expect(said).toContain('«Ikkje tilgjengeleg»');
    expect(before).toBe(0);
    await waitFor(() => expect(navigate).toHaveBeenCalledWith('/?arkivert=1'));
    expect(sent(ARCHIVE)).toBe(1);
  });

  it('[PROD-016] with no counted Canvas course the question still says what happens in Canvas (D-189)', async () => {
    // Arrange
    const { navigate, sent } = show({
      [COUNT]: { status: 200, body: { count: 0 } },
      [ARCHIVE]: { status: 204 },
    });
    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Arkiver' }));
    const asked = await screen.findByRole('dialog');
    await waitFor(() => expect(asked.textContent).not.toContain('Sjekkar'));
    const said = asked.textContent;
    confirmQuestion('Arkiver');
    // Assert
    expect(said).toContain('Er han lagd inn i Canvas, ser studentane der «Ikkje tilgjengeleg»');
    expect(said).not.toContain('minst');
    await waitFor(() => expect(navigate).toHaveBeenCalledWith('/?arkivert=1'));
    expect(sent(ARCHIVE)).toBe(1);
  });

  it('[UD-006] «Avbryt» sends nothing and stays on the page', async () => {
    // Arrange
    const { navigate, sent } = show({
      [COUNT]: { status: 200, body: { count: 1 } },
      [ARCHIVE]: { status: 204 },
    });
    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Arkiver' }));
    const asked = await screen.findByRole('dialog');
    const said = asked.textContent ?? '';
    confirmQuestion('Avbryt');
    // Assert
    expect(said).toContain('Han er i bruk i minst eitt emne i Canvas.');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect([sent(ARCHIVE), navigate.mock.calls.length]).toEqual([0, 0]);
  });

  it('[PROD-016] a refused archive is shown in words and the page stays', async () => {
    // Arrange
    const { navigate } = show({
      [COUNT]: { status: 200, body: { count: 0 } },
      [ARCHIVE]: { status: 409, body: errorBody(409, 'hvl:content-changed', 'Aktiviteten blir endra no.') },
    });
    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Arkiver' }));
    await screen.findByRole('dialog');
    confirmQuestion('Arkiver');
    // Assert
    expect((await screen.findByRole('alert')).textContent).toContain('Aktiviteten blir endra no.');
    expect(navigate).not.toHaveBeenCalled();
  });

  it('[PROD-016] a co-author is not offered «Arkiver»', () => {
    // Act
    show({}, { ...DETAIL, role: 'coAuthor' });
    // Assert
    expect(screen.queryByRole('button', { name: 'Arkiver' })).toBeNull();
  });
});
