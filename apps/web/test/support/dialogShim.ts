/**
 * dialogShim — stand-ins for the three methods of the browser's own `<dialog>` that jsdom 26 lacks (`showModal`,
 * `close`, `requestClose`), for component tests of ../../src/components/Dialog.tsx and the dialogs built on it.
 *
 * Why: jsdom has the element and its `open` attribute but none of its methods (D-173). The stand-ins do only what
 *      the component relies on: `showModal` sets `open`; `close` removes it and fires `close` a moment later, as
 *      browsers do; `requestClose` fires a cancellable `cancel`, as Escape and Android's back gesture do, and closes
 *      unless the page cancels it.
 *      Modality itself (the page behind inert, the top layer, Escape) is the browser's and is tested in Chromium.
 * Spec: UD-006
 * Invariants:
 *   - A method is defined only where jsdom lacks it, so a jsdom that gains it is used as it is.
 *   - Importing the module is its effect; it exports nothing.
 * Collaborators: each component test that opens a dialog imports it.
 * Tests: apps/web/test/components/Dialog.test.tsx; the real dialog: apps/server/a11y/dialogNative.a11y.test.ts
 */
const proto = globalThis.HTMLDialogElement?.prototype as Partial<HTMLDialogElement> | undefined;

if (proto && !proto.showModal) {
  proto.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '');
  };
}
if (proto && !proto.close) {
  proto.close = function close(this: HTMLDialogElement) {
    if (!this.hasAttribute('open')) return;
    this.removeAttribute('open');
    // WHY: browsers queue the `close` event as a task; a test that fires it at once would miss a late one.
    setTimeout(() => this.dispatchEvent(new Event('close')), 0);
  };
}
if (proto && !proto.requestClose) {
  proto.requestClose = function requestClose(this: HTMLDialogElement) {
    if (this.dispatchEvent(new Event('cancel', { cancelable: true }))) this.close();
  };
}

export {};
