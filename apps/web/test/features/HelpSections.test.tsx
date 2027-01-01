/**
 * Component tests for the help page's sections (D-198): eleven sections in a teacher's order in nn, nb and en; a list at
 * the top that links to each; the ten content types named once by the app's own names, each with a purpose; the four
 * types that put several tasks together; the Canvas text naming the tabs an author sees there by the tabs' own
 * texts; what the page must say and not promise; and numbered steps where the order matters (UD-013).
 *
 * Spec: PROD-018, UD-013
 */
// @vitest-environment jsdom
import { AUTHORABLE_CONTENT_TYPES } from '@hvl-interaktiv/api-contract';
import { cleanup, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { HELP_TYPES_ID } from '../../src/config/paths';
import { HelpSections } from '../../src/features/info/HelpSections';
import { HELP_SECTIONS, type HelpBlock } from '../../src/features/info/helpSections';
import { contentTypeName } from '../../src/i18n/contentTypeName';
import { t, type Locale, type MessageKey } from '../../src/i18n/translate';

const LOCALES: readonly Locale[] = ['nn', 'nb', 'en'];
const IDS = [
  'lage',
  'typar',
  'setje-saman',
  'h5p-fra-for',
  'gode-rad',
  'personvern',
  'sjekke',
  'canvas',
  'omgrep',
  'universell-utforming',
  'meir-hjelp',
];
const TABS: readonly MessageKey[] = ['activity.tabPlay', 'activity.tabEdit', 'insight.tab', 'gradeSync.tab'];
const COMBINING = ['H5P.InteractiveBook', 'H5P.Column', 'H5P.QuestionSet', 'H5P.CoursePresentation'];

/** A name as the page quotes it: «…» in Norwegian, “…” in English. */
const quoted = (name: string, locale: Locale): string => (locale === 'en' ? `“${name}”` : `«${name}»`);

/** Renders the page's sections; the returned function finds the section whose heading has an ID. */
function open(locale: Locale): (id: string) => HTMLElement {
  render(<HelpSections sections={HELP_SECTIONS} locale={locale} />);
  return (id) => document.getElementById(id)?.closest('section') as HTMLElement;
}
const texts = (elements: readonly HTMLElement[]): string[] => elements.map((el) => el.textContent ?? '');

/** Every message key a block shows. */
function keysOf(block: HelpBlock): readonly MessageKey[] {
  if (block.kind === 'terms') return block.terms.flatMap(({ term, text }) => [term, text]);
  return block.kind === 'subheading' ? [block.text] : block.texts;
}

describe('[PROD-018] the help page’s sections', () => {
  it.each(LOCALES)('[PROD-018] in %s: eleven sections in a teacher’s order, every text found', (locale) => {
    // Act
    open(locale);
    // Assert
    expect(HELP_SECTIONS.map((section) => section.id)).toEqual(IDS);
    expect(texts(screen.getAllByRole('heading', { level: 2 }))).toEqual([
      t('help.contentsHeading', locale),
      ...HELP_SECTIONS.map((section) => t(section.heading, locale)),
    ]);
    // WHY: `t` answers a key it does not know with the key itself.
    const keys = HELP_SECTIONS.flatMap((section) => [section.heading, ...section.blocks.flatMap(keysOf)]);
    expect(keys.filter((key) => t(key, locale) === key)).toEqual([]);
    for (const key of keys) expect(document.body.textContent).toContain(t(key, locale));
  });

  it.each(LOCALES)('[PROD-018] in %s: a list at the top links to every section’s heading', (locale) => {
    // Act
    open(locale);
    // Assert
    const list = screen.getByRole('navigation', { name: t('help.contentsHeading', locale) });
    expect(
      within(list)
        .getAllByRole('link')
        .map((link) => [link.getAttribute('href'), link.textContent]),
    ).toEqual(HELP_SECTIONS.map((section) => [`#${section.id}`, t(section.heading, locale)]));
    for (const section of HELP_SECTIONS) {
      const target = document.getElementById(section.id);
      expect([target?.tagName, target?.textContent, target?.getAttribute('tabindex')]).toEqual([
        'H2',
        t(section.heading, locale),
        '-1',
      ]);
    }
  });

  it.each(LOCALES)(
    '[PROD-018] in %s: each of the ten types once, by the app’s name, with a purpose',
    (locale) => {
      // Act
      const types = within(open(locale)(HELP_TYPES_ID));
      // Assert
      expect(texts(types.getAllByRole('term')).sort()).toEqual(
        AUTHORABLE_CONTENT_TYPES.map((type) => contentTypeName(type, locale)).sort(),
      );
      const purposes = texts(types.getAllByRole('definition'));
      expect(new Set(purposes).size).toBe(10);
      expect(purposes.filter((purpose) => purpose.length < 40)).toEqual([]);
      // WHY: a purpose under another type's name would still be ten distinct texts.
      for (const type of AUTHORABLE_CONTENT_TYPES) {
        const purpose = t(`help.type.${type.replace('H5P.', '')}` as MessageKey, locale);
        expect(types.getByText(contentTypeName(type, locale)).nextElementSibling?.textContent).toBe(purpose);
      }
    },
  );

  it.each(LOCALES)('[PROD-018] in %s: the four types that put several tasks together', (locale) => {
    const section = open(locale)('setje-saman');
    expect(texts(within(section).getAllByRole('term'))).toEqual(
      COMBINING.map((type) => contentTypeName(type, locale)),
    );
    // WHY: the two other types that hold tasks are named in a sentence, by the app's names too.
    for (const type of ['H5P.InteractiveVideo', 'H5P.BranchingScenario']) {
      expect(t('help.combineMore', locale)).toContain(contentTypeName(type, locale));
    }
    expect(section.textContent).toContain(t('help.combineMore', locale));
  });

  it.each(LOCALES)('[PROD-018] in %s: a sentence that names a type uses the app’s name for it', (locale) => {
    // Act
    const unnamed = (key: MessageKey, types: readonly string[]) =>
      types.filter((type) => !t(key, locale).includes(contentTypeName(type, locale)));
    // Assert
    expect(unnamed('help.create3', ['H5P.MultiChoice', 'H5P.InteractiveVideo'])).toEqual([]);
    // WHY: the three kinds that never send Canvas a score (LTI-012; the picker names the same three) and the type
    //      the example of «no tasks» is; then the two types that send their score only at their end; then the
    //      Kolonne and the two types it waits for.
    const never = ['H5P.ImageHotspots', 'H5P.InteractiveVideo', 'H5P.BranchingScenario', 'H5P.Column'];
    const when = ['H5P.InteractiveBook', 'H5P.CoursePresentation'];
    const column = ['H5P.Column', 'H5P.InteractiveVideo', 'H5P.CoursePresentation'];
    expect(unnamed('help.canvasAssignmentNote', never)).toEqual([]);
    expect(unnamed('help.canvasAssignmentWhen', when)).toEqual([]);
    expect(unnamed('help.canvasAssignmentColumn', column)).toEqual([]);
  });

  it.each(LOCALES)('[PROD-018] in %s: the Canvas text names the four tabs by their own texts', (locale) => {
    // Act
    const canvas = open(locale)('canvas');
    // Assert
    for (const tab of TABS) expect(canvas.textContent).toContain(quoted(t(tab, locale), locale));
    expect(within(canvas).getAllByRole('heading', { level: 3 })).toHaveLength(4);
    expect(t('help.check1', locale)).toContain(quoted(t('activity.tabCheck', locale), locale));
    expect(t('help.importFiles5', locale)).toContain(quoted(t('activity.tabCheck', locale), locale));
    expect(t('help.import2', locale)).toContain(quoted(t('home.new', locale), locale));
  });

  it.each([
    [
      'help.canvasIntro',
      [/Utkast kan ikkje leggjast inn/, /Utkast kan ikke legges inn/, /A draft cannot be placed/],
    ],
    ['help.canvasModuleNote', [/ingen poeng/, /ingen poeng/, /no points/]],
    ['help.canvasAssignmentNote', [/sender aldri poeng/, /sender aldri poeng/, /never send points/]],
    ['help.canvas2', [/undervegsvurdering, ikkje/, /underveisvurdering, ikke/, /formative assessment, not/]],
    ['help.canvasCreateNote', [/Første gongen.*lukk/, /Første gang.*lukk/, /The first time.*close/]],
    ['help.importFiles5', [/YouTube blir ikkje/, /YouTube blir ikke/, /YouTube is not played/]],
  ] as const)('[PROD-018] %s says what the service does not do, in each language', (key, sentences) => {
    for (const [index, locale] of LOCALES.entries()) {
      open(locale);
      expect(t(key, locale)).toMatch(sentences[index] as RegExp);
      expect(document.body.textContent).toContain(t(key, locale));
      cleanup();
    }
  });

  it.each(LOCALES)('[PROD-018] in %s: a module step promises one activity, not several', (locale) => {
    // WHY: whether Canvas lets a teacher place several at once is not confirmed (acceptance check C4).
    expect(t('help.canvasModule4', locale)).not.toMatch(/fleire|flere|several|more/);
  });

  it.each(LOCALES)('[UD-013] in %s: what is done in order is a numbered list', (locale) => {
    // Act
    const section = open(locale);
    const lists = (id: string) => within(section(id)).getAllByRole('list');
    // Assert
    expect(lists('lage').map((list) => [list.tagName, list.children.length])).toEqual([['OL', 4]]);
    expect(lists('sjekke').map((list) => [list.tagName, list.children.length])).toEqual([['OL', 4]]);
    expect(lists('h5p-fra-for').map((list) => list.tagName)).toEqual(['OL', 'UL']);
    const canvasLists = lists('canvas').map((list) => `${list.tagName} ${list.children.length}`);
    expect(canvasLists).toEqual(['OL 4', 'OL 4', 'OL 4']);
  });

  it('[PROD-018] a sub-heading stands inside a section, under its heading', () => {
    open('nn');
    const headings = [...document.querySelectorAll('h1, h2, h3, h4, h5, h6')];
    expect(headings.filter((heading) => !['H2', 'H3'].includes(heading.tagName))).toEqual([]);
    for (const sub of document.querySelectorAll('h3')) {
      expect(sub.closest('section')?.querySelector('h2')?.compareDocumentPosition(sub)).toBe(
        Node.DOCUMENT_POSITION_FOLLOWING,
      );
    }
  });
});
