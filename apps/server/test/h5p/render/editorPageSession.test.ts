/**
 * Tests for what our editor page carries for saving after a new login (D-249): the same-person proof in the portal only,
 * the link to the login in the portal only, and the texts of a save that is refused because access is over, in the page's
 * language, without advice that would throw the work away.
 *
 * Spec: AUTH-003, H5P-007, UD-013
 */
import type { IIntegration } from '@lumieducation/h5p-server';
import { describe, expect, it } from 'vitest';
import { renderEditorPage } from '../../../src/h5p/render/editorPage.js';
import { LOCALES, t, type Locale } from '../../../src/i18n/translate.js';

const page = (
  name: 'csrf' | 'ltik',
  locale: Locale = 'nn',
  personProof: string | undefined = 'nonce.mac',
) => {
  const html = renderEditorPage(
    {
      integration: { editor: { language: locale } } as unknown as IIntegration,
      scripts: [],
      styles: [],
      contentId: 'c1',
      token: { name, value: 'x' },
      personProof,
    },
    locale,
  );
  const config = /id="hvl-editor-config">(.*?)<\/script>/s.exec(html)?.[1] ?? '{}';
  return { html, config: JSON.parse(config) as { messages: { notSaved: object } } };
};

describe('[AUTH-003] the editor page’s block and link for a new login', () => {
  it('[AUTH-003] carries the proof in the portal, and never in Canvas', () => {
    expect(page('csrf').config).toHaveProperty('personProof', 'nonce.mac');
    expect(renderedWithoutProof()).not.toHaveProperty('personProof');
    expect(page('ltik').config).not.toHaveProperty('personProof');
    expect(page('ltik').html).not.toContain('nonce.mac');
  });

  it.each(LOCALES)(
    '[UD-013] has a hidden link to the login that opens a new tab, in the portal only (%s)',
    (locale) => {
      const link = `<p id="hvl-editor-sign-in" hidden><a href="/auth/feide/login" target="_blank" rel="noopener">${t('page.editor.signIn', {}, locale)}</a></p>`;
      expect(page('csrf', locale).html).toContain(link);
      expect(page('ltik', locale).html).not.toContain('hvl-editor-sign-in');
    },
  );

  it.each(LOCALES)(
    '[UD-013] hands the script the texts of where it runs, which keep the work (%s)',
    (locale) => {
      // Act
      const portal = page('csrf', locale).config.messages.notSaved;
      const canvas = page('ltik', locale).config.messages.notSaved;
      // Assert
      expect(portal).toEqual({
        signedOut: t('page.editor.signedOut', {}, locale),
        someoneElse: t('page.editor.someoneElse', {}, locale),
      });
      expect(canvas).toEqual({ accessEnded: t('page.editor.accessEnded', {}, locale) });
      for (const text of Object.values({ ...portal, ...canvas }) as string[]) {
        expect(text).toMatch(/^(Ikkje lagra|Ikke lagret|Not saved): /);
        expect(text).toMatch(
          /Det du har skr(ive|evet), står f(ramleis|ortsatt) her|What you have written is still here/,
        );
      }
    },
  );
});

const renderedWithoutProof = () => page('csrf', 'nn', '').config;
