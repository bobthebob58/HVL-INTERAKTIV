/**
 * Unit tests for the picker's «Lag ny aktivitet» box (D-201): the link to the portal's making route opens a new tab
 * in the page's language and says so, carries no ltik, the first-time line shows only while the Canvas account is
 * not joined to a Feide account, and the box has the «Oppdater lista» button.
 *
 * Spec: LTI-005, PROD-001, UD-013
 */
import { describe, expect, it } from 'vitest';
import { LOCALES, t } from '../../../src/i18n/translate.js';
import { deepLinkCreateBox } from '../../../src/lti/pages/deepLinkCreateBox.js';

describe('[LTI-005] the «Lag ny aktivitet» box', () => {
  it.each(LOCALES)(
    '[LTI-005] in %s, names itself and links to the making route in a new tab, without an ltik',
    (locale) => {
      // Act
      const html = deepLinkCreateBox(locale, { joined: true }).value;
      // Assert
      expect(html).toContain('<section class="hvl-create-box" aria-labelledby="deep-link-create-title">');
      expect(html).toContain(
        `<h2 id="deep-link-create-title">${t('deepLink.create.title', {}, locale)}</h2>`,
      );
      expect(html).toContain(
        `<a class="hvl-link-button" href="/laeringsdesign?lang=${locale}&amp;kjelde=canvas" target="_blank" rel="noopener noreferrer" data-create-link>`,
      );
      expect(html).toContain(
        `${t('deepLink.create.link', {}, locale)}<span aria-hidden="true"> ↗</span><span class="hvl-visually-hidden"> ${t('page.help.newTab', {}, locale)}</span></a>`,
      );
      expect(html).not.toContain('ltik');
    },
  );

  it('[LTI-005] says, only while the accounts are not joined, that the first time needs one reopening', () => {
    // Act
    const first = deepLinkCreateBox('nn', { joined: false }).value;
    const joined = deepLinkCreateBox('nn', { joined: true }).value;
    // Assert
    const line = `<p id="deep-link-first-time">${t('deepLink.create.firstTime', {}, 'nn')}</p>`;
    expect(first).toContain(line);
    expect(first.indexOf(line)).toBeGreaterThan(first.indexOf('data-create-link'));
    expect(joined).not.toContain('deep-link-first-time');
  });

  it.each(LOCALES)('[LTI-005] in %s, has the button that updates the list', (locale) => {
    expect(deepLinkCreateBox(locale, { joined: true }).value).toContain(
      `<button type="button" id="deep-link-refresh">${t('deepLink.create.refresh', {}, locale)}</button>`,
    );
  });

  it('[LTI-005] says what an update did in its own status line, right under «Oppdater lista»', () => {
    // WHY: the picker's own status sits by «Legg inn i Canvas», which a long list pushes out of sight (UD-013).
    // Act
    const html = deepLinkCreateBox('nn', { joined: true }).value;
    // Assert
    const line = '<p id="deep-link-refresh-status" role="status"></p>';
    expect(html.indexOf(line)).toBeGreaterThan(html.indexOf('id="deep-link-refresh"'));
    expect(html.indexOf(line)).toBeLessThan(html.indexOf('</section>'));
  });

  it.each(LOCALES)('[LTI-005] in %s, every text of the box and the update exists', (locale) => {
    // WHY: the client fills `{{title}}` itself; every other text is complete as it stands.
    // Arrange
    const keys = [
      'deepLink.create.title',
      'deepLink.create.body',
      'deepLink.create.link',
      'deepLink.create.firstTime',
      'deepLink.create.refresh',
      'deepLink.newTag',
      'deepLink.refresh.chosen',
      'deepLink.refresh.updatedNew',
      'deepLink.refresh.updated',
      'deepLink.refresh.unchanged',
      'deepLink.refresh.failed',
      'deepLink.visitEnded',
      'deepLink.gone.titled',
      'deepLink.gone.untitled',
      'deepLink.gone.refresh',
      'deepLink.gone.refreshMultiple',
      'deepLink.gone.reopen',
    ] as const;
    // Act and assert
    for (const key of keys) expect(t(key, {}, locale)).not.toBe(key);
    expect(t('deepLink.refresh.chosen', {}, locale)).toContain('{{title}}');
    expect(t('deepLink.gone.titled', {}, locale)).toContain('{{title}}');
  });
});
