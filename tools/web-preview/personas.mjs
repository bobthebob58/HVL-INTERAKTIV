/**
 * personas — who the reviewer can be in the preview (D-184): a teacher, an administrator, a student in the portal,
 * signed out, or a student or teacher in Canvas; the cookie that keeps the portal choice and the language; and the
 * launch token that names a Canvas persona, since a Canvas page's requests carry no cookie.
 *
 * Why: NFR-008 lets a reviewer see each kind of page without Feide or Canvas. The preview answers for the persona
 *      the request names, the way the server answers for the session or the launch it holds.
 * Spec: NFR-008
 * Invariants:
 *   - A choice is read only when its persona and language are both known; anything else is no choice at all.
 *   - A Canvas persona is named only by its launch token (`preview-student.<locale>`, `preview-teacher.<locale>`);
 *     a portal cookie never makes a request a Canvas one, and a token never makes it a portal one.
 *   - The session answer has every field the server's `GET /auth/session` has (apps/server/src/auth/feide/
 *     feideLoginRoutes.ts); its token and proof are fixed words, not secrets.
 * Collaborators: ./previewServer.mjs, ./apiAnswers.mjs, ./previewPages.mjs, ./samples/activities.mjs.
 * Tests: tools/web-preview/test/webClient.test.mjs, tools/web-preview/test/previewPages.test.mjs
 */
import { CANVAS_ACTIVITY } from './samples/activities.mjs';

/** The cookie that keeps the reviewer's choice: `<persona>.<locale>`. */
export const PREVIEW_COOKIE = 'hvli_preview';

/** The languages of the web app. */
export const LOCALES = ['nn', 'nb', 'en'];

/** Each persona: where it acts, its roles, and its name on the chooser. */
export const PERSONAS = {
  author: {
    place: 'portal',
    roles: ['author'],
    label: { nn: 'Lærar (forfattar)', nb: 'Lærer (forfatter)', en: 'Teacher (author)' },
  },
  admin: {
    place: 'portal',
    roles: ['author', 'admin'],
    label: { nn: 'Administrator', nb: 'Administrator', en: 'Administrator' },
  },
  learner: {
    place: 'portal',
    roles: ['learner'],
    label: { nn: 'Student i portalen', nb: 'Student i portalen', en: 'Student in the portal' },
  },
  signedOut: {
    place: 'portal',
    roles: [],
    label: { nn: 'Ikkje innlogga', nb: 'Ikke innlogget', en: 'Signed out' },
  },
  canvasStudent: {
    place: 'canvas',
    roles: ['learner'],
    mayEdit: false,
    label: { nn: 'Student i Canvas', nb: 'Student i Canvas', en: 'Student in Canvas' },
  },
  canvasTeacher: {
    place: 'canvas',
    roles: ['author'],
    mayEdit: true,
    label: { nn: 'Lærar i Canvas', nb: 'Lærer i Canvas', en: 'Teacher in Canvas' },
  },
};

/** The launch-token word of each Canvas persona. */
const TOKEN_WORDS = { canvasStudent: 'preview-student', canvasTeacher: 'preview-teacher' };

/**
 * The launch token of a Canvas persona.
 * @param {'canvasStudent' | 'canvasTeacher'} persona - The Canvas persona.
 * @param {string} locale - `nn`, `nb` or `en`.
 * @returns {string} The token, e.g. `preview-student.nn`.
 */
export const canvasLtik = (persona, locale) => `${TOKEN_WORDS[persona]}.${locale}`;

/** The Nynorsk tokens, for tests and links. */
export const CANVAS_LTIKS = {
  student: canvasLtik('canvasStudent', 'nn'),
  teacher: canvasLtik('canvasTeacher', 'nn'),
};

/**
 * The choice a `Cookie` header holds.
 * @param {string | undefined} cookieHeader - The request's `Cookie` header.
 * @returns {{ persona: string, locale: string } | undefined} The portal choice, or none.
 */
export function choiceOf(cookieHeader) {
  const pair = (cookieHeader ?? '')
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${PREVIEW_COOKIE}=`));
  const [persona, locale] = (pair?.slice(PREVIEW_COOKIE.length + 1) ?? '').split('.');
  if (PERSONAS[persona]?.place !== 'portal' || !LOCALES.includes(locale)) return undefined;
  return { persona, locale };
}

/**
 * The Canvas persona a launch token names.
 * @param {string | undefined | null} ltik - The token, from the address or an `Authorization: Bearer` header.
 * @returns {{ persona: string, locale: string } | undefined} The Canvas choice, or none.
 */
export function canvasChoiceOf(ltik) {
  const [word, locale] = (ltik ?? '').split('.');
  const persona = Object.keys(TOKEN_WORDS).find((key) => TOKEN_WORDS[key] === word);
  return persona && LOCALES.includes(locale) ? { persona, locale } : undefined;
}

/**
 * The launch the server would hand the Canvas page for a Canvas persona (apps/server/src/web/appLaunch.ts).
 * @param {{ persona: string, locale: string }} choice - A Canvas choice.
 * @returns {import('../../apps/server/src/web/appLaunch.ts').AppLaunch} The launch facts.
 */
export const launchOf = (choice) => ({
  contentId: CANVAS_ACTIVITY.id,
  title: CANVAS_ACTIVITY.title,
  mayEdit: PERSONAS[choice.persona].mayEdit === true,
  locale: choice.locale,
  language: CANVAS_ACTIVITY.language,
  estimatedStudentMinutes: CANVAS_ACTIVITY.estimatedStudentMinutes,
  learnerPurpose: CANVAS_ACTIVITY.learnerPurpose,
});

/**
 * The `GET /auth/session` answer for a signed-in portal persona.
 * @param {{ persona: string, locale: string }} choice - A portal choice that is not «signed out».
 * @returns {object} The session, with every field the server's answer has.
 */
export const sessionOf = (choice) => ({
  roles: PERSONAS[choice.persona].roles,
  locale: choice.locale,
  hvlMember: true,
  studentAuthor: false,
  csrfToken: 'preview',
  personProof: 'preview',
});
