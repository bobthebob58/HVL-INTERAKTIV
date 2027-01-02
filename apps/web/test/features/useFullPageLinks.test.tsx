/**
 * Tests for the links of a page with an editor (D-248): a link to another page of the site loads it in full, also when
 * it is a Next.js link outside the view, so that the browser asks about unsaved work; a click that the browser or the
 * page handles itself is left alone. The links that lead to the editor: apps/server/e2e/unsavedWork.e2e.test.ts.
 *
 * Spec: UD-006, PROD-003
 */
// @vitest-environment jsdom
import { createEvent, fireEvent, render, screen } from '@testing-library/react';
import Link from 'next/link';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useFullPageLinks } from '../../src/features/activity/useFullPageLinks';

const load = vi.fn();
/** Whether the click was stopped before the page's own links saw it. */
const seen: boolean[] = [];

function PageWithEditor() {
  useFullPageLinks(load);
  return <p>Rediger</p>;
}

/** Clicks the element and gives what was loaded. */
const click = (element: HTMLElement, init: MouseEventInit = {}) => {
  fireEvent(element, createEvent.click(element, { button: 0, ...init }));
  return load.mock.calls.map(([href]: unknown[]) => new URL(String(href)).pathname);
};

beforeEach(() => {
  load.mockReset();
  seen.splice(0);
  window.history.replaceState(null, '', '/aktivitet/1?fane=edit');
});

describe('[UD-006] the links of a page with an editor', () => {
  it('[UD-006] load another page in full, and the link itself does nothing more', () => {
    // Arrange
    render(
      <>
        <Link href="/laeringsdesign" onClick={(event) => seen.push(event.defaultPrevented)}>
          <span>Læringsdesign</span>
        </Link>
        <PageWithEditor />
      </>,
    );
    // Act
    const loaded = click(screen.getByText('Læringsdesign'));
    // Assert
    expect(loaded).toEqual(['/laeringsdesign']);
    expect(seen).toEqual([true]);
  });

  it.each<[string, React.AnchorHTMLAttributes<HTMLAnchorElement>, MouseEventInit]>([
    ['a new tab', { href: '/hjelp', target: '_blank' }, {}],
    ['a click with Ctrl', { href: '/hjelp' }, { ctrlKey: true }],
    ['a click with Cmd', { href: '/hjelp' }, { metaKey: true }],
    ['a click with Shift', { href: '/hjelp' }, { shiftKey: true }],
    ['a click with Alt', { href: '/hjelp' }, { altKey: true }],
    ['the middle button', { href: '/hjelp' }, { button: 1 }],
    ['a file', { href: '/fil.pdf', download: '' }, {}],
    ['another site', { href: 'https://www.hvl.no/' }, {}],
    ['a place on the page', { href: '#main' }, {}],
    ['another tab of the page', { href: '/aktivitet/1?fane=design' }, {}],
  ])('[UD-006] leave %s alone', (_what, link, init) => {
    // Arrange
    render(
      <>
        <a {...link}>Lenkje</a>
        <PageWithEditor />
      </>,
    );
    // WHY: jsdom reports a followed link as not implemented; the last listener records it and stops it.
    const last = (event: Event) => {
      seen.push(event.defaultPrevented);
      event.preventDefault();
    };
    window.addEventListener('click', last);
    // Act
    const loaded = click(screen.getByText('Lenkje'), init);
    window.removeEventListener('click', last);
    // Assert
    expect([loaded, seen]).toEqual([[], [false]]);
  });

  it('[UD-006] are themselves again when the page is left', () => {
    const { unmount } = render(<PageWithEditor />);
    unmount();
    const link = document.body.appendChild(Object.assign(document.createElement('a'), { href: '/hjelp' }));
    link.addEventListener('click', (event) => event.preventDefault());
    expect(click(link)).toEqual([]);
    link.remove();
  });
});
