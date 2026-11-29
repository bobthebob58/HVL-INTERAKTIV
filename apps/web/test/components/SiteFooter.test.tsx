/**
 * Component tests for the site footer: the **Personvern** link to the privacy notice on every page, in the page
 * language (which the link carries, `?lang=`), and in Canvas opening a new tab with the hidden "(opnar i ny fane)";
 * «Har du problem med HVL Interaktiv?» beside it when a support address is set, naming the page's path only, and
 * nowhere when none is.
 *
 * Spec: DATA-006, UD-007, PROD-015
 */
// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SiteFooter } from '../../src/components/SiteFooter';
import { resetNavigation } from '../support/nextNavigationMock';

vi.mock('next/navigation', () => import('../support/nextNavigationMock'));

describe('[DATA-006] the footer links to the privacy notice', () => {
  it.each([
    ['nn', 'Personvern'],
    ['nb', 'Personvern'],
    ['en', 'Privacy'],
  ] as const)('[DATA-006] in %s the footer has the link "%s"', (locale, name) => {
    render(<SiteFooter locale={locale} />);
    const footer = screen.getByRole('contentinfo');
    expect(within(footer).getByRole('link', { name }).getAttribute('href')).toBe(
      `/personvern?lang=${locale}`,
    );
  });

  it('[DATA-006] in the Canvas player the link opens a new tab in the page language and says so', () => {
    // Act
    render(<SiteFooter locale="nn" inCanvas />);
    // Assert
    const link = screen.getByRole('link', { name: 'Personvern (opnar i ny fane)' });
    expect(link.getAttribute('target')).toBe('_blank');
    expect(link.getAttribute('rel')).toBe('noopener noreferrer');
    expect(link.getAttribute('href')).toBe('/personvern?lang=nn');
    // Act: an English launch
    render(<SiteFooter locale="en" inCanvas />);
    // Assert: the new tab has no launch, so the link names the language
    const english = screen.getByRole('link', { name: 'Privacy (opens in a new tab)' });
    expect(english.getAttribute('href')).toBe('/personvern?lang=en');
  });
});

describe('[PROD-015] the footer links to the problem report when HVL has set an address', () => {
  beforeEach(() => resetNavigation('/app/play?ltik=eyJhbGciOi#svar'));

  it('[PROD-015] names the path usePathname gives and the language', () => {
    // Act
    render(<SiteFooter locale="nb" supportAddress="interaktiv-hjelp@hvl.no" />);
    // Assert
    const link = screen.getByRole('link', { name: 'Har du problemer med HVL Interaktiv?' });
    expect(link.getAttribute('href')).toBe('/hjelp/problem?lang=nb&fra=%2Fapp%2Fplay');
    expect(link.getAttribute('target')).toBeNull();
  });

  it('[UD-007] in Canvas the link opens a new tab and says so', () => {
    // Act
    render(<SiteFooter locale="nn" inCanvas supportAddress="interaktiv-hjelp@hvl.no" />);
    // Assert
    const link = screen.getByRole('link', { name: 'Har du problem med HVL Interaktiv? (opnar i ny fane)' });
    expect(link.getAttribute('target')).toBe('_blank');
    expect(link.getAttribute('rel')).toBe('noopener noreferrer');
  });

  it('[PROD-015] without an address the footer has only the privacy link', () => {
    // Act
    render(<SiteFooter locale="nn" inCanvas />);
    // Assert
    const footer = screen.getByRole('contentinfo');
    expect(within(footer).getAllByRole('link')).toEqual([
      within(footer).getByRole('link', { name: 'Personvern (opnar i ny fane)' }),
    ]);
  });

  it('[PROD-015] on the report page itself there is no link to it, which would reload it and lose the answers', () => {
    // Arrange
    resetNavigation('/hjelp/problem');
    // Act
    render(<SiteFooter locale="nn" supportAddress="interaktiv-hjelp@hvl.no" />);
    // Assert
    expect(within(screen.getByRole('contentinfo')).getAllByRole('link')).toHaveLength(1);
  });
});
