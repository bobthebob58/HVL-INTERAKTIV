/**
 * monthlyReport — writes the monthly health report (D-187): a title, the sections in the order they are given, the
 * tickets still open as a count, and always the one fixed security line at the end.
 *
 * Why: the owner forwards the report to HVL by e-mail, so it is short Markdown in plain words (NFR-009,
 *      docs/ops/software-factory.md §2). A security finding is never described in it: those stay private until they
 *      are fixed (§3.2).
 * Spec: NFR-009
 * Invariants:
 *   - The last section is always «Security» with `SECURITY_LINE`, whatever the other sections hold.
 *   - The tickets are a count the run passes in from the private ticket place (D-186), never a ticket's text.
 * Collaborators: ./monthlyRun.mjs.
 * Tests: tools/factory/test/monthlyReport.test.mjs
 */

/** The report's only words on security (software-factory.md §3.2). */
export const SECURITY_LINE = 'Security: see the private channel.';

/**
 * The «Tickets» section.
 * @param {number | undefined} open - How many tickets are open in the private place, or nothing when not given.
 * @returns {{ title: string, lines: string[] }} The section.
 * @throws {Error} When the count is not a whole number of at least 0.
 */
export function ticketSection(open) {
  if (open === undefined) {
    return { title: 'Tickets', lines: ['Not given: the private ticket place is not set up yet.'] };
  }
  if (!Number.isInteger(open) || open < 0) throw new Error('the open tickets must be a count, 0 or more');
  const line =
    open === 0 ? 'No ticket is open.' : `${open} ${open === 1 ? 'ticket is' : 'tickets are'} still open.`;
  return { title: 'Tickets', lines: [line] };
}

/**
 * The report as Markdown.
 * @param {string} month - The month, `YYYY-MM`.
 * @param {{ title: string, lines: string[] }[]} sections - The sections, in order.
 * @returns {string} The report, ending with a line break.
 */
export function renderMonthly(month, sections) {
  const all = [...sections, { title: 'Security', lines: [SECURITY_LINE] }];
  const body = all.flatMap(({ title, lines }) => [
    `## ${title}`,
    '',
    ...lines.map((line) => `- ${line}`),
    '',
  ]);
  return [`# Monthly health report, ${month}`, '', ...body].join('\n');
}
