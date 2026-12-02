/**
 * Component tests for the alert a portal page shows when someone else has signed in in the same browser (D-177):
 * nothing until the page is told, then an alert with the icon and text in nn, nb and en and a button that reloads;
 * said again when another request is refused, brought into view, gone on the next page the person goes to and not
 * back on the way back, and gone when a later request is repeated for the person's own session; and it shows inside
 * an open dialog too (D-190).
 *
 * Spec: AUTH-003, UD-003, UD-013
 */
// @vitest-environment jsdom
import '../support/dialogShim';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SESSION_CHANGED_EVENT, SESSION_SAME_EVENT } from '../../src/api/csrfRetry';
import { Dialog } from '../../src/components/Dialog';
import { SessionChangedAlert } from '../../src/components/SessionChangedAlert';
import { LocaleProvider } from '../../src/i18n/LocaleContext';
import type { Locale } from '../../src/i18n/translate';

const route = vi.hoisted(() => ({ path: '/aktivitet/1' }));
vi.mock('next/navigation', () => ({ usePathname: () => route.path }));

const page = (locale: Locale) => (
  <LocaleProvider locale={locale}>
    <SessionChangedAlert />
  </LocaleProvider>
);
const show = (locale: Locale = 'nn') => render(page(locale));
const raise = (event: string) => act(() => void window.dispatchEvent(new Event(event)));
const tell = () => raise(SESSION_CHANGED_EVENT);
const scrollIntoView = Element.prototype.scrollIntoView;
const message = () => screen.getByRole('alert').firstElementChild;

describe('[AUTH-003] the alert that someone else is signed in', () => {
  afterEach(() => {
    Element.prototype.scrollIntoView = scrollIntoView;
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    route.path = '/aktivitet/1';
  });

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
  });

  it('[UD-013] says it again, as a new message, when another request is refused, and brings it into view', () => {
    // Arrange
    const scroll = vi.fn();
    Element.prototype.scrollIntoView = scroll;
    show();
    tell();
    const first = message();
    // Act
    tell();
    // Assert
    expect(message()).not.toBe(first);
    expect(first?.isConnected).toBe(false);
    expect(scroll).toHaveBeenCalledTimes(2);
    expect(scroll).toHaveBeenLastCalledWith({ block: 'nearest' });
  });

  it('[AUTH-003] is gone on the next page the person goes to, which has read the session anew', () => {
    // Arrange
    const view = show();
    tell();
    // Act
    route.path = '/mappe';
    view.rerender(page('nn'));
    // Assert
    expect(screen.getByRole('alert').textContent).toBe('');
  });

  it('[AUTH-003] does not come back when the person returns to the page it was raised on', () => {
    // Arrange
    const view = show();
    tell();
    route.path = '/mappe';
    view.rerender(page('nn'));
    // Act
    route.path = '/aktivitet/1';
    view.rerender(page('nn'));
    // Assert
    expect(screen.getByRole('alert').textContent).toBe('');
  });

  it('[AUTH-003] is gone when a later request is repeated for the person’s own session', () => {
    // Arrange
    show();
    tell();
    // Act
    raise(SESSION_SAME_EVENT);
    // Assert
    expect(screen.getByRole('alert').textContent).toBe('');
  });

  it('[AUTH-003] shows inside an open dialog too, since the page behind it cannot be reached (D-190)', () => {
    // Arrange
    render(
      <LocaleProvider locale="nn">
        <SessionChangedAlert />
        <Dialog open title="Arkivere «Celler»?" onClose={() => undefined}>
          <p>Innhald</p>
        </Dialog>
      </LocaleProvider>,
    );
    const inDialog = () => within(screen.getByRole('dialog')).getByRole('alert');
    const before = inDialog().textContent;
    // Act
    tell();
    // Assert
    expect(before).toBe('');
    expect(inDialog().textContent).toContain('Ein annan brukar er no logga inn i denne nettlesaren.');
    expect(within(inDialog()).getByRole('button', { name: 'Last inn sida på nytt' })).toBeTruthy();
  });
});
