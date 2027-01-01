/**
 * Unit tests for the Deep Linking picker's HTML: radio buttons or checkboxes, disabled drafts with their reason in
 * text, the formative note for graded placements, escaping, the locale, the error summary at the top, the Hjelp
 * header, and the «Lag ny aktivitet» box with the list region its script updates (D-201).
 *
 * Spec: LTI-005, PROD-005, PROD-011, UD-013
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LOCALES, t } from '../../../src/i18n/translate.js';
import { deepLinkPickerPage } from '../../../src/lti/pages/deepLinkPickerPage.js';
import { pickerListRegion } from '../../../src/lti/pages/deepLinkPickerList.js';

const published = { id: 'a1', title: 'Brøkar', mainLibrary: 'H5P.MultiChoice', selectable: true };
const draft = { id: 'd1', title: 'Utkast', mainLibrary: 'H5P.Blanks', selectable: false };
const page = (overrides: Partial<Parameters<typeof deepLinkPickerPage>[0]> = {}) =>
  deepLinkPickerPage({
    locale: 'nn',
    activities: [published, draft],
    multiple: false,
    graded: false,
    ...overrides,
  });

describe('deepLinkPickerPage', () => {
  it('[LTI-005] offers radio buttons when the platform takes one item, checkboxes when it takes several', () => {
    expect(page()).toContain('type="radio"');
    expect(page()).not.toContain('type="checkbox"');
    expect(page({ multiple: true })).toContain('type="checkbox"');
  });

  it('[PROD-005] a draft is disabled and its reason is tied to the input in text', () => {
    const html = page();
    expect(html).toContain('value="d1" disabled aria-describedby="activity-d1-draft"');
    expect(html).toContain(`<span id="activity-d1-draft">(${t('deepLink.draft', {}, 'nn')})</span>`);
    expect(html).not.toMatch(/value="a1"[^>]*disabled/);
  });

  it('[LTI-005] a graded placement says the points are formative', () => {
    expect(page({ graded: true })).toContain(t('deepLink.graded', {}, 'nn'));
    expect(page()).not.toContain(t('deepLink.graded', {}, 'nn'));
  });

  it('[LTI-005] titles are escaped', () => {
    const html = page({ activities: [{ ...published, title: '<img src=x onerror=alert(1)>' }] });
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;');
    expect(html).not.toContain('<img');
  });

  it('[PROD-005] with no activities the page says so in the list region, which has no form yet', () => {
    const html = page({ activities: [] });
    const text = `${t('deepLink.empty', {}, 'nn')} ${t('deepLink.emptyOtherAccount', {}, 'nn')}`;
    expect(html).toContain(`<div id="deep-link-list">\n<p>${text}</p>\n</div>`);
    expect(html).not.toContain('<form');
  });

  it('[LTI-005] an input’s ID follows its activity, not its place, so an updated list keeps it (D-201)', () => {
    // Act
    const html = page({ activities: [draft, published] });
    // Assert
    expect(html).toContain('id="activity-a1" value="a1"');
    expect(html).toContain('<label for="activity-a1">Brøkar</label>');
    expect(html).toContain('id="activity-d1" value="d1" disabled');
  });

  it('[LTI-005] the page is in the launch’s language and hands its script the texts it shows', () => {
    const html = page({ locale: 'en' });
    expect(html).toContain('<html lang="en">');
    expect(html).toContain(`data-msg-failed="${t('deepLink.failed', {}, 'en')}"`);
    expect(html).toContain('<script src="/static/lti/deepLinkPicker.js"></script>');
  });

  it('[PROD-011] shows the formative-use notice with its version, and none once it is dismissed', () => {
    const shown = page({ noticeVersion: 1 });
    expect(shown).toContain(t('notice.formativeUse.body', {}, 'nn'));
    expect(shown).toContain('<button type="button" data-notice-version="1">');
    expect(shown).toContain('aria-labelledby="formative-notice-title"');
    expect(page()).not.toContain('formative-notice');
  });

  it.each(LOCALES)(
    '[PROD-011] in %s, names the dismissal for good, as the web app’s notice does',
    (locale) => {
      // WHY: the picker records the same per-user dismissal as the web app's FormativeUseNotice, so the label must not say "close".
      const web = JSON.parse(
        readFileSync(new URL(`../../../../web/src/i18n/locales/${locale}.json`, import.meta.url), 'utf8'),
      ) as { notice: { formativeUse: { dismiss: string } } };
      const label = t('notice.formativeUse.dismiss', {}, locale);
      expect(label).toBe(web.notice.formativeUse.dismiss);
      expect(page({ locale, noticeVersion: 1 })).toContain(`data-notice-version="1">${label}</button>`);
    },
  );
});

describe('[UD-013] picker errors and help', () => {
  it('[UD-013] has an empty, hidden error summary right below the heading, before the form', () => {
    // Act
    const html = page();
    // Assert
    const summary = html.indexOf(
      '<div id="deep-link-errors" class="hvl-error-summary" role="alert" tabindex="-1"',
    );
    expect(summary).toBeGreaterThan(html.indexOf('</h1>'));
    expect(summary).toBeLessThan(html.indexOf('<form'));
    expect(html).toContain('aria-labelledby="deep-link-errors-title" hidden>');
    expect(html).toContain(
      `<h2 id="deep-link-errors-title">${t('deepLink.errorSummaryTitle', {}, 'nn')}</h2>`,
    );
    expect(html).toContain('<span aria-hidden="true">✗ </span><span id="deep-link-error"></span>');
    expect(html.indexOf('id="deep-link-error"')).toBeLessThan(html.indexOf('<form'));
    expect(html).toContain('<p id="deep-link-status" role="status"></p>');
  });

  it('[UD-013] has the hidden error summary and the status region on an empty list too, for a list that fills (D-201)', () => {
    // Act
    const html = page({ activities: [] });
    // Assert
    expect(html).toContain('aria-labelledby="deep-link-errors-title" hidden>');
    expect(html).toContain('<p id="deep-link-status" role="status"></p>');
  });

  it('[LTI-005] the status region is outside the list region, so an update keeps what it says (D-201)', () => {
    // Arrange
    const region = pickerListRegion({ locale: 'nn', activities: [published, draft], multiple: false }).value;
    // Act
    const html = page();
    // Assert
    expect(region.startsWith('<div id="deep-link-list">')).toBe(true);
    expect(html).toContain(region);
    expect(region).not.toContain('deep-link-status');
    expect(html.indexOf('<p id="deep-link-status" role="status"></p>')).toBeGreaterThan(
      html.indexOf(region) + region.length - 1,
    );
  });

  it('[UD-013] shows the Hjelp header, opening a new tab, only when the route passes it', () => {
    expect(page({ help: { newTab: true } })).toContain(
      '<a href="/hjelp?lang=nn" target="_blank" rel="noopener noreferrer">',
    );
    expect(page()).not.toContain('/hjelp');
  });
});

describe('[LTI-005] the «Lag ny aktivitet» box in the picker (D-201)', () => {
  const create = { joined: false };

  it('[LTI-005] shows the box above the list only when the route offers it, on an empty list too', () => {
    // Act
    const offered = page({ create, activities: [] });
    const plain = page();
    // Assert
    const box = offered.indexOf('<section class="hvl-create-box"');
    expect(box).toBeGreaterThan(offered.indexOf('</h1>'));
    expect(box).toBeLessThan(offered.indexOf('<div id="deep-link-list">'));
    expect(plain).not.toContain('hvl-create-box');
  });

  it('[LTI-005] runs its scripts in the head, not deferred: merge and update before the picker, and only with the box', () => {
    // Act
    const offered = page({ create });
    const plain = page();
    // Assert: D-218: they run before the body is drawn, so every control works from the moment it shows
    const head = (html: string) => html.slice(0, html.indexOf('</head>'));
    const at = (name: string) => head(offered).indexOf(`<script src="/static/lti/${name}.js"></script>`);
    expect(offered).not.toMatch(/ defer| async/);
    expect(head(plain)).toContain('<script src="/static/lti/deepLinkPicker.js"></script>');
    expect(at('deepLinkListMerge')).toBeGreaterThan(-1);
    expect(at('deepLinkListMerge')).toBeLessThan(at('deepLinkRefresh'));
    expect(at('deepLinkRefresh')).toBeLessThan(at('deepLinkPicker'));
    expect(plain).not.toContain('deepLinkRefresh.js');
    expect(plain).not.toContain('deepLinkListMerge.js');
  });

  it('[LTI-005] links the box’s stylesheet only with the box', () => {
    // Act
    const offered = page({ create });
    const plain = page();
    // Assert
    expect(offered).toContain('<link rel="stylesheet" href="/static/pages/deepLinkCreate.css">');
    expect(plain).not.toContain('deepLinkCreate.css');
  });

  it('[LTI-005] hands the update script its address and texts from the locale files', () => {
    // Act
    const html = page({ create, locale: 'nb' });
    // Assert
    expect(html).toContain('data-list-url="/lti/deeplink/list"');
    expect(html).toContain(`data-msg-new="${t('deepLink.newTag', {}, 'nb')}"`);
    expect(html).toContain(`data-msg-updated-new="${t('deepLink.refresh.updatedNew', {}, 'nb')}"`);
    expect(html).toContain(`data-msg-refresh-failed="${t('deepLink.refresh.failed', {}, 'nb')}"`);
    expect(html).toContain('data-msg-chosen="');
    expect(html).toContain('data-msg-updated="');
    expect(html).toContain('data-msg-unchanged="');
  });
});
