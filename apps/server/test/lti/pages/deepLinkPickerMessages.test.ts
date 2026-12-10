/**
 * Unit tests for the texts the Deep Linking picker hands its scripts for two refusals: a chosen activity that is no
 * longer offered (with or without its title, and with the advice that fits the page) and a visit that has ended.
 *
 * Spec: LTI-005
 */
import { describe, expect, it } from 'vitest';
import { LOCALES, t } from '../../../src/i18n/translate.js';
import { deepLinkPickerPage } from '../../../src/lti/pages/deepLinkPickerPage.js';

const published = { id: 'a1', title: 'Brøkar', mainLibrary: 'H5P.MultiChoice', selectable: true };
const create = { joined: false };
const page = (overrides: Partial<Parameters<typeof deepLinkPickerPage>[0]> = {}) =>
  deepLinkPickerPage({ locale: 'nn', activities: [published], multiple: false, graded: false, ...overrides });
const goneOf = (html: string) => ({
  titled: /data-msg-gone-titled="([^"]*)"/.exec(html)?.[1] ?? '',
  untitled: /data-msg-gone="([^"]*)"/.exec(html)?.[1] ?? '',
});

describe('[LTI-005] the picker’s texts for refusals its scripts show', () => {
  it.each(LOCALES)(
    '[LTI-005] in %s, a choice no longer offered says to update the list only where the page has the button',
    (locale) => {
      // WHY: «Oppdater lista» (Update the list) exists only in the «Lag ny aktivitet» box.
      // Arrange
      const quoted = (text: string) => (locale === 'en' ? `“${text}”` : `«${text}»`);
      const button = quoted(t('deepLink.create.refresh', {}, locale));
      const reopen = t('deepLink.gone.reopen', {}, locale);
      // Act
      const withBox = page({ create, locale });
      const without = page({ locale });
      // Assert
      for (const message of Object.values(goneOf(withBox))) {
        expect(message).toContain(button);
        expect(message).not.toContain(reopen);
      }
      for (const message of Object.values(goneOf(without))) {
        expect(message).toContain(reopen);
        expect(message).not.toContain(t('deepLink.create.refresh', {}, locale));
      }
      expect(goneOf(without).titled).toContain('{{title}}');
      expect(goneOf(without).untitled).not.toContain('{{title}}');
      expect(goneOf(without).untitled).toBe(`${t('deepLink.gone.untitled', {}, locale)} ${reopen}`);
    },
  );

  it.each(LOCALES)(
    '[LTI-005] in %s, hands the update script the text for a visit that has ended',
    (locale) => {
      // Act
      const html = page({ create, locale });
      // Assert
      expect(html).toContain(`data-msg-refresh-ended="${t('deepLink.refresh.ended', {}, locale)}"`);
      expect(t('deepLink.refresh.ended', {}, locale)).toMatch(/Canvas/);
      expect(t('deepLink.refresh.ended', {}, locale)).not.toBe(t('deepLink.refresh.failed', {}, locale));
      expect(page({ locale })).not.toContain('data-msg-refresh-ended');
    },
  );
});
