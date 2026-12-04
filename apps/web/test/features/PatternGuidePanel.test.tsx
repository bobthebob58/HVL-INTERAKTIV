/**
 * Tests for the pattern's guidance beside the editor on «Rediger» (D-202): the pattern's name and its three parts
 * with numbered citations and a source list one heading level below the panel's; no panel without a pattern or when
 * the pattern cannot be read; open at first on a wide screen and folded on a narrow one; and the editor's frame stays
 * the same element when the panel arrives and when it is folded, so the editor never reloads; and a link in the
 * pattern's text opens a new tab, so following it never unloads the editor (or, in Canvas, its frame).
 *
 * Spec: PED-012, PED-010, UD-013
 */
// @vitest-environment jsdom
import type { PatternDetail } from '@hvl-interaktiv/api-contract';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { EditorWithPatternGuide } from '../../src/features/activity/patternGuide/EditorWithPatternGuide';
import { LocaleProvider } from '../../src/i18n/LocaleContext';
import { fakeFetch, type FakeRoutes } from '../support/fakeFetch';
import { DETAIL } from '../support/studioFixtures';

const PATTERN_PATH = 'GET /api/studio/patterns/fixture-terms';

/** A screen that is wide (at least 80rem) or not, as `matchMedia` answers. */
function screenWidth(wide: boolean): void {
  vi.stubGlobal(
    'matchMedia',
    (query: string) => ({ matches: wide && query === '(min-width: 80rem)', media: query }) as MediaQueryList,
  );
}

/** Opens «Rediger» with the editor's frame, and the pattern's answer given. */
function openEditor(patternId: string | undefined, routes: FakeRoutes = {}) {
  const requests = fakeFetch({ [PATTERN_PATH]: { status: 200, body: DETAIL }, ...routes });
  render(
    <LocaleProvider locale="nn">
      <EditorWithPatternGuide patternId={patternId}>
        <iframe title="Rediger: Celler og vev" />
      </EditorWithPatternGuide>
    </LocaleProvider>,
  );
  return { requests, frame: screen.getByTitle('Rediger: Celler og vev') };
}

const panel = () => screen.getByText('Rettleiing for mønsteret').closest('details') as HTMLDetailsElement;

describe('[PED-012] the pattern’s guidance beside the editor', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('[PED-012] shows the pattern’s name and three parts, with numbered citations into its own source list', async () => {
    // Arrange
    screenWidth(true);
    // Act
    openEditor('fixture-terms');
    // Assert
    const guide = within(await screen.findByRole('group'));
    expect(guide.getByRole('heading', { level: 2, name: 'Mønster fixture-terms' })).toBeTruthy();
    expect(guide.getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent)).toEqual([
      'Når passar mønsteret?',
      'Døme',
      'Kvifor det verkar',
      'Kjelder',
    ]);
    expect(guide.getByText('Når omgrepa er nye.')).toBeTruthy();
    expect(guide.getByText('Ein dra-og-slepp-tekst om cellar.')).toBeTruthy();
    expect(guide.getByRole('link', { name: 'Kjelde [1]' }).getAttribute('href')).toBe('#kjelde-ref-a');
    expect(document.querySelectorAll('#kjelde-ref-a')).toHaveLength(1);
    expect(panel().querySelector('summary h2, summary h3')).toBeNull();
  });

  it('[PED-012] an activity made without a pattern shows no panel and asks for none', () => {
    // Act
    const { requests } = openEditor(undefined);
    // Assert
    expect(document.querySelector('details')).toBeNull();
    expect(requests).toHaveLength(0);
  });

  it.each([
    ['is not found', 404],
    ['cannot be read', 500],
  ])('[PED-012] a pattern that %s shows no panel', async (_case, status) => {
    // Act
    const { requests } = openEditor('fixture-terms', { [PATTERN_PATH]: { status, body: {} } });
    // Assert
    await waitFor(() => expect(requests).toHaveLength(1));
    await act(async () => undefined);
    expect(document.querySelector('details')).toBeNull();
    expect(screen.getByTitle('Rediger: Celler og vev')).toBeTruthy();
  });

  it('[PED-012] is open at first on a wide screen, beside the editor', async () => {
    // Arrange
    screenWidth(true);
    // Act
    openEditor('fixture-terms');
    // Assert
    await screen.findByText('Rettleiing for mønsteret');
    expect(panel().open).toBe(true);
    expect(panel().parentElement?.className).toContain('xl:grid-cols-[22rem_minmax(0,1fr)]');
  });

  it('[PED-012] is folded at first on a narrow screen, above the editor', async () => {
    // Arrange
    screenWidth(false);
    // Act
    const { frame } = openEditor('fixture-terms');
    // Assert
    await screen.findByText('Rettleiing for mønsteret');
    expect(panel().open).toBe(false);
    expect(panel().compareDocumentPosition(frame) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('[PED-012] a link in the pattern’s text opens a new tab and says so, so the editor is never left', async () => {
    // Arrange: the text links to another pattern on this site and to an outside site (content/laeringsdesign/README.md)
    screenWidth(true);
    const text = (value: string) => [{ type: 'text' as const, value }];
    const withLinks: PatternDetail = {
      ...DETAIL,
      whyItWorks: {
        ...DETAIL.whyItWorks,
        nn: [
          {
            type: 'paragraph',
            children: [
              { type: 'link', href: '/laeringsdesign/monster/fixture-video', children: text('eit mønster') },
              ...text(' og '),
              { type: 'link', href: 'https://www.hvl.no/alu', children: text('ALU') },
            ],
          },
        ],
      },
    };
    // Act
    openEditor('fixture-terms', { [PATTERN_PATH]: { status: 200, body: withLinks } });
    // Assert
    const guide = within(await screen.findByRole('group'));
    const own = guide.getByRole('link', { name: /^eit mønster/ });
    const outside = guide.getByRole('link', { name: /^ALU/ });
    for (const link of [own, outside]) {
      expect(link.getAttribute('target')).toBe('_blank');
      expect(link.getAttribute('rel')).toBe('noopener noreferrer');
      expect(link.textContent).toContain('(opnar i ny fane)');
    }
    expect(own.getAttribute('href')).toBe('/laeringsdesign/monster/fixture-video');
    expect(own.textContent).not.toContain('(opnar ekstern nettstad)');
    expect(outside.textContent).toContain('(opnar ekstern nettstad)');
  });

  it('[PED-012] keeps the editor’s frame when the panel arrives and when it is folded, so the editor never reloads', async () => {
    // Arrange
    screenWidth(true);
    const { frame } = openEditor('fixture-terms');
    await screen.findByText('Rettleiing for mønsteret');
    // Act
    fireEvent.click(screen.getByText('Rettleiing for mønsteret'));
    // Assert
    await waitFor(() => expect(panel().open).toBe(false));
    expect(panel().parentElement?.className ?? '').not.toContain('xl:grid-cols');
    expect(screen.getByTitle('Rediger: Celler og vev')).toBe(frame);
    expect(frame.isConnected).toBe(true);
  });
});
