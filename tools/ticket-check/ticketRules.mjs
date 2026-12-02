/**
 * ticketRules — decides whether a problem ticket may be handed to the AI (D-186): open, accepted by a person on the
 * run's list, not a security problem, not too long, and without personal data; and writes the verdict.
 *
 * Why: the AI acts only on tickets a named person has accepted, never on a security problem, and never reads
 *      personal data (NFR-010, docs/ops/software-factory.md §2 and §3). These rules are fixed and tested, so the
 *      run does not depend on the AI judging a ticket it has not yet read.
 * Spec: NFR-010
 * Invariants:
 *   - A ticket over `MAX_CHARACTERS` (title, text and comments together, each text counted once, by the longest of the
 *     forms GitHub gave it in) is refused before any of its text is read.
 *   - A ticket is accepted when it carries the label `klar` and the latest time `klar` was set, in GitHub's record of
 *     the ticket, was by a login on the list (compared without case), at a time the record states. A list that is
 *     empty accepts no one.
 *   - What the person accepted is what the AI reads: a ticket whose `updated_at` is more than two seconds after that
 *     time, or a comment written or changed after it, is refused until `klar` is set again; and a ticket whose
 *     comment count (`comments`) is more than the comments handed over is refused, so none goes unchecked.
 *   - A label `tryggleik` or `security` refuses the ticket: a security problem goes to the private channel.
 *   - PRIVACY: the verdict names only the reasons, in Nynorsk, never the text found and never who set a label.
 * Collaborators: ./personalData.mjs, ./cli.mjs.
 * Tests: tools/ticket-check/test/ticketRules.test.mjs, tools/ticket-check/test/ticketCli.test.mjs
 */
import { personalDataKinds } from './personalData.mjs';

/** The most characters a ticket may hold, title, text and comments together. */
export const MAX_CHARACTERS = 20_000;
/** The label a person on the list sets when a ticket may go to the AI. */
export const ACCEPT_LABEL = 'klar';
/** Labels that mark a security problem. */
const SECURITY_LABELS = ['tryggleik', 'security'];
/** The labels the private ticket place needs: a ticket, accepted, a security problem. */
export const TICKET_LABELS = ['sak', ACCEPT_LABEL, 'tryggleik'];

/** Each reason to refuse a ticket, in the order a verdict names them, with its words in the verdict. */
export const REASONS = {
  tooLong: 'for lang (over 20 000 teikn)',
  closed: 'lukka',
  security: 'merkt som tryggleiksproblem (send til den private kanalen)',
  notAccepted: 'ikkje godteken',
  wrongAccepter: 'godteken av ein som ikkje står på lista',
  changedAfterAcceptance: 'endra etter at ho vart godteken (set «klar» på nytt)',
  commentsMissing: 'ikkje alle kommentarane er med',
  address: 'e-postadresse eller Feide-ID',
  identityNumber: 'noko som kan vere eit fødselsnummer, D-nummer eller H-nummer',
};

/**
 * How long after the label is set the ticket's own `updated_at` may be, since setting a label updates it too, in the
 * same second. SECURITY: kept short, so an edit just after a person accepted the ticket is not read as theirs.
 */
const MOMENT_MS = 2_000;
/** The fields of a ticket or comment that hold text, in GitHub's JSON, text and HTML answers. */
const TEXT_FIELDS = ['body', 'body_text', 'body_html'];

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
/** A time in milliseconds, or NaN when the value is not one. */
const when = (value) => (typeof value === 'string' ? Date.parse(value) : Number.NaN);
const lower = (value) => (typeof value === 'string' ? value.toLowerCase() : '');
/** A label's name; GitHub gives labels as objects, and a label may also be given as its name. */
const labelName = (label) => lower(isObject(label) ? label.name : label);

/** When a person on the list accepted the ticket, or the reason it is not accepted. */
function acceptance(labels, events, accepters) {
  if (!labels.includes(ACCEPT_LABEL)) return { reason: 'notAccepted' };
  // WHY: GitHub lists a ticket's events oldest first; a time, when given, decides the order.
  const settings = events
    .filter((event) => event?.event === 'labeled' && labelName(event.label) === ACCEPT_LABEL)
    .sort((a, b) => String(a.created_at ?? '').localeCompare(String(b.created_at ?? '')));
  const latest = settings.at(-1);
  const at = when(latest?.created_at);
  if (Number.isNaN(at)) return { reason: 'notAccepted' };
  const allowed = new Set(accepters.map(lower));
  return allowed.has(lower(latest.actor?.login)) ? { at } : { reason: 'wrongAccepter' };
}

/** Whether the ticket or a comment changed after `at`; a time that cannot be read counts as a change. */
function changedAfter(at, ticket, comments) {
  if (!(when(ticket.updated_at) <= at + MOMENT_MS)) return true;
  return comments.some((comment) => {
    const created = when(comment?.created_at);
    const updated = comment?.updated_at === undefined ? created : when(comment.updated_at);
    return !(created <= at && updated <= at);
  });
}

/**
 * Checks a ticket.
 * @param {{ ticket: object, events: object[], comments?: object[], accepters: string[] }} input - The ticket as
 *   GitHub gives it, its events and comments, and the logins that may accept tickets.
 * @returns {{ accepted: boolean, reasons: string[] }} Whether the AI may read it, and why not, as keys of `REASONS`.
 * @throws {TypeError} When the input is not a ticket, a list of events, comments or logins.
 */
export function checkTicket({ ticket, events, comments = [], accepters }) {
  if (!isObject(ticket)) throw new TypeError('the ticket is not an object');
  if (!Array.isArray(events) || !Array.isArray(comments) || !Array.isArray(accepters)) {
    throw new TypeError('the events, comments and logins must be lists');
  }
  // PRIVACY: every text field is read, whichever form GitHub answered in, so none reaches the AI unchecked.
  const fields = (item) =>
    TEXT_FIELDS.map((field) => item?.[field]).filter((text) => typeof text === 'string');
  const items = [ticket, ...comments].map(fields);
  const texts = [ticket.title, ...items.flat()].filter((text) => typeof text === 'string');
  // WHY: GitHub's full answer gives one text in three forms; each ticket or comment counts once, by its longest form.
  const length = items.reduce((sum, forms) => sum + Math.max(0, ...forms.map((text) => text.length)), 0);
  if (String(ticket.title ?? '').length + length > MAX_CHARACTERS) {
    return { accepted: false, reasons: ['tooLong'] };
  }
  const labels = (Array.isArray(ticket.labels) ? ticket.labels : []).map(labelName);
  const found = new Set(personalDataKinds(texts.join('\n')));
  if (ticket.state !== 'open') found.add('closed');
  if (labels.some((label) => SECURITY_LABELS.includes(label))) found.add('security');
  const accepted = acceptance(labels, events, accepters);
  if (accepted.reason) found.add(accepted.reason);
  else if (changedAfter(accepted.at, ticket, comments)) found.add('changedAfterAcceptance');
  if (!Number.isInteger(ticket.comments) || ticket.comments > comments.length) found.add('commentsMissing');
  const reasons = Object.keys(REASONS).filter((reason) => found.has(reason));
  return { accepted: reasons.length === 0, reasons };
}

/**
 * The verdict as one line.
 * @param {{ accepted: boolean, reasons: string[] }} result - What `checkTicket` returned.
 * @returns {string} «godteke», or «avvist:» and the reasons.
 */
export const verdictLine = ({ accepted, reasons }) =>
  accepted ? 'godteke' : `avvist: ${reasons.map((reason) => REASONS[reason]).join('; ')}`;
