/**
 * Tests for the portal tab that a teacher opened from the Canvas picker's «Lag ny aktivitet» (D-201): the tab keeps
 * a fixed marker in its own memory when the address says `kjelde=canvas`, and finds it on later pages; a browser that
 * refuses the memory still shows the line until the next full page load, since the page frame keeps it while the
 * teacher moves between pages and publishes; the line under the header says what to do, in the
 * page's language, and after a publish says once, in a polite status region, to go back to Canvas; the activity page
 * signals a publish only when its activity becomes published while it is open.
 *
 * Spec: PROD-001, LTI-005, UD-003, UD-013, DATA-006
 */
// @vitest-environment jsdom
import { act, render, renderHook, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { INFO_ICON } from '../../src/components/infoIcon';
import { CanvasReturnLine } from '../../src/features/canvasReturn/CanvasReturnLine';
import { CANVAS_RETURN_KEY, readCanvasReturn } from '../../src/features/canvasReturn/canvasReturnFlag';
import {
  CANVAS_PUBLISHED_EVENT,
  useCanvasPublishedSignal,
} from '../../src/features/canvasReturn/useCanvasPublishedSignal';
import { LocaleProvider } from '../../src/i18n/LocaleContext';
import { LOCALES, t, type Locale } from '../../src/i18n/translate';

const at = (search: string) => window.history.replaceState(null, '', `/laeringsdesign${search}`);
const line = (locale: Locale = 'nn') =>
  render(
    <LocaleProvider locale={locale}>
      <CanvasReturnLine />
    </LocaleProvider>,
  );
const published = () => act(() => void window.dispatchEvent(new Event(CANVAS_PUBLISHED_EVENT)));
/** Makes the tab's memory refuse every use, as a browser with site data blocked does. */
const refuseMemory = () =>
  vi.spyOn(window, 'sessionStorage', 'get').mockImplementation(() => {
    throw new DOMException('The operation is insecure.', 'SecurityError');
  });

describe('[PROD-001] the tab remembers that it came from Canvas', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    window.sessionStorage.clear();
    at('');
  });

  it('[PROD-001] keeps a fixed marker when the address says so, and finds it on a later page', () => {
    // Act
    const first = readCanvasReturn('?lang=nn&kjelde=canvas');
    const later = readCanvasReturn('');
    // Assert: PRIVACY: one fixed value under one fixed name, nothing about the person
    expect([first, later]).toEqual([true, true]);
    expect(Object.keys(window.sessionStorage)).toEqual([CANVAS_RETURN_KEY]);
    expect(window.sessionStorage.getItem(CANVAS_RETURN_KEY)).toBe('1');
  });

  it('[PROD-001] a tab that did not come from Canvas, or names another source, is not marked', () => {
    // Act
    const plain = readCanvasReturn('?lang=nn');
    const other = readCanvasReturn('?kjelde=annan');
    // Assert
    expect([plain, other]).toEqual([false, false]);
    expect(window.sessionStorage.length).toBe(0);
  });

  it('[PROD-001] a browser that refuses the memory marks the first address only, without an error', () => {
    // Arrange
    refuseMemory();
    // Act
    const first = readCanvasReturn('?kjelde=canvas');
    const later = readCanvasReturn('');
    // Assert
    expect([first, later]).toEqual([true, false]);
  });
});

describe('[PROD-001] the line in a tab that came from Canvas', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    window.sessionStorage.clear();
    at('');
  });

  it('[UD-013] shows nothing in a tab that did not come from Canvas, not even an empty region', () => {
    // Act
    const { container } = line();
    published();
    // Assert: the portal's pages keep their one status region each
    expect(container.innerHTML).toBe('');
  });

  it('[PROD-001] says what to do in the page’s language, as text on the info colours', () => {
    // Arrange
    at('?kjelde=canvas');
    // Act
    line('nb');
    // Assert: the words carry the meaning; the colour only groups it (UD-003)
    const text = screen.getByText(t('canvasReturn.line', 'nb'));
    expect(text.className).toContain('bg-hvl-feedback-info-bg');
    expect(text.className).toContain('text-hvl-feedback-info-fg');
    // Assert: the region is in the page before the publish, so the message is read out when it comes
    expect(screen.getByRole('status').textContent).toBe('');
  });

  it('[UD-013] after a publish says once, in the status region, to go back to Canvas', () => {
    // Arrange
    at('?kjelde=canvas');
    line();
    // Act
    published();
    published();
    // Assert
    expect(screen.getByRole('status').textContent).toBe(`${INFO_ICON} ${t('canvasReturn.published', 'nn')}`);
    expect(screen.queryByText(t('canvasReturn.line', 'nn'))).toBeNull();
  });

  it('[PROD-001] a browser that refuses the memory keeps the line while the frame stays, and says the publish', () => {
    // Arrange: the first page came from Canvas; the teacher then moves to another page in the same frame
    refuseMemory();
    at('?kjelde=canvas');
    line();
    at('/aktivitet/a1');
    // Act: the publish re-renders the line, which reads the address again
    published();
    // Assert
    expect(screen.getByRole('status').textContent).toBe(`${INFO_ICON} ${t('canvasReturn.published', 'nn')}`);
  });

  it('[PROD-001] after a full page load without the address, a browser that refuses the memory shows nothing', () => {
    // Arrange
    refuseMemory();
    at('');
    // Act
    const { container } = line();
    // Assert
    expect(container.innerHTML).toBe('');
  });

  it.each(LOCALES)('[PROD-001] in %s, both wordings exist and name Canvas', (locale) => {
    for (const key of ['canvasReturn.line', 'canvasReturn.published'] as const) {
      expect(t(key, locale)).not.toBe(key);
      expect(t(key, locale)).toContain('Canvas');
    }
  });
});

describe('[PROD-001] the activity page signals a publish', () => {
  const heard = () => {
    const seen = vi.fn();
    window.addEventListener(CANVAS_PUBLISHED_EVENT, seen);
    return seen;
  };

  it('[PROD-001] when the open activity becomes published, once', () => {
    // Arrange
    const seen = heard();
    const { rerender } = renderHook(({ status }) => useCanvasPublishedSignal(status), {
      initialProps: { status: 'draft' as string | undefined },
    });
    // Act
    rerender({ status: 'published' });
    rerender({ status: 'published' });
    // Assert
    expect(seen).toHaveBeenCalledTimes(1);
  });

  it('[PROD-001] not for an activity that was published when it was opened', () => {
    // Arrange
    const seen = heard();
    const { rerender } = renderHook(({ status }) => useCanvasPublishedSignal(status), {
      initialProps: { status: undefined as string | undefined },
    });
    // Act
    rerender({ status: 'published' });
    // Assert
    expect(seen).not.toHaveBeenCalled();
  });
});
