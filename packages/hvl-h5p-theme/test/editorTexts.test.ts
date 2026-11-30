/**
 * Tests for the script that gives H5P's editor HVL's texts (src/editorTexts.js, D-166), in a simulated editor frame
 * (jsdom): with the integration object's texts it replaces those keys of `H5PEditor.language.core` after the
 * editor's language file, skips a key the editor has not loaded as a text and one that reaches a prototype, leaves
 * the content types' texts alone, does nothing without texts or without the editor, and adds no node or handler.
 * Real H5P in Chromium: apps/server/test/h5p/editorTexts.browser.int.test.ts.
 *
 * Spec: H5P-008
 */
import { JSDOM, VirtualConsole } from 'jsdom';
import { describe, expect, it } from 'vitest';
import { codeOf, repairScript } from './support/repairDocument.js';

const SCRIPT = repairScript('editorTexts.js');

/** An editor frame after `language/nn.js` ran, with the integration object H5P's editor copies from the page. */
function openFrame(integration: unknown, withEditor = true) {
  const dom = new JSDOM('<!doctype html><html lang="nn"><body></body></html>', {
    runScripts: 'outside-only',
    virtualConsole: new VirtualConsole(),
  });
  const window = dom.window as unknown as Record<string, unknown> & { eval: (code: string) => void };
  window.H5PIntegration = integration;
  if (withEditor)
    window.H5PEditor = {
      language: {
        core: {
          collapseAllContent: 'Collapse all content',
          removeImage: 'Fjern bilde',
          filters: { level: {} },
        },
        'H5P.Column': { libraryStrings: { add: 'Add' } },
      },
    };
  window.eval(SCRIPT);
  return window as unknown as { H5PEditor?: { language: Record<string, Record<string, unknown>> } };
}

describe('[H5P-008] the script that gives H5P’s editor HVL’s texts', () => {
  it('[H5P-008] replaces the editor’s texts it is given, and leaves the others and the content types’ alone', () => {
    // Act
    const frame = openFrame({
      hvlEditorTexts: { core: { collapseAllContent: 'Fald saman alt innhald', removeImage: 'Fjern bilete' } },
    });
    // Assert
    const language = frame.H5PEditor!.language;
    expect(language.core).toEqual({
      collapseAllContent: 'Fald saman alt innhald',
      removeImage: 'Fjern bilete',
      filters: { level: {} },
    });
    expect(language['H5P.Column']).toEqual({ libraryStrings: { add: 'Add' } });
  });

  it('[H5P-008] skips a key the editor has not loaded as a text, and one that would reach a prototype', () => {
    // Act
    const frame = openFrame({
      hvlEditorTexts: { core: { unknownKey: 'Ukjend', filters: 'Filter', __proto__: { polluted: 'yes' } } },
    });
    // Assert
    const core = frame.H5PEditor!.language.core!;
    expect(Object.keys(core).sort()).toEqual(['collapseAllContent', 'filters', 'removeImage']);
    expect(core.filters).toEqual({ level: {} });
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });

  it.each([
    ['no texts (an English author)', {}, true],
    ['no integration object', undefined, true],
    ['no editor (a player document)', { hvlEditorTexts: { core: { collapseAllContent: 'X' } } }, false],
  ])('[H5P-008] does nothing with %s', (_case, integration, withEditor) => {
    // Act
    const frame = openFrame(integration, withEditor);
    // Assert
    if (withEditor) expect(frame.H5PEditor!.language.core!.collapseAllContent).toBe('Collapse all content');
    else expect(frame.H5PEditor).toBeUndefined();
  });

  it('[H5P-008] runs under the strict H5P policy and adds no node, handler or markup', () => {
    const code = codeOf(SCRIPT);
    expect(code).not.toMatch(
      /\beval\s*\(|new Function|innerHTML|insertAdjacent|addEventListener|createElement/,
    );
    expect(code).not.toMatch(/appendChild|insertBefore|document\.write/);
  });
});
