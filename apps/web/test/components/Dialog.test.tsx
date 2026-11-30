/**
 * Component tests for Dialog: the browser's own `<dialog>`, shown as a modal and named by its title, with focus on it;
 * it marks nothing on the page behind it (the browser's modal does that). A close request (Escape, the back gesture),
 * one the page may not refuse, a close by the browser alone and the close button each end in one call of `onClose`,
 * with focus back on the element that opened it; in React's strict mode the dialog stays open. The modality itself is
 * tested in Chromium (apps/server/a11y/dialogNative.a11y.test.ts).
 *
 * Spec: UD-006, UD-004
 */
// @vitest-environment jsdom
import '../support/dialogShim';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Dialog } from '../../src/components/Dialog';

const Harness = ({ onClosed }: { readonly onClosed: () => void }) => {
  const [open, setOpen] = useState(false);
  return (
    <div data-testid="page">
      <button type="button" onClick={() => setOpen(true)}>
        Opne
      </button>
      <Dialog open={open} title="Publiser aktiviteten" onClose={() => (onClosed(), setOpen(false))}>
        <label htmlFor="r">Grunngjeving</label>
        <textarea id="r" />
        <button type="button">Publiser no</button>
      </Dialog>
    </div>
  );
};

const open = () => {
  const onClosed = vi.fn();
  const showModal = vi.spyOn(HTMLDialogElement.prototype, 'showModal');
  render(<Harness onClosed={onClosed} />);
  const opener = screen.getByRole('button', { name: 'Opne' });
  opener.focus();
  fireEvent.click(opener);
  const dialog = screen.getByRole('dialog', { name: 'Publiser aktiviteten' }) as HTMLDialogElement;
  return { opener, dialog, onClosed, showModal };
};

/** Lets the stand-in's `close` event, which comes a moment later as in browsers, arrive. */
const closeEventsArrive = () => act(() => new Promise((done) => setTimeout(done, 5)));

describe('[UD-006] the modal dialog', () => {
  it('[UD-006] is a labelled modal, the browser’s own dialog, named by its title, with focus on it', () => {
    // Act
    const { dialog, showModal } = open();
    // Assert
    expect(dialog.tagName).toBe('DIALOG');
    expect(showModal).toHaveBeenCalledTimes(1);
    expect([dialog.open, dialog.hasAttribute('autofocus')]).toEqual([true, true]);
    expect(document.activeElement).toBe(dialog);
  });

  it('[UD-006] marks nothing on the page behind it and moves no focus on Tab: the browser’s modal does that', () => {
    // Arrange
    const { dialog } = open();
    const last = screen.getByRole('button', { name: 'Publiser no' });
    last.focus();
    // Act
    fireEvent.keyDown(dialog, { key: 'Tab' });
    // Assert: no inert, no aria-modal, no focus trap of our own
    expect(document.querySelector('[inert]')).toBeNull();
    expect(dialog.hasAttribute('aria-modal')).toBe(false);
    expect(document.activeElement).toBe(last);
  });

  it('[UD-006] a close request (Escape, the back gesture) closes it once, and focus returns to the opener', async () => {
    // Arrange
    const { dialog, opener, onClosed } = open();
    // Act
    act(() => dialog.requestClose());
    await closeEventsArrive();
    // Assert
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(onClosed).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(opener);
  });

  it('[UD-006] a close request the page may not refuse, and the close that follows it, tell the caller once', async () => {
    // Arrange
    const { dialog, onClosed } = open();
    // Act: Android's back gesture without a recent tap: a `cancel` that cannot be cancelled, then the browser closes
    act(() => {
      dialog.dispatchEvent(new Event('cancel', { cancelable: false }));
      dialog.close();
    });
    await closeEventsArrive();
    // Assert
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(onClosed).toHaveBeenCalledTimes(1);
  });

  it('[UD-006] a close by the browser alone tells the caller once', async () => {
    // Arrange
    const { dialog, onClosed } = open();
    // Act
    act(() => dialog.close());
    await closeEventsArrive();
    // Assert
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(onClosed).toHaveBeenCalledTimes(1);
  });

  it('[UD-006] mounted open in React’s strict mode it stays open: the first setup’s late close event is a past one', async () => {
    // Arrange: strict mode opens, closes and opens the dialog again when it is mounted open
    const onClosed = vi.fn();
    render(
      <Dialog open title="Publiser aktiviteten" onClose={onClosed}>
        <button type="button">Publiser no</button>
      </Dialog>,
      { reactStrictMode: true },
    );
    // Act
    await closeEventsArrive();
    // Assert
    expect((screen.getByRole('dialog') as HTMLDialogElement).open).toBe(true);
    expect(onClosed).not.toHaveBeenCalled();
  });

  it('[UD-006] the close button closes it too', () => {
    // Arrange
    const { onClosed } = open();
    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Lukk' }));
    // Assert
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(onClosed).toHaveBeenCalledTimes(1);
  });
});
