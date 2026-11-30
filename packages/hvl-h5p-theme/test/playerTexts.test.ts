/**
 * Tests for the script that gives the message a learner gets when an activity has changed HVL's heading and button
 * (src/playerTexts.js, D-171), in a simulated player document (jsdom): with the integration object's texts it changes
 * that message's heading and button and no other dialog; without texts or without H5P's dialog it does nothing; and
 * it adds no node or handler of its own. Real H5P in Chromium:
 * apps/server/test/learningDesign/safeEditing/learnerStateAfterEdit.browser.int.test.ts.
 *
 * Spec: H5P-008
 */
import { JSDOM, VirtualConsole } from 'jsdom';
import { describe, expect, it } from 'vitest';
import { codeOf, repairScript } from './support/repairDocument.js';

const SCRIPT = repairScript('playerTexts.js');

/** H5P core's dialog, reduced to what it is called with (h5p.js builds its markup from these). */
const DIALOG =
  'H5P.Dialog = function (name, title, content) { this.name = name; this.title = title; this.content = content; };';

/** The call h5p.js makes for a changed activity (H5P core 1.28, h5p.js:120), with its body shortened. */
const RESET_CONTENT = '<p>Endra.</p><div class="h5p-dialog-ok-button" tabIndex="0" role="button">OK</div>';

interface Player {
  H5P: { Dialog: new (name: string, title: string, content: string) => { title: string; content: string } };
}

/** A player document with H5P's dialog and, when given, the integration object the page carries. */
function openPlayer(integration: string | undefined, withDialog = true): Player {
  const dom = new JSDOM('<!doctype html><html lang="nn"><body></body></html>', {
    runScripts: 'outside-only',
    virtualConsole: new VirtualConsole(),
  });
  const window = dom.window as unknown as Record<string, unknown> & {
    eval: (code: string) => void;
    JSON: JSON;
  };
  window.H5P = {};
  if (withDialog) window.eval(DIALOG);
  if (integration !== undefined) window.H5PIntegration = window.JSON.parse(integration);
  window.eval(SCRIPT);
  return window as unknown as Player;
}

const TEXTS = JSON.stringify({
  hvlPlayerTexts: { contentChangedTitle: 'Svara dine er nullstilte', contentChangedOk: 'Greitt' },
});

describe('[H5P-008] the script that gives a changed activity’s message HVL’s heading and button (D-171)', () => {
  it('[H5P-008] changes the heading and the button of that message', () => {
    // Act
    const { H5P } = openPlayer(TEXTS);
    const dialog = new H5P.Dialog('content-user-data-reset', 'Data Reset', RESET_CONTENT);
    // Assert
    expect(dialog.title).toBe('Svara dine er nullstilte');
    expect(dialog.content).toBe(
      '<p>Endra.</p><div class="h5p-dialog-ok-button" tabIndex="0" role="button">Greitt</div>',
    );
    expect(dialog).toBeInstanceOf(H5P.Dialog);
  });

  it('[H5P-008] puts a «$» in the text as written, not as a replacement pattern', () => {
    // Act
    const texts = JSON.stringify({ hvlPlayerTexts: { contentChangedOk: 'OK $& $$' } });
    const dialog = new (openPlayer(texts).H5P.Dialog)('content-user-data-reset', 'Data Reset', RESET_CONTENT);
    // Assert
    expect(dialog.content).toContain('role="button">OK $& $$</div>');
  });

  it('[H5P-008] leaves every other dialog as it is called', () => {
    // Act
    const { H5P } = openPlayer(TEXTS);
    const other = new H5P.Dialog('copyrights', 'Data Reset', RESET_CONTENT);
    // Assert
    expect([other.title, other.content]).toEqual(['Data Reset', RESET_CONTENT]);
  });

  it.each([
    ['no texts (an English learner)', '{}', true],
    ['no integration object', undefined, true],
    ['no dialog (a document without H5P core)', TEXTS, false],
  ])('[H5P-008] does nothing with %s', (_case, integration, withDialog) => {
    // Act
    const player = openPlayer(integration, withDialog);
    // Assert
    if (!withDialog) expect(player.H5P.Dialog).toBeUndefined();
    else {
      const dialog = new player.H5P.Dialog('content-user-data-reset', 'Data Reset', RESET_CONTENT);
      expect([dialog.title, dialog.content]).toEqual(['Data Reset', RESET_CONTENT]);
    }
  });

  it('[H5P-008] runs under the strict H5P policy and adds no node, handler or markup of its own', () => {
    const code = codeOf(SCRIPT);
    expect(code).not.toMatch(
      /\beval\s*\(|new Function|innerHTML|insertAdjacent|addEventListener|createElement/,
    );
    expect(code).not.toMatch(/appendChild|insertBefore|document\.write/);
  });
});
