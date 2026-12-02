/**
 * editorErrorLinks — links each field of H5P's editor to its message while the message shows: the field's control
 * points at the field's message box (`aria-describedby`) and is marked `aria-invalid="true"`; in a field with several
 * inputs each input points at the box and none is marked.
 *
 * Why: D-165 (UD-013). H5P's editor writes what is wrong with a field into the field's `.h5p-errors` box, the last
 *      child of the field (`wrapFieldMarkup`), and points the control only at the field's description. ./editorErrors.js
 *      says each new message once; a screen reader that comes back to the field later reads it only with this link.
 * Spec: UD-013
 * Invariants:
 *   - Attribute-only: a box gets an `id` when it has none; its control gets the box's `id` at the end of
 *     `aria-describedby`, after H5P's own tokens, and `aria-invalid="true"`. Nothing goes inside a box: H5P decides
 *     that a field is valid when its box has no children or HTML.
 *   - When the box empties or goes, or the field's control is another element (H5P rebuilt it, CKEditor started or
 *     stopped), the old control loses the box's `id` and the `aria-invalid` this script set (`data-hvl-invalid`); a
 *     value H5P set itself is left. CKEditor's view removes every attribute it does not hold from its editable area
 *     whenever the area's own attributes change (focus), so the link is written again then too.
 *   - A field with several inputs of its own and one box (H5PEditor.Duration's «From – To», Core's `dimensions` and
 *     `coordinates`): H5P does not say which input its message is about, so every input points at the box and none
 *     is marked invalid by this script; the message itself starts with ✗ and «Feil:» (D-158, D-191).
 *   - Only a field's own control is linked, never one of a field inside it. A box that is not a child of a `.field`
 *     is left: a list's (in its widget wrapper; the list itself takes no focus), the library selector's, the core
 *     editor's `.libwrap.errors` and InteractiveVideo's time conflict.
 *   - Idempotent: an attribute is written only when it differs; a second copy of the script does nothing.
 *   - A static same-origin file with no inline code and no eval (D-070 strict policy); never throws into H5P.
 * Collaborators: apps/server/src/h5p/h5pAssets.ts (loads it into player and editor documents), ./editorErrors.js
 *   (the prefix and the status region), ./feedbackPrefixes.js (also watches `aria-describedby`).
 * Tests: packages/hvl-h5p-theme/test/editorErrorLinks.test.ts, packages/hvl-h5p-theme/test/editorErrorLinksMulti.test.ts,
 *   apps/server/test/h5p/editorErrorLinks.browser.int.test.ts
 */
(function hvlEditorErrorLinks() {
  'use strict';
  if (window.hvlEditorErrorLinksStarted) return;
  window.hvlEditorErrorLinksStarted = true;

  var boxes = document.getElementsByClassName('h5p-errors');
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

  /**
   * The controls the author uses for the box's field: CKEditor's area while it runs; else every input of the field's
   * own when it has several; else what the label names, or the field's one control.
   */
  function controlsOf(box) {
    var field = box.parentElement;
    var editable = ownOf(field, '.ck-editor__editable');
    if (editable) return [editable];
    var own = Array.prototype.filter.call(field.querySelectorAll(CONTROLS), function mine(control) {
      return control.closest('.field') === field;
    });
    if (own.length > 1) return own;
    var label = ownOf(field, 'label[for]');
    var named = label && document.getElementById(label.getAttribute('for'));
    if (named && named.closest('.field') === field) return [named];
    return own;
  }

  function tokens(control) {
    var value = control.getAttribute('aria-describedby');
    return value ? value.split(/\s+/).filter(Boolean) : [];
  }

  /** Removes the `aria-invalid` this script set; a value H5P set itself is left. */
  function unmark(control) {
    if (!control.hasAttribute('data-hvl-invalid')) return;
    set(control, 'aria-invalid', null);
    set(control, 'data-hvl-invalid', null);
  }

  /** Points `control` at `box`; marks it invalid only when it is the field's one control (`alone`). */
  function link(control, box, alone) {
    if (!box.id) box.id = 'hvl-editor-error-' + (lastId += 1);
    var ids = tokens(control).filter(function other(id) {
      return id !== box.id;
    });
    set(control, 'aria-describedby', ids.concat(box.id).join(' '));
    // A11Y: with several inputs H5P does not say which one is wrong; calling the first invalid would mislead.
    if (!alone) return unmark(control);
    if (!control.hasAttribute('aria-invalid')) set(control, 'data-hvl-invalid', '');
    if (control.hasAttribute('data-hvl-invalid')) set(control, 'aria-invalid', 'true');
  }

  function unlink(control, box) {
    var ids = tokens(control).filter(function other(id) {
      return id !== box.id;
    });
    set(control, 'aria-describedby', ids.length ? ids.join(' ') : null);
    unmark(control);
  }

  function update() {
    try {
      var seen = new Set();
      Array.prototype.forEach.call(boxes, function check(box) {
        if (!box.parentElement || !box.parentElement.classList.contains('field')) return;
        var before = linked.get(box) || [];
        if (!box.firstChild && before.length === 0) return;
        seen.add(box);
        var controls = box.textContent.trim() ? controlsOf(box) : [];
        before.forEach(function left(control) {
          if (controls.indexOf(control) === -1) unlink(control, box);
        });
        controls.forEach(function each(control) {
          link(control, box, controls.length === 1);
        });
        if (controls.length > 0) linked.set(box, controls);
        else linked.delete(box);
      });
      linked.forEach(function gone(controls, box) {
        if (seen.has(box)) return;
        controls.forEach(function each(control) {
          unlink(control, box);
        });
        linked.delete(box);
      });
    } catch {
      // WHY: linking must never break H5P; a field it misses keeps H5P's own markup.
    }
  }

  // WHY: H5P writes messages (as nodes), rebuilds file fields and starts or stops CKEditor long after this file runs,
  // and CKEditor strips the two attributes from its area, so nodes and those attributes are watched. The script writes
  // only what differs, so the run its own writes cause writes nothing and it settles.
  new MutationObserver(update).observe(document.documentElement, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ['aria-describedby', 'aria-invalid'],
  });
  update();
})();
