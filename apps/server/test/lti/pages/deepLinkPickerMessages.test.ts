/**
 * Unit tests for the texts the Deep Linking picker hands its scripts for two refusals: a chosen activity that is no
 * longer offered (with or without its title, and with the advice that fits the page) and a visit that has ended,
 * which every picker page gets because placing a choice can meet it too.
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
    '[LTI-005] in %s, where several can be ticked the advice starts with clearing the choices',
    (locale) => {
      // WHY: an update keeps a ticked activity the list no longer holds, and ticking another does not untick it.
      // Act
      const several = goneOf(page({ create, locale, multiple: true }));
      const one = goneOf(page({ create, locale }));
      // Assert
      const cleared = t('deepLink.gone.refreshMultiple', {}, locale);
      const plain = t('deepLink.gone.refresh', {}, locale);
      expect(several.untitled).toBe(`${t('deepLink.gone.untitled', {}, locale)} ${cleared}`);
      expect(several.titled).toBe(`${t('deepLink.gone.titled', {}, locale)} ${cleared}`);
      expect(one.titled).toBe(`${t('deepLink.gone.titled', {}, locale)} ${plain}`);
      expect(cleared).toContain(t('deepLink.create.refresh', {}, locale));
      expect(cleared).not.toBe(plain);
    },
  );

  it.each(LOCALES)(
    '[LTI-005] in %s, every picker page hands its scripts the text for a visit that has ended',
    (locale) => {
      // Act
      const pages = [page({ create, locale }), page({ locale })];
      // Assert
      const ended = t('deepLink.visitEnded', {}, locale);
      for (const html of pages) expect(html).toContain(`data-msg-ended="${ended}"`);
      expect(ended).toMatch(/Canvas/);
      expect(ended).not.toBe(t('deepLink.refresh.failed', {}, locale));
      expect(ended).not.toBe(t('deepLink.failed', {}, locale));
    },
  );
});
