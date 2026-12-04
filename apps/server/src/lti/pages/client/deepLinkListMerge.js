/**
 * deepLinkListMerge — how the picker's list update changes the page (D-201): it reads the server's answer, merges the
 * new list region into the page keyed by activity, marks new activities «Ny», keeps focus and chooses for the
 * teacher only when nothing is chosen.
 *
 * Why: the dynamic-sort guidance: an updated list must reorder the existing nodes, not rebuild them, or focus and
 *      the teacher's choices are lost. These functions hold no ltik and send nothing; ./deepLinkRefresh.js asks the
 *      server and calls them.
 * Spec: LTI-005, UD-013
 * Invariants:
 *   - `parse` takes the answer only when its HTML, parsed with `DOMParser` (nothing in it runs), is the one
 *     `div` with the region's ID at the root; anything else throws.
 *   - `merge` keeps an unchanged item as the same element and moves it (`moveBefore` where the browser has it), so
 *     its focus stays; it rebuilds a changed item with its choice kept, and removes a gone one, unless it is chosen.
 *     An answer with no activities at all keeps the chosen ones, with their form.
 *   - An item for an activity that was not listed when the page opened gets the word «Ny» after its label, read
 *     with its input through `aria-describedby`; never by colour alone.
 * Collaborators: ./deepLinkRefresh.js, ../deepLinkPickerList.ts (the region's markup).
 * Tests: apps/server/test/lti/pages/deepLinkRefresh.browser.test.ts,
 *   apps/server/test/lti/pages/deepLinkRefreshTriggers.browser.test.ts,
 *   apps/server/test/lti/pages/deepLinkRefreshChoice.browser.test.ts
 */
(function deepLinkListMerge() {
  'use strict';
  var CHOICE = 'input[name="contentId"]';

  /** The activity ID of a list item. */
  function idOf(li) {
    var input = li.querySelector(CHOICE);
    return input ? input.value : '';
  }

  /** The list items of a region, by activity ID. */
  function itemsOf(root) {
    var items = new Map();
    root.querySelectorAll('li').forEach(function (li) {
      items.set(idOf(li), li);
    });
    return items;
  }

  /** The activity IDs a region offers to choose. */
  function selectableOf(root) {
    return new Set(
      Array.from(root.querySelectorAll(CHOICE + ':not(:disabled)'), function (input) {
        return input.value;
      }),
    );
  }

  /** Reads the server's answer: the region alone, or an error. */
  function parse(answer, regionId) {
    if (!answer || typeof answer.html !== 'string') throw new Error('malformed');
    var body = new DOMParser().parseFromString(answer.html, 'text/html').body;
    var root = body.firstElementChild;
    // SECURITY: only the region itself is taken, never another part of a page or a second element.
    if (!root || body.children.length !== 1 || root.tagName !== 'DIV' || root.id !== regionId) {
      throw new Error('not the list region');
    }
    return root;
  }

  /** Marks an item «Ny» unless its activity was listed when the page opened. */
  function markNew(li, known, text) {
    var input = li.querySelector(CHOICE);
    var label = li.querySelector('label');
    if (!input || !label || known.has(input.value)) return;
    var tag = document.createElement('span');
    tag.className = 'hvl-new-tag';
    tag.id = input.id + '-new';
    tag.textContent = text;
    label.insertAdjacentElement('afterend', tag);
    label.insertAdjacentText('afterend', ' ');
    var described = input.getAttribute('aria-describedby');
    // A11Y: the word is read with the input, as a draft's reason is.
    input.setAttribute('aria-describedby', described ? tag.id + ' ' + described : tag.id);
  }

  /** Moves a node into place, keeping its focus where the browser can. */
  function move(parent, node, ref) {
    if (node.isConnected && typeof parent.moveBefore === 'function') {
      try {
        parent.moveBefore(node, ref);
        return;
      } catch {
        // WHY: an older browser or an odd state; inserting still gives the order, and focus is put back after.
      }
    }
    parent.insertBefore(node, ref);
  }

  /** A server item as a node of this page, marked, with the live item's choice kept. */
  function adopt(li, live, mark) {
    var node = document.importNode(li, true);
    mark(node);
    var before = live && live.querySelector(CHOICE);
    var after = node.querySelector(CHOICE);
    if (before && after && before.checked && !after.disabled) after.checked = true;
    return node;
  }

  /**
   * Merges the server's region into the page.
   * @returns {boolean} Whether anything on the page changed.
   */
  function merge(region, last, next, mark) {
    var liveList = region.querySelector('ul');
    var nextList = next.querySelector('ul');
    // PEDAGOGY: an answer with no activities (the last one was archived in the other tab) keeps what is chosen.
    var keepChosen = Boolean(liveList && !nextList && liveList.querySelector(CHOICE + ':checked'));
    if (!liveList || (!nextList && !keepChosen)) {
      // WHY: an empty list became a form, or the other way round, with nothing chosen; nothing can be kept.
      if (last.isEqualNode(next)) return false;
      region.replaceChildren.apply(
        region,
        Array.from(next.childNodes, function (node) {
          return document.importNode(node, true);
        }),
      );
      region.querySelectorAll('li').forEach(mark);
      return true;
    }
    var old = itemsOf(last);
    var live = itemsOf(region);
    var listed = itemsOf(next);
    var order = Array.from(nextList ? nextList.children : [], function (li) {
      var id = idOf(li);
      var same = old.has(id) && live.has(id) && old.get(id).isEqualNode(li);
      return same ? live.get(id) : adopt(li, live.get(id), mark);
    });
    // PEDAGOGY: a chosen activity the list no longer holds (it shows the newest 200) stays chosen, last; the server
    // checks every choice again when it is placed, so one archived meanwhile is refused there.
    live.forEach(function (li, id) {
      var input = li.querySelector(CHOICE);
      if (!listed.has(id) && input && input.checked) order.push(li);
    });
    var changed = false;
    live.forEach(function (li) {
      if (order.indexOf(li) !== -1) return;
      li.remove();
      changed = true;
    });
    order.forEach(function (node, index) {
      var at = liveList.children[index];
      if (at === node) return;
      move(liveList, node, at || null);
      changed = true;
    });
    return changed;
  }

  /** Puts focus back where it was, or on the same activity's new input, or on the page heading. */
  function restoreFocus(element, id) {
    if (!element || document.activeElement === element) return;
    var again = element.isConnected ? element : id && document.getElementById(id);
    // A11Y: focus never falls to the start of the document; a removed item sends it to the heading.
    (again || document.querySelector('h1')).focus();
  }

  /**
   * Chooses the first (newest) activity `isCandidate` accepts, when nothing is chosen.
   * @returns {string | null} The chosen activity's title, or null.
   */
  function preChoose(region, isCandidate) {
    if (region.querySelector(CHOICE + ':checked')) return null;
    var inputs = Array.from(region.querySelectorAll(CHOICE + ':not(:disabled)'));
    var input = inputs.find(function (candidate) {
      return isCandidate(candidate.value);
    });
    if (!input) return null;
    input.checked = true;
    var label = region.querySelector('label[for="' + CSS.escape(input.id) + '"]');
    return label ? label.textContent : '';
  }

  var api = {
    idsOf: function (root) {
      return new Set(itemsOf(root).keys());
    },
    selectableOf: selectableOf,
    parse: parse,
    markNew: markNew,
    merge: merge,
    restoreFocus: restoreFocus,
    preChoose: preChoose,
  };
  Object.defineProperty(window, 'hvliDeepLinkListMerge', { value: Object.freeze(api) });
})();
