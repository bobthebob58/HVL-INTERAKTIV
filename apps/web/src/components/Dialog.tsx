/**
 * Dialog — a modal dialog: the browser's own `<dialog>`, shown with `showModal()`, so focus moves in and the page
 * behind it cannot be reached, nor scrolled where the browser supports it; Escape, the close button and the browser's
 * close requests close it, and focus returns to what opened it.
 *
 * Why: UD-006 forbids keyboard traps and asks modal dialogs to return focus on close (WAI-ARIA dialog pattern). The
 *      browser's modal dialog makes the rest of the page inert and hides it from assistive technology, puts the dialog
 *      in the top layer and closes it on Escape and on Android's back gesture; a hand-built one imitated the first
 *      and could not do the last, so the back gesture left the page and lost what was typed (D-173).
 * Spec: UD-006, UD-004, UD-008
 * Invariants:
 *   - Rendered into `document.body` only while open, and shown with `showModal()`; nothing of ours marks the page
 *     behind it (no `inert`, no focus trap): Tab past the last control goes to the browser's own controls, never to
 *     the page.
 *   - On open, focus goes to the dialog itself (`autofocus`), so its name is read first; on close, back to the
 *     element that had focus when it opened, if that element is still on the page.
 *   - Escape, the close button and the browser's close requests call `onClose` once each: one the page may refuse
 *     (a cancellable `cancel`) is refused, and the caller decides; one it may not has closed the dialog already, and
 *     the caller's `onClose` removes it before the `close` event comes. The caller sets `open` to false on `onClose`.
 *   - A `close` event for a dialog that is open again is a past one (React's strict mode runs the effect twice), and
 *     is ignored.
 *   - The page behind does not scroll while it is open, where the browser supports `overscroll-behavior` on it
 *     (`.dialog` in ../styles/components.css; Safari may scroll it, D-173).
 *   - Every dialog holds its own copy of the alert that someone else has signed in (./SessionChangedAlert.tsx), which
 *     shows an alert raised while the dialog is open: the page's copy lies behind the dialog then, where it can be
 *     neither seen nor read out. One raised before the dialog opened was shown on the page, and stays there (D-190).
 * Collaborators: ./PublishDialog.tsx, ./ConfirmDialog.tsx, ./SessionChangedAlert.tsx,
 *   ../features/insight/InsightShortlist.tsx, ../i18n/LocaleContext.tsx, ../styles/components.css.
 * Tests: apps/web/test/components/Dialog.test.tsx, apps/server/a11y/dialogNative.a11y.test.ts
 */
'use client';

import { useEffect, useId, useRef, type ReactNode, type SyntheticEvent } from 'react';
import { createPortal } from 'react-dom';
import { useLocale } from '../i18n/LocaleContext';
import { t } from '../i18n/translate';
import { SessionChangedAlert } from './SessionChangedAlert';

/** What the dialog needs. */
export interface DialogProps {
  readonly open: boolean;
  /** The dialog's heading and name: text, or a node such as a sentence with a part in another language (UD-010). */
  readonly title: ReactNode;
  readonly onClose: () => void;
  readonly children: ReactNode;
}

/**
 * A modal dialog.
 * @param props - Whether it is open, its title, the close handler and its content.
 * @returns The dialog in a portal, or nothing while closed.
 */
export function Dialog({ open, title, onClose, children }: DialogProps) {
  const locale = useLocale();
  const titleId = useId();
  const box = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = box.current;
    if (!open || !dialog) return;
    const opener = document.activeElement;
    // A11Y: WCAG 2.4.3: the browser's modal makes the page behind inert until the dialog closes (D-173); with
    // `autofocus` the dialog itself takes focus, so its name is read before any of its buttons.
    dialog.setAttribute('autofocus', '');
    dialog.showModal();
    dialog.focus();
    return () => {
      if (dialog.open) dialog.close();
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus();
    };
  }, [open]);

  if (!open || typeof document === 'undefined') return null;

  // WHY: Escape or a back gesture; the page may refuse it only after a recent tap or key (`cancelable`). When it may
  // not, the browser closes the dialog; the caller's `onClose` has removed it before the `close` event comes.
  const onCancel = (event: SyntheticEvent<HTMLDialogElement>) => {
    if (event.cancelable) event.preventDefault();
    onClose();
  };
  // WHY: a `close` event for a dialog that is open again is a past one (React's strict mode runs the effect twice).
  const onClosed = (event: SyntheticEvent<HTMLDialogElement>) => {
    if (!event.currentTarget.open) onClose();
  };

  return createPortal(
    <dialog
      ref={box}
      aria-labelledby={titleId}
      tabIndex={-1}
      onCancel={onCancel}
      onClose={onClosed}
      className="dialog"
    >
      <div className="flex items-start justify-between gap-4">
        <h2 id={titleId}>{title}</h2>
        <button type="button" className="button-secondary" onClick={onClose}>
          {t('common.close', locale)}
        </button>
      </div>
      <SessionChangedAlert />
      {children}
    </dialog>,
    document.body,
  );
}
