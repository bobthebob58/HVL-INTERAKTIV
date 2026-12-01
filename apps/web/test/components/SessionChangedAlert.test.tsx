/**
 * Component tests for the alert a portal page shows when someone else has signed in in the same browser (D-177):
 * nothing until the page is told, then an alert with the icon and text in nn, nb and en, and a button that reloads.
 *
 * Spec: AUTH-003, UD-003, UD-013
 */
// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SESSION_CHANGED_EVENT } from '../../src/api/csrfRetry';
import { SessionChangedAlert } from '../../src/components/SessionChangedAlert';
import { LocaleProvider } from '../../src/i18n/LocaleContext';
import type { Locale } from '../../src/i18n/translate';

const show = (locale: Locale = 'nn') =>
  render(
    <LocaleProvider locale={locale}>
      <SessionChangedAlert />
    </LocaleProvider>,
  );
const tell = () => act(() => void window.dispatchEvent(new Event(SESSION_CHANGED_EVENT)));

describe('[AUTH-003] the alert that someone else is signed in', () => {
  it('[AUTH-003] stays empty until the page is told, in a region that is in the page from the start', () => {
    // Act
    show();
    // Assert: the alert region exists, so its later text is announced
    expect(screen.getByRole('alert').textContent).toBe('');
  });

  it.each([
    ['nn', 'Ein annan brukar er no logga inn i denne nettlesaren.', 'Last inn sida på nytt'],
    ['nb', 'En annen bruker er nå logget inn i denne nettleseren.', 'Last inn siden på nytt'],
    ['en', 'Someone else is now signed in in this browser.', 'Reload the page'],
  ] as const)('[UD-013] in %s says so with an icon and text, and offers a reload', (locale, text, button) => {
    // Arrange
    show(locale);
    // Act
    tell();
    // Assert: never by colour alone (UD-003)
    const alert = screen.getByRole('alert');
    expect(alert.textContent).toContain(`✗ ${text}`);
    expect(alert.querySelector('[aria-hidden="true"]')?.textContent).toBe('✗ ');
    expect(screen.getByRole('button', { name: button })).toBeTruthy();
  });

  it('[AUTH-003] the button reloads the page', () => {
    // Arrange
    const reload = vi.fn();
    vi.stubGlobal('location', { ...window.location, reload });
    show();
    tell();
    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Last inn sida på nytt' }));
    // Assert
    expect(reload).toHaveBeenCalledOnce();
    vi.unstubAllGlobals();
  });
});
