/**
 * Tests for our editor page template: no inline script, inert and escaped JSON blocks, the page language and title,
 * a save button with a polite status region, the server pages' and the save choice's stylesheets, the save choice's
 * texts for the portal and Canvas, the notice about files that are gone, and only same-origin first scripts.
 *
 * Spec: SEC-008, H5P-006, H5P-007, UD-010, DATA-011, PROD-003, UD-002, PROD-013
 */
import type { IIntegration } from '@lumieducation/h5p-server';
import { describe, expect, it } from 'vitest';
import { renderEditorPage, type EditorPageInput } from '../../../src/h5p/render/editorPage.js';
import { LOCALES, t } from '../../../src/i18n/translate.js';
import { saveChoiceMessages } from '../../../src/learningDesign/safeEditing/saveChoiceMessages.js';
import { saveOutdatedMessages } from '../../../src/learningDesign/safeEditing/saveOutdatedMessages.js';
import { inlineScriptTags, integrationFromPage } from '../../support/playerIntegration.js';

/** The messages the page hands its script. */
interface Messages {
  readonly blocked: string;
  readonly goToField: string;
  readonly errorLabel: string;
  readonly fieldNotReached: string;
  readonly titleNotReached: string;
}

const input = (over: Partial<EditorPageInput> = {}): EditorPageInput => ({
  integration: {
    editor: { language: 'nn' },
    l10n: { title: '</script><script>alert(1)</script>' },
  } as unknown as IIntegration,
  scripts: ['/h5p/core/js/jquery.js?version=1.28.0'],
  styles: ['/h5p/core/styles/h5p.css?version=1.28.0'],
  contentId: 'c1',
  token: { name: 'csrf', value: 'tok"en' },
  ...over,
});

/** The JSON the page hands its script in `#hvl-editor-config`. */
const configOf = <T>(html: string): T =>
  JSON.parse(/id="hvl-editor-config">(.*?)<\/script>/s.exec(html)?.[1] ?? '{}') as T;

describe('[SEC-008] editor page template', () => {
  it('[SEC-008] has no inline script and keeps markup in the data inert and unchanged', () => {
    // Act
    const html = renderEditorPage(input(), 'nn');
    // Assert
    expect(inlineScriptTags(html)).toEqual([]);
    expect(html.match(/<script>alert/g)).toBeNull();
    expect(integrationFromPage<{ l10n: { title: string } }>(html)?.l10n.title).toBe(
      '</script><script>alert(1)</script>',
    );
    expect(configOf<{ token: { value: string } }>(html).token.value).toBe('tok"en');
  });

  it('[UD-010] names the page language and title and offers one save button with a polite status region', () => {
    const html = renderEditorPage(input(), 'en');
    expect(html).toContain('<html lang="en">');
    expect(html).toContain('<title>Edit activity</title>');
    expect(html).toContain('<button type="button" id="hvl-editor-save" disabled>Save</button>');
    expect(html).toContain('<p id="hvl-editor-status" role="status" aria-live="polite"></p>');
    expect(html).toContain('<div class="hvl-error-summary" hidden><ul id="hvl-editor-findings"></ul></div>');
  });

  it('[UD-002] links the server pages’ stylesheet after H5P’s styles, so its own controls use the tokens', () => {
    const html = renderEditorPage(input(), 'nn');
    const own = html.indexOf('<link rel="stylesheet" href="/static/pages/serverPages.css">');
    expect(own).toBeGreaterThan(html.indexOf('href="/h5p/core/styles/h5p.css?version=1.28.0"'));
    expect(html).toContain('<main class="hvl-editor">');
  });

  it('[PROD-013] links the save choice’s stylesheet after the server pages’ one', () => {
    const html = renderEditorPage(input(), 'nn');
    const pages = html.indexOf('href="/static/pages/serverPages.css"');
    expect(html.indexOf('<link rel="stylesheet" href="/static/pages/editorSaveChoice.css">')).toBeGreaterThan(
      pages,
    );
  });

  it('[PROD-013] hands the script the two questions at a save for where it runs: the portal’s with a copy, Canvas’s with the pointer', () => {
    // Arrange
    type Config = Record<'saveChoice' | 'saveOutdated', Record<string, string>>;
    const textsOf = (inCanvas: boolean) => ({
      inCanvas,
      saveChoice: saveChoiceMessages('nb', inCanvas),
      saveOutdated: saveOutdatedMessages('nb', inCanvas),
    });
    // Act
    const portal = configOf<Config>(renderEditorPage(input(), 'nb'));
    const canvas = configOf<Config>(renderEditorPage(input({ token: { name: 'ltik', value: 'l' } }), 'nb'));
    // Assert
    expect(portal).toMatchObject(textsOf(false));
    expect(canvas).toMatchObject(textsOf(true));
    for (const question of ['saveChoice', 'saveOutdated'] as const) {
      expect(Object.keys(canvas[question])).not.toContain('saveAsCopy');
      expect(Object.keys(portal[question])).not.toContain('canvasPointer');
    }
  });

  it.each(LOCALES)(
    '[H5P-006] has an empty, hidden notice for files that are gone, and hands the script its texts in %s',
    (locale) => {
      // Act
      const html = renderEditorPage(input(), locale);
      const { lostFiles } = configOf<{ lostFiles: Record<string, string> }>(html);
      // Assert
      expect(html).toContain('<div id="hvl-editor-lost" class="hvl-notice" hidden></div>');
      expect(lostFiles).toEqual({
        saved: t('page.lostFiles.saved', {}, locale),
        heading: t('page.lostFiles.heading', {}, locale),
        body: t('page.lostFiles.body', {}, locale),
        label: t('page.lostFiles.label', {}, locale),
        goToField: t('page.editor.goToField', {}, locale),
        goOn: t('page.lostFiles.goOn', {}, locale),
        goOnFirst: t('page.lostFiles.goOnFirst', {}, locale),
      });
      expect(lostFiles.saved).toContain('{{count}}');
    },
  );

  it('[H5P-007] hands the script the status text for while «Lagre» waits for H5P’s editor, in the page language', () => {
    const config = configOf<{ messages: { loading: string } }>(renderEditorPage(input(), 'nb'));
    expect(config.messages.loading).toBe(t('page.loading', {}, 'nb'));
    expect(config.messages.loading).toBe('Åpner aktiviteten …');
  });

  it('[PROD-003] hands the script the blocked-save count message in the page language, with the count left open', () => {
    const config = configOf<{ messages: { blockedErrors: string } }>(renderEditorPage(input(), 'nb'));
    expect(config.messages.blockedErrors).toBe('Feil som må rettes eller begrunnes: {{count}}.');
  });

  it('[PROD-003] tells a Canvas author to fix the errors, and only a portal author that unpublishing is possible', () => {
    // Arrange
    const messagesOf = (html: string) => configOf<{ messages: Messages }>(html).messages;
    // Act
    const portal = messagesOf(renderEditorPage(input(), 'nn'));
    const canvas = messagesOf(renderEditorPage(input({ token: { name: 'ltik', value: 'l' } }), 'nn'));
    // Assert
    expect(portal.blocked).toBe(t('page.editor.blockedSave', {}, 'nn'));
    expect(canvas.blocked).toBe(t('page.editor.blockedSaveCanvas', {}, 'nn'));
    expect(canvas.blocked).not.toMatch(/utkast/);
    expect(portal.blocked).toMatch(/utkast/);
    expect([canvas.goToField, canvas.errorLabel, canvas.fieldNotReached, canvas.titleNotReached]).toEqual([
      'Gå til feltet',
      'Feil',
      t('page.editor.fieldNotReached', {}, 'nn'),
      t('page.editor.titleNotReached', {}, 'nn'),
    ]);
  });

  it('[DATA-011] loads the data blocks, then the boot script, then H5P, and our editor boot script last', () => {
    // Act
    const html = renderEditorPage(input({ firstScripts: ['/static/lti/ltikLanding.js'] }), 'nn');
    // Assert
    const order = [
      '/static/lti/ltikLanding.js',
      'id="h5p-integration"',
      'id="hvl-editor-config"',
      '/h5p/boot/h5pIntegration.js',
      'jquery.js',
      '/h5p/boot/editorFieldReveal.js',
      '/h5p/boot/editorFields.js',
      '/h5p/boot/editorSession.js',
      '/h5p/boot/editorSaveRequests.js',
      '/h5p/boot/editorDialog.js',
      '/h5p/boot/editorSaveChoice.js',
      '/h5p/boot/editorOutdated.js',
      '/h5p/boot/editorSaveAnswers.js',
      '/h5p/boot/editorLostFiles.js',
      '/h5p/boot/editorErrorList.js',
      '/h5p/boot/editorStatus.js',
      '/h5p/boot/editorStart.js',
      '/h5p/boot/editorTypeChoices.js',
      '/h5p/boot/editorTypeRequests.js',
      '/h5p/boot/editorFormValues.js',
      '/h5p/boot/editorUnsaved.js',
      '/h5p/boot/editorPage.js',
    ];
    const positions = order.map((needle) => html.indexOf(needle));
    expect(positions.every((p) => p >= 0)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
  });

  it('[DATA-011] refuses a first script that is not one of our static files', () => {
    for (const src of ['https://evil.example/x.js', '/static/../h5p/x.js', '/h5p/ajax.js']) {
      expect(() => renderEditorPage(input({ firstScripts: [src] }), 'nn')).toThrow(/invalid script path/);
    }
  });
});
