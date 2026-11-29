/**
 * Tests for the text of a problem report and its `mailto:` link (D-156): the page it names is a plain path or
 * nothing, so never a query string or an `ltik`; the answers are cleaned and limited; the link names only the set
 * address and carries only a subject and a body, whatever a person types; a body too long for a link is left out
 * with a line asking to paste the copied text.
 *
 * Spec: PROD-015
 */
import { describe, expect, it } from 'vitest';
import {
  EXPECTED_MAX,
  fromPath,
  HAPPENED_MAX,
  MAILTO_MAX,
  mailtoHref,
  reportText,
  type ProblemAnswers,
  type TechnicalFacts,
} from '../../../src/features/problemReport/reportText';
import { t } from '../../../src/i18n/translate';

const ADDRESS = 'interaktiv-hjelp@hvl.no';
const ANSWERS: ProblemAnswers = {
  task: 'play',
  happened: 'Knappen «Sjekk» gjer ingenting.',
  expected: '',
  recurs: 'yes',
};
const FACTS: TechnicalFacts = {
  page: '/app/play',
  canvas: true,
  language: 'nn',
  time: '2026-11-28T19:45:00.000Z',
  browser: 'Mozilla/5.0 (X11; Linux x86_64) Chrome/131.0',
  window: '1280 × 800',
};

/** The parts of a `mailto:` link: the address and every parameter, decoded. */
const partsOf = (href: string) => {
  const [address, query = ''] = href.slice('mailto:'.length).split('?');
  return { address, params: [...new URLSearchParams(query).entries()] };
};

describe('[PROD-015] the page a report names', () => {
  it.each(['/', '/app/play', '/aktivitet/7d3c1a8e-5b2f-4c1d-9e8f-0a1b2c3d4e5f', '/laeringsdesign/planlegg'])(
    '[PROD-015] keeps the plain path %s',
    (path) => {
      expect(fromPath(path)).toBe(path);
    },
  );

  it.each([
    ['a query with an ltik', '/app/play?ltik=eyJhbGciOi'],
    ['a fragment', '/hjelp#meir'],
    ['another site', '//evil.example/x'],
    ['a full address', 'https://interaktiv.hvl.no/app/play'],
    ['a space', '/a b'],
    ['an encoded character', '/a%3Fltik=x'],
    ['more than 200 characters', `/${'a'.repeat(200)}`],
    ['nothing', ''],
    ['two values', ['/a', '/b']],
    ['no value', undefined],
  ])('[PROD-015] names no page for %s', (_what, value) => {
    expect(fromPath(value)).toBeUndefined();
  });
});

describe('[PROD-015] the text of a report', () => {
  it('[PROD-015] names each answer and each technical fact in the page language, and a missing one as a dash', () => {
    // Act
    const text = reportText({ ...ANSWERS, recurs: undefined }, FACTS, 'nn');
    // Assert
    expect(text).toContain(`${t('problem.mail.task', 'nn')}: ${t('problem.task.play', 'nn')}`);
    expect(text).toContain(`${t('problem.mail.happened', 'nn')}:\nKnappen «Sjekk» gjer ingenting.`);
    expect(text).toContain(`${t('problem.mail.expected', 'nn')}:\n–`);
    expect(text).toContain(`${t('problem.mail.recurs', 'nn')}: –`);
    expect(text).toContain(`${t('problem.mail.page', 'nn')}: /app/play`);
    expect(text).toContain(`${t('problem.mail.canvas', 'nn')}: ${t('problem.mail.yes', 'nn')}`);
    expect(text).toContain(
      `${t('problem.mail.browser', 'nn')}: Mozilla/5.0 (X11; Linux x86_64) Chrome/131.0`,
    );
    expect(text).toContain(`${t('problem.mail.window', 'nn')}: 1280 × 800`);
    expect(text).toContain(`${t('problem.mail.time', 'nn')}: 2026-11-28T19:45:00.000Z`);
  });

  it('[PROD-015] cleans what a person typed and holds it to its limit', () => {
    // Arrange: a hidden direction control, a control character and over-long text
    const answers = {
      ...ANSWERS,
      happened: `a\u202Eb\u0007c${'x'.repeat(HAPPENED_MAX)}`,
      expected: 'y'.repeat(EXPECTED_MAX + 50),
    };
    // Act
    const text = reportText(answers, FACTS, 'en');
    // Assert
    expect(text).toContain(`ab c${'x'.repeat(HAPPENED_MAX - 4)}\n`);
    expect(text).not.toContain('x'.repeat(HAPPENED_MAX - 3));
    expect(text).toContain(`${'y'.repeat(EXPECTED_MAX)}\n`);
    expect(text).not.toContain('y'.repeat(EXPECTED_MAX + 1));
    expect(text).not.toContain('\u0007');
    expect(text).not.toContain('\u202E');
  });

  it.each(['nn', 'nb', 'en'] as const)('[PROD-015] in %s has no message key in place of a text', (locale) => {
    expect(reportText(ANSWERS, { ...FACTS, page: undefined, canvas: false }, locale)).not.toMatch(
      /problem\./,
    );
  });
});

describe('[PROD-015] the mailto link', () => {
  it('[PROD-015] names the address and carries the subject and the whole text, with mail line breaks', () => {
    // Arrange
    const text = reportText(ANSWERS, FACTS, 'nn');
    // Act
    const { href, complete } = mailtoHref(ADDRESS, text, 'nn');
    // Assert
    expect(complete).toBe(true);
    expect(href.length).toBeLessThanOrEqual(MAILTO_MAX);
    expect(partsOf(href)).toEqual({
      address: ADDRESS,
      params: [
        ['subject', t('problem.subject', 'nn')],
        ['body', text.replace(/\n/g, '\r\n')],
      ],
    });
  });

  it('[PROD-015] no text a person types adds a recipient, a header or a parameter', () => {
    // Arrange
    const typed = 'x&bcc=a@example.com?cc=b@example.com\r\nBcc: c@example.com\n%0ABcc:d@example.com #e';
    const text = reportText({ ...ANSWERS, happened: typed }, FACTS, 'nn');
    // Act
    const { href } = mailtoHref(ADDRESS, text, 'nn');
    // Assert
    expect(href.startsWith(`mailto:${ADDRESS}?subject=`)).toBe(true);
    expect(partsOf(href).params.map(([name]) => name)).toEqual(['subject', 'body']);
    expect(href).not.toMatch(/[\s#]/);
    expect(partsOf(href).params[1]?.[1]).toContain('x&bcc=a@example.com?cc=b@example.com');
  });

  it('[PROD-015] half an emoji in pasted text, or a pair cut at the limit, becomes a replacement mark, not a crash', () => {
    // Arrange: a lone high surrogate, a lone low surrogate, and a pair the limit would cut in two
    const pasted = 'a\uD83Db \uDE00c';
    const cut = `${'x'.repeat(HAPPENED_MAX - 1)}\uD83D\uDE00`;
    // Act
    const texts = [pasted, cut].map((happened) => reportText({ ...ANSWERS, happened }, FACTS, 'nn'));
    const links = texts.map((text) => mailtoHref(ADDRESS, text, 'nn'));
    // Assert
    expect(texts[0]).toContain('a\uFFFDb \uFFFDc');
    expect(texts[1]).toContain(`${'x'.repeat(HAPPENED_MAX - 1)}\uFFFD`);
    expect(texts.every((text) => text.isWellFormed())).toBe(true);
    expect(links.every(({ href }) => href.startsWith(`mailto:${ADDRESS}?`))).toBe(true);
  });

  it('[PROD-015] a text too long for a link opens the mail with the subject and a line asking to paste it', () => {
    // Arrange: Norwegian letters take six characters each in a link
    const text = reportText({ ...ANSWERS, happened: 'æøå'.repeat(400) }, FACTS, 'nn');
    // Act
    const { href, complete } = mailtoHref(ADDRESS, text, 'nn');
    // Assert
    expect(complete).toBe(false);
    expect(href.length).toBeLessThanOrEqual(MAILTO_MAX);
    expect(partsOf(href).params).toEqual([
      ['subject', t('problem.subject', 'nn')],
      ['body', t('problem.pasteBody', 'nn')],
    ]);
  });
});
