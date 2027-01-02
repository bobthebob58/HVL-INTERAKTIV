/**
 * Tests for the script that gives H5P's editor HVL's texts (src/editorTexts.js, D-166), in a simulated editor frame
 * (jsdom): with the integration object's texts it replaces those keys of `H5PEditor.language.core` after the
 * editor's language file, skips a key the editor has not loaded as a text and one that reaches a prototype, leaves
 * the content types' texts alone, does nothing without texts or without the editor, and adds no node or handler.
 * For two words H5P writes in its program code (D-171) it adds the type list's search word, and no other key, and
 * names the metadata form's `additionals` group, and no other group. The word «Close», which the upload tab asks for
 * and no language file has, is the editor's own word for closing, also for an English author (D-245).
 * Real H5P in Chromium: apps/server/test/h5p/editorTexts.browser.int.test.ts.
 *
 * Spec: H5P-008
 */
import { JSDOM, VirtualConsole } from 'jsdom';
import { describe, expect, it } from 'vitest';
import { codeOf, repairScript } from './support/repairDocument.js';

const SCRIPT = repairScript('editorTexts.js');

/** The editor's language object after `language/nn.js` ran, as JSON (parsed inside the frame). */
const EDITOR = JSON.stringify({
  widgets: {},
  language: {
    core: { collapseAllContent: 'Collapse all content', removeImage: 'Fjern bilde', filters: { level: {} } },
    'H5P.Column': { libraryStrings: { add: 'Add' } },
  },
});

interface Frame {
  H5PEditor?: {
    language: Record<string, Record<string, unknown>>;
    widgets: Record<string, new (...args: unknown[]) => { field: { name: string; label: string } }>;
  };
  Object: ObjectConstructor;
}

/** The editor's group widget, as h5peditor.js defines it: it keeps the field it is given. */
const GROUP_WIDGET = 'H5PEditor.widgets.group = function (parent, field) { this.field = field; };';

/**
 * An editor frame after `language/nn.js` ran, with the integration object H5P's editor copies from the page. Both are
 * parsed from JSON inside the frame, as the page's data block is, so `__proto__` arrives as a key of its own. `words`
 * are more of the editor's own words.
 */
function openFrame(
  integration: string | undefined,
  withEditor = true,
  words: Record<string, string> = {},
): Frame {
  const dom = new JSDOM('<!doctype html><html lang="nn"><body></body></html>', {
    runScripts: 'outside-only',
    virtualConsole: new VirtualConsole(),
  });
  const window = dom.window as unknown as Record<string, unknown> & {
    eval: (code: string) => void;
    JSON: JSON;
  };
  if (integration !== undefined) window.H5PIntegration = window.JSON.parse(integration);
  if (withEditor) window.H5PEditor = window.JSON.parse(EDITOR);
  if (withEditor) window.eval(`Object.assign(H5PEditor.language.core, ${JSON.stringify(words)})`);
  if (withEditor) window.eval(GROUP_WIDGET);
  window.eval(SCRIPT);
  return window as unknown as Frame;
}

describe('[H5P-008] the script that gives H5P’s editor HVL’s texts', () => {
  it('[H5P-008] replaces the editor’s texts it is given, and leaves the others and the content types’ alone', () => {
    // Act
    const frame = openFrame(
      JSON.stringify({
        hvlEditorTexts: {
          core: { collapseAllContent: 'Fald saman alt innhald', removeImage: 'Fjern bilete' },
        },
      }),
    );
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
    // Arrange
    const core =
      '{"unknownKey":"Ukjend","filters":"Filter","__proto__":{"polluted":"yes"},"constructor":"x","toString":"y"}';
    // Act
    const frame = openFrame(`{"hvlEditorTexts":{"core":${core}}}`);
    // Assert
    const language = frame.H5PEditor!.language.core!;
    expect(Object.keys(language).sort()).toEqual(['collapseAllContent', 'filters', 'removeImage']);
    expect(language.filters).toEqual({ level: {} });
    expect(Object.getPrototypeOf(language)).toBe(frame.Object.prototype);
    expect(language.constructor).toBe(frame.Object);
    expect(typeof language.toString).toBe('function');
    expect((frame.Object.prototype as unknown as Record<string, unknown>).polluted).toBeUndefined();
  });

  it.each([
    ['no texts (an English author)', '{}', true],
    ['no integration object', undefined, true],
    ['no editor (a player document)', '{"hvlEditorTexts":{"core":{"collapseAllContent":"X"}}}', false],
  ])('[H5P-008] does nothing with %s', (_case, integration, withEditor) => {
    // Act
    const frame = openFrame(integration, withEditor);
    // Assert
    if (withEditor) expect(frame.H5PEditor!.language.core!.collapseAllContent).toBe('Collapse all content');
    else expect(frame.H5PEditor).toBeUndefined();
  });

  it('[H5P-008] adds the type list’s search word, and no other key the editor lacks (D-171)', () => {
    // Act
    const frame = openFrame(
      JSON.stringify({
        hvlEditorTexts: {
          core: { collapseAllContent: 'Fald saman alt innhald' },
          program: { contentTypeSearchCreatePlaceholder: 'Søk etter innhaldstypen du vil lage', other: 'x' },
        },
      }),
    );
    // Assert
    const core = frame.H5PEditor!.language.core!;
    expect(core.contentTypeSearchCreatePlaceholder).toBe('Søk etter innhaldstypen du vil lage');
    expect(core.collapseAllContent).toBe('Fald saman alt innhald');
    expect(core).not.toHaveProperty('other');
  });

  it.each([
    ['an English author, who has no texts of HVL’s', '{}', 'Close'],
    ['an author with texts', '{"hvlEditorTexts":{"core":{"removeImage":"Fjern bilete"}}}', 'Lukk'],
    ['an author whose word for closing is HVL’s', '{"hvlEditorTexts":{"core":{"close":"Lat att"}}}', 'Lukk'],
  ])('[H5P-008] names the upload message’s close button by the editor’s word: %s', (_who, page, close) => {
    // Act
    const frame = openFrame(page, true, { close });
    // Assert
    const core = frame.H5PEditor!.language.core!;
    expect(core.Close).toBe(core.close);
    expect(core.Close).toBe(page.includes('Lat att') ? 'Lat att' : close);
  });

  it('[H5P-008] leaves a «Close» the editor has itself, and adds none without the editor’s word', () => {
    expect(openFrame('{}', true, { close: 'Lukk', Close: 'Steng' }).H5PEditor!.language.core!.Close).toBe(
      'Steng',
    );
    expect(openFrame('{}').H5PEditor!.language.core).not.toHaveProperty('Close');
  });

  it('[H5P-008] names the metadata form’s `additionals` group, and leaves every other group as given (D-171)', () => {
    // Arrange
    const frame = openFrame(
      JSON.stringify({
        hvlEditorTexts: { program: { metadataAdditionalInformation: 'Tilleggsopplysningar' } },
      }),
    );
    const Group = frame.H5PEditor!.widgets.group!;
    // Act: the metadata form's own call, and an ordinary group of a content type
    const additionals = new Group({}, { name: 'additionals', label: 'Additional information', fields: [] });
    const behaviour = new Group({}, { name: 'behaviour', label: 'Additional information', fields: [] });
    // Assert
    expect(additionals.field).toEqual({ name: 'additionals', label: 'Tilleggsopplysningar', fields: [] });
    expect(behaviour.field.label).toBe('Additional information');
    expect(additionals).toBeInstanceOf(Group);
  });

  it('[H5P-008] runs under the strict H5P policy and adds no node, handler or markup', () => {
    const code = codeOf(SCRIPT);
    expect(code).not.toMatch(
      /\beval\s*\(|new Function|innerHTML|insertAdjacent|addEventListener|createElement/,
    );
    expect(code).not.toMatch(/appendChild|insertBefore|document\.write/);
  });
});
