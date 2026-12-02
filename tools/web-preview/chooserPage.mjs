/**
 * chooserPage — the preview's start page, `/__preview` (D-184): the reviewer chooses who they are, the language and the
 * page to open; the choice is kept in a cookie (portal personas) or in the Canvas page's launch token (Canvas
 * personas), and the page opens.
 *
 * Why: NFR-008 shows each kind of page without Feide or Canvas. The chooser also says what the preview cannot show,
 *      and lists any error in the studio's texts, so a broken `content/` file is seen at once.
 * Spec: NFR-008
 * Invariants:
 *   - The page to open is a path of this address only (`/` otherwise): never another site, `//host` or `/\host`.
 *   - A choice is kept only when its persona and language are both known; anything else shows the chooser again.
 *   - The cookie is `HttpOnly` and `SameSite=Lax`, and holds a persona and a language, nothing else.
 * Collaborators: ./previewServer.mjs, ./personas.mjs, ./previewPages.mjs, ./previewTexts.mjs,
 *   apps/server/src/auth/returnTo.ts.
 * Tests: tools/web-preview/test/previewPages.test.mjs
 */
import { safeReturnTo } from '../../apps/server/src/auth/returnTo.ts';
import { LOCALES, PERSONAS, PREVIEW_COOKIE, canvasLtik, choiceOf } from './personas.mjs';
import { escapeHtml, pageHtml } from './previewPages.mjs';
import { LANGUAGE_NAMES, textsOf } from './previewTexts.mjs';
import { CANVAS_ACTIVITY } from './samples/activities.mjs';

/** The chooser's path. */
export const CHOOSER_PATH = '/__preview';

/** The pages the chooser offers, by their key in ./previewTexts.mjs. */
const PAGES = [
  ['start', '/'],
  ['activity', `/aktivitet/${CANVAS_ACTIVITY.id}`],
  ['newActivity', '/aktivitet/ny'],
  ['studio', '/laeringsdesign'],
  ['planner', '/laeringsdesign/planlegg'],
  ['bank', '/laeringsdesign/innhaldsbank'],
  ['mappe', '/mappe'],
  ['admin', '/admin'],
  ['help', '/hjelp'],
  ['privacy', '/personvern'],
];

/**
 * The page to open, when it is a path of this address. SECURITY: this is the server's own check of a sign-in's return
 * address (apps/server/src/auth/returnTo.ts), which refuses `//host`, `/\host`, encoded separators and dot segments
 * that would turn `/.//host` into `//host`; a copy here could miss one of them.
 * @param {string | null} next - The `next` value of the address.
 * @returns {string} The path with its query, or `/`.
 */
export const safeNext = (next) => safeReturnTo(next);

/**
 * The cookie that keeps a portal choice.
 * @param {string} persona - A portal persona.
 * @param {string} locale - The language.
 * @returns {string} The `Set-Cookie` value.
 */
export const choiceSetCookie = (persona, locale) =>
  `${PREVIEW_COOKIE}=${persona}.${locale}; Path=/; HttpOnly; SameSite=Lax`;

/** A group of radio buttons. */
const radios = (name, legend, options, checked) =>
  `<fieldset>\n<legend>${escapeHtml(legend)}</legend>\n` +
  options
    .map(([value, label, lang]) => {
      // A11Y: a language's own name is marked with that language (WCAG 3.1.2).
      const text = lang ? `<span lang="${lang}">${escapeHtml(label)}</span>` : escapeHtml(label);
      const mark = value === checked ? ' checked' : '';
      return `<label><input type="radio" name="${name}" value="${escapeHtml(value)}"${mark}> ${text}</label>`;
    })
    .join('\n') +
  '\n</fieldset>';

/**
 * The chooser page.
 * @param {{ locale: string, persona?: string, next: string, problems: string[] }} state - The page's language, the
 *   current persona, the page to open and the studio content's problems.
 * @returns {string} The document.
 */
export function chooserHtml({ locale, persona, next, problems }) {
  const texts = textsOf(locale);
  const pages = PAGES.map(([key, path]) => [path, texts.pages[key]]);
  if (!pages.some(([path]) => path === next)) pages.unshift([next, next]);
  const problemList =
    problems.length === 0
      ? ''
      : `<h2>${escapeHtml(texts.problemsTitle)}</h2>\n<ul>\n` +
        problems.map((problem) => `<li>${escapeHtml(problem)}</li>`).join('\n') +
        '\n</ul>';
  return pageHtml({
    locale,
    title: texts.chooserTitle,
    body:
      `<main>\n<h1>${escapeHtml(texts.chooserTitle)}</h1>\n<p>${escapeHtml(texts.chooserIntro)}</p>\n` +
      `${problemList}\n<form method="get" action="${CHOOSER_PATH}">\n` +
      radios(
        'as',
        texts.who,
        Object.entries(PERSONAS).map(([key, value]) => [key, value.label[locale]]),
        persona ?? 'author',
      ) +
      `\n<p class="note">${escapeHtml(texts.canvasNote)}</p>\n` +
      radios(
        'lang',
        texts.language,
        LOCALES.map((each) => [each, LANGUAGE_NAMES[each], each]),
        locale,
      ) +
      `\n${radios('next', texts.page, pages, next)}\n` +
      `<button type="submit">${escapeHtml(texts.submit)}</button>\n</form>\n` +
      `<h2>${escapeHtml(texts.limitsTitle)}</h2>\n<ul>\n` +
      texts.limits.map((limit) => `<li>${escapeHtml(limit)}</li>`).join('\n') +
      '\n</ul>\n</main>',
  });
}

/**
 * What a visit to the chooser leads to: a redirect with the choice kept, or the chooser page.
 * @param {URL} url - The visit's address.
 * @param {string | undefined} cookieHeader - The request's `Cookie` header.
 * @returns {{ location: string, setCookie?: string } | { locale: string, persona?: string, next: string }} A
 *   redirect, or the state of the chooser page.
 */
export function chooserOutcome(url, cookieHeader) {
  const current = choiceOf(cookieHeader);
  const asked = url.searchParams.get('lang');
  const locale = LOCALES.includes(asked) ? asked : (current?.locale ?? 'nn');
  // WHY: a Canvas page opens only with its launch token, which the chooser gives a Canvas persona; as a portal
  // page it would lead straight back here.
  const wanted = safeNext(url.searchParams.get('next'));
  const next = wanted.startsWith('/app/') ? '/' : wanted;
  const persona = url.searchParams.get('as');
  if (!Object.hasOwn(PERSONAS, persona ?? '') || !LOCALES.includes(asked)) {
    return { locale, persona: current?.persona, next };
  }
  if (PERSONAS[persona].place === 'canvas') {
    // WHY: a Canvas page sends no cookie; a page it opens in a new tab (help, privacy) is a signed-out portal page.
    return {
      location: `/app/play?ltik=${canvasLtik(persona, locale)}`,
      ...(current ? {} : { setCookie: choiceSetCookie('signedOut', locale) }),
    };
  }
  return { location: next, setCookie: choiceSetCookie(persona, locale) };
}
