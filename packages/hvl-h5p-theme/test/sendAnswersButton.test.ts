/**
 * Tests what the line under a video in a «Kolonne» holds (D-243), in a simulated player document (jsdom): the
 * sentence in the interface language, the names of the button and of the star as the video gives them, as plain text
 * and marked with their language, and an icon that screen readers pass over.
 *
 * Spec: PROD-020, UD-010
 */
// @vitest-environment node
import { describe, expect, it } from 'vitest';
import {
  openSendAnswers,
  type SendAnswersOptions,
  type SimulatedTask,
} from './support/sendAnswersDocument.js';

/** The line of a Kolonne with this one video, once its clip has loaded. */
async function lineOf(task: SimulatedTask, options: Partial<SendAnswersOptions> = {}) {
  const page = openSendAnswers({ tasks: [task], ...options });
  page.load();
  await page.settle();
  const line = page.document.querySelector('.hvl-send-answers');
  const [button, star] = [...(line?.querySelectorAll('p span') ?? [])];
  return {
    line,
    text: line?.textContent ?? null,
    button: button?.textContent,
    lang: button?.getAttribute('lang') ?? null,
    star: star?.textContent,
    starLang: star?.getAttribute('lang') ?? null,
  };
}

describe('[PROD-020] the button’s name in the line (D-243)', () => {
  it('[PROD-020] it is the text of the video’s own submit screen, before the activity’s', async () => {
    const { button } = await lineOf({ button: 'Lever', screenButton: 'Lever svara' });
    expect(button).toBe('Lever svara');
  });

  it('[PROD-020] an activity without the text gets the library’s default, marked as English', async () => {
    // Act
    const { button, lang } = await lineOf({ button: undefined });
    // Assert
    expect([button, lang]).toEqual(['Submit Answers', 'en']);
  });

  it('[PROD-020] markup in the name is shown as its words; nothing of it reaches the page', async () => {
    // Arrange: H5P puts the text on the button as markup
    const button =
      '<b>Send</b>&nbsp;inn &amp; lever<script>alert(1)</script><img src="x" onerror="alert(1)">';
    // Act
    const shown = await lineOf({ button });
    // Assert
    expect(shown.button).toBe('Send inn & lever');
    expect(shown.line?.querySelectorAll('b, script, img')).toHaveLength(0);
  });

  it('[PROD-020] a button or a star without words gives no line, since a line would name nothing', async () => {
    expect((await lineOf({ button: '<i></i> ' })).line).toBeNull();
    expect((await lineOf({ starName: ' ' })).line).toBeNull();
  });
});

describe('[PROD-020] the star’s name in the line (D-243)', () => {
  it('[PROD-020] the star has the name a screen reader gives it, as plain text in the content’s language', async () => {
    // Act
    const { star, starLang, line } = await lineOf(
      { starName: '<b>Zusammenfassung</b>  öffnen' },
      { contentLanguage: 'de' },
    );
    // Assert
    expect([star, starLang]).toEqual(['<b>Zusammenfassung</b> öffnen', 'de']);
    expect(line?.querySelector('b')).toBeNull();
  });

  it('[PROD-020] an activity without the text gets the library’s default, marked as English', async () => {
    // Act
    const { star, starLang, lang } = await lineOf({ starName: undefined });
    // Assert
    expect([star, starLang, lang]).toEqual(['Open summary dialog', 'en', null]);
  });
});

describe('[UD-010] the languages of the line (D-243)', () => {
  it.each([
    ['nn', 'Hugs «Send inn svar» når du har svart på oppgåvene i videoen.'],
    ['nb', 'Husk «Send inn svar» når du har svart på oppgavene i videoen.'],
    ['en', 'Remember “Send inn svar” when you have answered the questions in the video.'],
  ])('[UD-010] in %s the sentence is in the interface language, and marked so', async (uiLanguage, start) => {
    // Act
    const { line, text, lang, starLang } = await lineOf({}, { uiLanguage, contentLanguage: 'nn' });
    // Assert
    expect(text?.startsWith(start)).toBe(true);
    expect(line?.getAttribute('lang')).toBe(uiLanguage);
    expect([lang, starLang]).toEqual(uiLanguage === 'nn' ? [null, null] : ['nn', 'nn']);
  });

  it('[PROD-020] the icon is hidden from screen readers and takes the text’s colour; the line is no live region', async () => {
    // Act
    const { line } = await lineOf({});
    const icon = line?.querySelector('svg');
    // Assert
    expect([icon?.getAttribute('aria-hidden'), icon?.getAttribute('stroke')]).toEqual([
      'true',
      'currentColor',
    ]);
    expect(line?.hasAttribute('role') || line?.hasAttribute('aria-live')).toBe(false);
  });
});
