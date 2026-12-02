/**
 * Tests for the script that marks the H5P editor's message boxes and says new messages (src/editorErrors.js, D-158),
 * in a simulated framed document (jsdom) with the theme's generated stylesheet: the editor's frame in the activity's
 * language inside a page in the interface language. A box gets the page's language; a new message is said once in
 * the script's status region, «Feil: …»; H5P checking the field again with the same message says nothing, while a
 * message after a fix, a second field's message or InteractiveVideo's un-hidden time conflict is said; a hidden box
 * says nothing; the script adds nothing inside H5P's boxes. Real H5P in Chromium:
 * apps/server/test/h5p/editorErrors.browser.int.test.ts.
 *
 * Spec: UD-013, UD-010
 */
import { readFileSync } from 'node:fs';
import { JSDOM, VirtualConsole, type DOMWindow } from 'jsdom';
import { describe, expect, it } from 'vitest';
import { codeOf, repairScript } from './support/repairDocument.js';

const SCRIPT = repairScript('editorErrors.js');
const CSS = readFileSync(new URL('../dist/hvl-feedback-prefixes.css', import.meta.url), 'utf8');
/** H5P's editor wrapper with two fields as `wrapFieldMarkup` writes them, and InteractiveVideo's hidden message. */
const EDITOR = `<div class="h5p-editor h5peditor">
  <div class="field text"><input id="title"><div class="h5p-errors" id="box"></div></div>
  <div class="field text"><input id="alt"><div class="h5p-errors" id="other"></div></div>
  <div class="h5peditor-field-description h5peditor-conflicting-time-msg h5p-hide" id="conflict">Tid i konflikt.</div>
</div>`;
const REQUIRED = '<p>"Tekstfelt" er påkravd og må ha ein verdi.</p>';

/** The editor's frame, in the activity's language `en`, inside a page in `pageLang`; the script runs in the frame. */
function openFramedEditor(pageLang: string, options: { parentThrows?: boolean } = {}) {
  const dom = new JSDOM(`<!doctype html><html lang="${pageLang}"><body><iframe></iframe></body></html>`, {
    runScripts: 'outside-only',
    virtualConsole: new VirtualConsole(),
  });
  // WHY: jsdom gives a frame its own window, typed as the DOM's `Window`; it has jsdom's `eval`.
  const frame = dom.window.document.querySelector('iframe')!.contentWindow as unknown as DOMWindow;
  frame.document.open();
  frame.document.write(
    `<!doctype html><html lang="en"><head><style>${CSS}</style></head><body>${EDITOR}</body></html>`,
  );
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
  const $ = (id: string) => document.getElementById(id)!;
  const region = () => document.querySelector('.hvl-editor-announcer');
  const heard = () => [...(region()?.querySelectorAll('p') ?? [])].map((p) => p.textContent);
  return { frame, document, settle, $, region, heard };
}

describe('[UD-013] the script that marks the H5P editor’s message boxes and says new messages', () => {
  it('[UD-013] keeps a status region in the interface language ready before any message', () => {
    // Act
    const { region } = openFramedEditor('nn');
    // Assert
    expect([region()?.getAttribute('role'), region()?.getAttribute('lang'), region()?.textContent]).toEqual([
      'status',
      'nn',
      '',
    ]);
  });

  it('[UD-013] says a new message once, «Feil: …», and marks the box with the page’s language', async () => {
    // Arrange
    const { document, settle, $, heard } = openFramedEditor('nn');
    // Act
    $('box').innerHTML = REQUIRED;
    await settle();
    // Assert
    expect(heard()).toEqual(['Feil: "Tekstfelt" er påkravd og må ha ein verdi.']);
    expect([$('box').getAttribute('lang'), $('box').getAttribute('aria-live')]).toEqual(['nn', null]);
    expect(document.documentElement.getAttribute('lang')).toBe('en');
  });

  it('[UD-013] says nothing when H5P checks the field again with the same message, as on «Lagre» or «Kopier»', async () => {
    // Arrange
    const { settle, $, region } = openFramedEditor('nn');
    $('box').innerHTML = REQUIRED;
    await settle();
    const first = region()?.firstElementChild;
    // Act: H5P's check empties the box and writes the message again in one go
    $('box').innerHTML = '';
    $('box').insertAdjacentHTML('beforeend', REQUIRED);
    await settle();
    // Assert
    expect(region()?.firstElementChild).toBe(first);
  });

  it('[UD-013] says the message again after the field was right, and says another field’s message', async () => {
    // Arrange
    const { settle, $, heard } = openFramedEditor('en');
    $('box').innerHTML = REQUIRED;
    await settle();
    $('box').innerHTML = '';
    await settle();
    // Act
    $('box').innerHTML = REQUIRED;
    $('other').innerHTML = '<p>"Text field" is required and must have a value.</p>';
    await settle();
    // Assert
    expect(heard()).toEqual([
      'Error: "Tekstfelt" er påkravd og må ha ein verdi.',
      'Error: "Text field" is required and must have a value.',
    ]);
  });

  it('[UD-013] says InteractiveVideo’s time conflict when it is shown, and a hidden box says nothing', async () => {
    // Arrange
    const { settle, $, heard } = openFramedEditor('nb');
    Object.assign($('other'), { checkVisibility: () => false });
    // Act
    $('other').innerHTML = REQUIRED;
    $('conflict').classList.remove('h5p-hide');
    await settle();
    // Assert
    expect(heard()).toEqual(['Feil: Tid i konflikt.']);
  });

  it('[UD-013] adds nothing inside H5P’s box: emptied, it is empty again, as H5P checks it', async () => {
    // Arrange
    const { settle, $ } = openFramedEditor('nb');
    $('box').innerHTML = REQUIRED;
    await settle();
    // Act
    const withMessage = [$('box').children.length, $('box').innerHTML];
    $('box').innerHTML = '';
    await settle();
    // Assert
    expect(withMessage).toEqual([1, REQUIRED]);
    expect([$('box').children.length, $('box').innerHTML]).toEqual([0, '']);
  });

  it.each([
    ['a page language that is not one of the interface languages', 'de', {}],
    ['a page around the frame that cannot be read', 'nn', { parentThrows: true }],
  ])('[UD-013] leaves lang alone for %s, and still says the message', async (_case, lang, options) => {
    // Arrange
    const { settle, $, heard } = openFramedEditor(lang, options);
    // Act
    $('box').innerHTML = REQUIRED;
    await settle();
    // Assert
    expect($('box').getAttribute('lang')).toBeNull();
    expect(heard()).toEqual(['Error: "Tekstfelt" er påkravd og må ha ein verdi.']);
  });

  it('[UD-013] a document without H5P’s editor (a player) gets no status region, whatever changes in it', async () => {
    // Arrange
    const dom = new JSDOM(
      '<!doctype html><html lang="nn"><body><div class="h5p-content"></div></body></html>',
      {
        runScripts: 'outside-only',
        virtualConsole: new VirtualConsole(),
      },
    );
    dom.window.eval(SCRIPT);
    // Act: the player changes its own markup, as every activity does
    dom.window.document.querySelector('.h5p-content')!.innerHTML = '<div class="h5p-question">Spørsmål</div>';
    await new Promise((resolve) => dom.window.setTimeout(resolve, 0));
    dom.window.document.dispatchEvent(new dom.window.Event('DOMContentLoaded'));
    // Assert
    expect(dom.window.document.querySelector('.hvl-editor-announcer')).toBeNull();
    expect(dom.window.document.body.children).toHaveLength(1);
  });

  it('[UD-013] a second copy does nothing, and the code adds one node of its own, to the body', async () => {
    // Arrange
    const { frame, settle, document } = openFramedEditor('en');
    // Act
    frame.eval(SCRIPT);
    await settle();
    // Assert
    expect(document.querySelectorAll('.hvl-editor-announcer')).toHaveLength(1);
    expect(codeOf(SCRIPT)).not.toMatch(/innerHTML|insertAdjacent|insertBefore|\.remove\(|\.append\(/);
    expect(codeOf(SCRIPT).match(/appendChild\([^)]*\)/g)).toEqual(['appendChild(region)']);
  });
});
