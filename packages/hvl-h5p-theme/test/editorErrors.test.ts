/**
 * Tests for the script that marks the H5P editor's message boxes (src/editorErrors.js, D-158) in a simulated framed
 * document (jsdom): the editor's frame in the activity's language inside a page in the interface language. Every box,
 * also one H5P adds later, gets the page's language and a polite live region; the script adds no node or text, so a
 * box H5P has cleared still counts as empty; an unreadable or unknown page language leaves `lang` alone. Real H5P in
 * Chromium: apps/server/test/h5p/editorErrors.browser.int.test.ts.
 *
 * Spec: UD-013, UD-010
 */
import { JSDOM, VirtualConsole, type DOMWindow } from 'jsdom';
import { describe, expect, it } from 'vitest';
import { codeOf, repairScript } from './support/repairDocument.js';

const SCRIPT = repairScript('editorErrors.js');
/** A field as H5P's `wrapFieldMarkup` writes it, with its empty message box. */
const FIELD =
  '<div class="field field-name-title text"><input id="title"><div class="h5p-errors" id="box"></div></div>';

/** The editor's frame, in the activity's language `en`, inside a page in `pageLang`; the script runs in the frame. */
function openFramedEditor(pageLang: string, options: { parentThrows?: boolean } = {}) {
  const dom = new JSDOM(`<!doctype html><html lang="${pageLang}"><body><iframe></iframe></body></html>`, {
    runScripts: 'outside-only',
    virtualConsole: new VirtualConsole(),
  });
  // WHY: jsdom gives a frame its own window, typed as the DOM's `Window`; it has jsdom's `eval`.
  const frame = dom.window.document.querySelector('iframe')!.contentWindow as unknown as DOMWindow;
  frame.document.open();
  frame.document.write(`<!doctype html><html lang="en"><body>${FIELD}</body></html>`);
  frame.document.close();
  if (options.parentThrows) {
    // WHY: a page on another origin (our player inside Canvas) throws on any read of its document.
    Object.defineProperty(frame, 'parent', {
      get() {
        throw new Error('cross-origin');
      },
    });
  }
  frame.eval(SCRIPT);
  const document = frame.document;
  const settle = () => new Promise((resolve) => frame.setTimeout(resolve, 0));
  const attrs = (element: Element) => [element.getAttribute('lang'), element.getAttribute('aria-live')];
  return { frame, document, settle, attrs, box: document.getElementById('box')! };
}

describe('[UD-013] the script that marks the H5P editor’s message boxes', () => {
  it('[UD-013] gives each box the language of the page around the frame and a polite live region', async () => {
    // Arrange
    const { document, settle, attrs, box } = openFramedEditor('nn');
    // Act
    const later = document.createElement('div');
    later.innerHTML = '<div class="h5p-errors" id="later"></div>';
    document.body.append(later);
    await settle();
    // Assert
    expect(attrs(box)).toEqual(['nn', 'polite']);
    expect(attrs(document.getElementById('later')!)).toEqual(['nn', 'polite']);
    expect(document.documentElement.getAttribute('lang')).toBe('en');
  });

  it('[UD-013] adds no node or text: a box H5P has cleared is empty again, as H5P checks it', async () => {
    // Arrange
    const { settle, box } = openFramedEditor('nb');
    // Act
    box.innerHTML = '<p>Tekstfeltet er påkrevd.</p>';
    await settle();
    const withMessage = [box.children.length, box.innerHTML];
    box.innerHTML = '';
    await settle();
    // Assert
    expect(withMessage).toEqual([1, '<p>Tekstfeltet er påkrevd.</p>']);
    expect([box.children.length, box.innerHTML]).toEqual([0, '']);
  });

  it.each([
    ['a page language that is not one of the interface languages', 'de', {}],
    ['a page around the frame that cannot be read', 'nn', { parentThrows: true }],
  ])('[UD-013] leaves lang alone for %s, and still makes the box a live region', (_case, lang, options) => {
    // Act
    const { attrs, box } = openFramedEditor(lang, options);
    // Assert
    expect(attrs(box)).toEqual([null, 'polite']);
  });

  it('[UD-013] a second copy does nothing, and the code writes attributes only', () => {
    // Arrange
    const { frame, attrs, box } = openFramedEditor('en');
    box.setAttribute('aria-live', 'off');
    // Act
    frame.eval(SCRIPT);
    // Assert
    expect(attrs(box)).toEqual(['en', 'off']);
    expect(codeOf(SCRIPT)).not.toMatch(
      /append|insertBefore|replaceWith|\.remove\(|innerHTML|textContent\s*=|createElement/,
    );
  });
});
