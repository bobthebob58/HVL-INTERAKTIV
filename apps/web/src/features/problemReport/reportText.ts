/**
 * reportText — the text of a problem report and its `mailto:` link: the person's four answers and the technical
 * facts, in the page language.
 *
 * Why: the person sends the report from their own mail program (PROD-015, D-156), so the page builds exactly the
 *      text they will see, and a link that opens it addressed to HVL's support address and nothing else.
 * Spec: PROD-015
 * Invariants:
 *   - The page a report names is a plain path or nothing (`fromPath`): it never holds a query, a fragment or an
 *     encoded character, so never an `ltik`, and never another site.
 *   - Typed text is cleaned as every form cleans it (../../config/typedText.ts), held to `HAPPENED_MAX` and
 *     `EXPECTED_MAX` characters and made well-formed (half an emoji becomes U+FFFD); a missing answer is a dash.
 *   - SECURITY: the link is `mailto:<address>?subject=…&body=…`; the address is the server-checked one, and subject
 *     and body are percent-encoded whole, so no typed text can add a recipient, a header or a parameter.
 *   - A link longer than `MAILTO_MAX` characters keeps the subject and asks in the body to paste the copied text, so
 *     no mail program cuts the report short without saying so.
 * Collaborators: ./technicalFacts.ts, ./ProblemReportForm.tsx, ../../config/typedText.ts.
 * Tests: apps/web/test/features/problemReport/reportText.test.ts
 */
import { cleanFreeText } from '../../config/typedText';
import { t, type Locale } from '../../i18n/translate';

/** What the person was trying to do (the first question). */
export const PROBLEM_TASKS = ['create', 'play', 'insight', 'design', 'login', 'other'] as const;
/** One answer to the first question. */
export type ProblemTask = (typeof PROBLEM_TASKS)[number];
/** Whether it happens every time (the fourth question). */
export const PROBLEM_RECURS = ['yes', 'no', 'unknown'] as const;
/** One answer to the fourth question. */
export type ProblemRecurs = (typeof PROBLEM_RECURS)[number];

/** The longest description of what happened, in characters. */
export const HAPPENED_MAX = 1000;
/** The longest description of what was expected, in characters. */
export const EXPECTED_MAX = 500;
/** The longest `mailto:` link, in characters; common mail programs on Windows cut longer ones short. */
export const MAILTO_MAX = 2000;
/** The longest page path a report names. */
const PATH_MAX = 200;
/** A plain path: `/`, then letters, digits and `- . _ ~ /`, but not `//` at its start. */
const PLAIN_PATH = /^\/(?!\/)[A-Za-z0-9\-._~/]*$/;
const DASH = '–';

/** The person's four answers, as typed. */
export interface ProblemAnswers {
  readonly task?: ProblemTask;
  readonly happened: string;
  readonly expected: string;
  readonly recurs?: ProblemRecurs;
}

/** The technical facts a report adds (./technicalFacts.ts). */
export interface TechnicalFacts {
  /** The path of the page the person came from, when there is a plain one. */
  readonly page?: string;
  readonly canvas: boolean;
  readonly language: Locale;
  /** The time, as an ISO 8601 date and time in UTC. */
  readonly time: string;
  readonly browser: string;
  /** The window's inner width × height in CSS pixels. */
  readonly window: string;
}

/**
 * The page a report names, from the `fra` query value.
 * @param value - The value as Next.js gives it: a string, several strings or nothing.
 * @returns The path, or undefined when it is not one plain path of at most 200 characters.
 */
export function fromPath(value: unknown): string | undefined {
  if (typeof value !== 'string' || value.length > PATH_MAX) return undefined;
  return PLAIN_PATH.test(value) ? value : undefined;
}

// WHY: half an emoji, pasted or cut at the limit, would make `encodeURIComponent` throw and the page fail; it
// becomes U+FFFD instead.
const typed = (value: string, max: number): string =>
  cleanFreeText(value).slice(0, max).toWellFormed().trim() || DASH;

/**
 * The text of a report, as it is shown, copied and sent.
 * @param answers - The four answers.
 * @param facts - The technical facts.
 * @param locale - The page language.
 * @returns The text, with `\n` line breaks.
 */
export function reportText(answers: ProblemAnswers, facts: TechnicalFacts, locale: Locale): string {
  const label = (key: Parameters<typeof t>[0]) => t(key, locale);
  const yesNo = facts.canvas ? label('problem.mail.yes') : label('problem.mail.no');
  return [
    `${label('problem.mail.task')}: ${answers.task ? label(`problem.task.${answers.task}`) : DASH}`,
    '',
    `${label('problem.mail.happened')}:`,
    typed(answers.happened, HAPPENED_MAX),
    '',
    `${label('problem.mail.expected')}:`,
    typed(answers.expected, EXPECTED_MAX),
    '',
    `${label('problem.mail.recurs')}: ${answers.recurs ? label(`problem.recurs.${answers.recurs}`) : DASH}`,
    '',
    label('problem.mail.facts'),
    `${label('problem.mail.page')}: ${facts.page ?? DASH}`,
    `${label('problem.mail.canvas')}: ${yesNo}`,
    `${label('problem.mail.language')}: ${facts.language}`,
    `${label('problem.mail.time')}: ${facts.time}`,
    `${label('problem.mail.browser')}: ${facts.browser}`,
    `${label('problem.mail.window')}: ${facts.window}`,
  ].join('\n');
}

const linkOf = (address: string, subject: string, body: string): string =>
  // WHY: RFC 6068 wants line breaks in a mail body as CRLF.
  `mailto:${address}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body.replace(/\n/g, '\r\n'))}`;

/**
 * The `mailto:` link of a report.
 * @param address - The support address, as the server checked it.
 * @param text - The report's text (`reportText`).
 * @param locale - The page language, for the subject.
 * @returns The link, and whether it carries the whole text (false: the person pastes the copied text).
 */
export function mailtoHref(
  address: string,
  text: string,
  locale: Locale,
): { href: string; complete: boolean } {
  const subject = t('problem.subject', locale);
  const whole = linkOf(address, subject, text.toWellFormed());
  if (whole.length <= MAILTO_MAX) return { href: whole, complete: true };
  return { href: linkOf(address, subject, t('problem.pasteBody', locale)), complete: false };
}
