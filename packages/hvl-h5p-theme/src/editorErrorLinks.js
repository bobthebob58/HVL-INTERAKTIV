/**
 * editorErrorLinks — links each field of H5P's editor to its message while the message shows: the field's control
 * points at the field's message box (`aria-describedby`) and is marked `aria-invalid="true"`.
 *
 * Why: D-165 (UD-013). H5P's editor writes what is wrong with a field into the field's `.h5p-errors` box, the last
 *      child of the field (`wrapFieldMarkup`), and points the control only at the field's description. ./editorErrors.js
 *      says each new message once; a screen reader that comes back to the field later reads it only with this link.
 * Spec: UD-013
 * Invariants:
 *   - Attribute-only: a box gets an `id` when it has none; its control gets the box's `id` at the end of
 *     `aria-describedby`, after H5P's own tokens, and `aria-invalid="true"`. Nothing goes inside a box: H5P decides
 *     that a field is valid when its box has no children or HTML.
 *   - When the box empties, or the field's control is another element (H5P rebuilt it, CKEditor started or stopped),
 *     the old control loses the box's `id` and the `aria-invalid` this script set (`data-hvl-invalid`); a value
 *     H5P set itself is left.
 *   - Only a field's own control is linked, never one of a field inside it; a box outside a `.field` (the core
 *     editor's `.libwrap.errors`, InteractiveVideo's time conflict) is left.
 *   - Idempotent: an attribute is written only when it differs; a second copy of the script does nothing.
 *   - A static same-origin file with no inline code and no eval (D-070 strict policy); never throws into H5P.
 * Collaborators: apps/server/src/h5p/h5pAssets.ts (loads it into player and editor documents), ./editorErrors.js
 *   (the prefix and the status region), ./feedbackPrefixes.js (also watches `aria-describedby`).
 * Tests: packages/hvl-h5p-theme/test/editorErrorLinks.test.ts, apps/server/test/h5p/editorErrorLinks.browser.int.test.ts
 */
(function hvlEditorErrorLinks() {
  'use strict';
  if (window.hvlEditorErrorLinksStarted) return;
  window.hvlEditorErrorLinksStarted = true;

  var BOXES = '.field > .h5p-errors';
  var CONTROLS = 'input:not([type="hidden"]), select, textarea';
  var linked = new Map();
  var lastId = 0;

  function set(element, name, value) {
    if (value === null) {
      if (element.hasAttribute(name)) element.removeAttribute(name);
    } else if (element.getAttribute(name) !== value) {
      element.setAttribute(name, value);
    }
  }

  /** The first element in `field` matching `selector` that belongs to the field itself, not to a field inside it. */
  function ownOf(field, selector) {
    var found = field.querySelectorAll(selector);
    for (var i = 0; i < found.length; i += 1) if (found[i].closest('.field') === field) return found[i];
    return null;
  }

  /** The control the author uses for the box's field: CKEditor's area while it runs, else what the label names. */
  function controlOf(box) {
    var field = box.parentElement;
    var editable = ownOf(field, '.ck-editor__editable');
    if (editable) return editable;
    var label = ownOf(field, 'label[for]');
    var named = label && document.getElementById(label.getAttribute('for'));
    if (named && named.closest('.field') === field) return named;
    return ownOf(field, CONTROLS);
  }

  function tokens(control) {
    var value = control.getAttribute('aria-describedby');
    return value ? value.split(/\s+/).filter(Boolean) : [];
  }

  function link(control, box) {
    if (!box.id) box.id = 'hvl-editor-error-' + (lastId += 1);
    var ids = tokens(control).filter(function other(id) {
      return id !== box.id;
    });
    set(control, 'aria-describedby', ids.concat(box.id).join(' '));
    if (!control.hasAttribute('aria-invalid')) set(control, 'data-hvl-invalid', '');
    if (control.hasAttribute('data-hvl-invalid')) set(control, 'aria-invalid', 'true');
  }

  function unlink(control, box) {
    var ids = tokens(control).filter(function other(id) {
      return id !== box.id;
    });
    set(control, 'aria-describedby', ids.length ? ids.join(' ') : null);
    if (control.hasAttribute('data-hvl-invalid')) {
      set(control, 'aria-invalid', null);
      set(control, 'data-hvl-invalid', null);
    }
  }

  function update() {
    try {
      var seen = new Set();
      document.querySelectorAll(BOXES).forEach(function check(box) {
        var before = linked.get(box);
        if (!box.firstChild && !before) return;
        seen.add(box);
        var control = box.textContent.trim() ? controlOf(box) : null;
        if (before && before !== control) unlink(before, box);
        if (control) {
          link(control, box);
          linked.set(box, control);
        } else {
          linked.delete(box);
        }
      });
      linked.forEach(function gone(control, box) {
        if (!seen.has(box)) linked.delete(box);
      });
    } catch {
      // WHY: linking must never break H5P; a field it misses keeps H5P's own markup.
    }
  }

  // WHY: H5P writes messages, rebuilds file fields and starts or stops CKEditor long after this file runs, so the
  // document's nodes and text are watched; the attributes written are not, so the script's own writes cause no run.
  new MutationObserver(update).observe(document.documentElement, {
    subtree: true,
    childList: true,
    characterData: true,
  });
  update();
})();
