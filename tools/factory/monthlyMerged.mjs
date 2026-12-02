/**
 * monthlyMerged — the monthly health report's «Fixes merged» (D-187): the pull requests merged into `main` in the
 * month, by number and title.
 *
 * Why: the owner and HVL see in one place what changed in the service that month (NFR-009,
 *      docs/ops/software-factory.md §2).
 * Spec: NFR-009
 * Invariants:
 *   - The list is GitHub's answer for the closed pull requests, fetched by the run and passed in (one list, or the
 *     pages `gh api --paginate --slurp` gives); a pull request
 *     counts when it was merged into `main` and its `merged_at` falls in the month, in UTC.
 *   - Only the number and title are written, never who opened or merged it. PRIVACY: a title in which the ticket check
 *     finds personal data (tools/ticket-check, D-186) is left out and its number kept, since the report is e-mailed.
 *   - No list passed in says so; it is never read as «nothing merged».
 * Collaborators: ./monthlyRun.mjs, tools/ticket-check/personalData.mjs.
 * Tests: tools/factory/test/monthlySections.test.mjs
 */

import { personalDataKinds } from '../ticket-check/personalData.mjs';

const TITLE = 'Fixes merged';

/** A pull request's line: its number and title, or its number alone when the title may hold personal data. */
function pullLine(pull) {
  const title = String(pull.title).replace(/\s+/g, ' ').trim();
  return personalDataKinds(title).length === 0
    ? `#${pull.number} ${title}`
    : `#${pull.number} (title left out: it may hold personal data)`;
}

/**
 * The «Fixes merged» section.
 * @param {object[] | object[][] | undefined} pulls - The closed pull requests as GitHub lists them (`number`,
 *   `title`, `merged_at`, `base.ref`), in one list or in pages, or nothing when the run passed none.
 * @param {string} month - The month, `YYYY-MM`.
 * @returns {{ title: string, lines: string[] }} The section.
 */
export function mergedSection(pulls, month) {
  if (!Array.isArray(pulls))
    return { title: TITLE, lines: ['Not given: the run passed no list of pull requests.'] };
  const merged = pulls
    .flat()
    .filter((pull) => pull?.base?.ref === 'main' && String(pull.merged_at ?? '').startsWith(`${month}-`))
    .sort((a, b) => b.number - a.number);
  if (merged.length === 0)
    return { title: TITLE, lines: [`No pull request was merged into \`main\` in ${month}.`] };
  const count = merged.length === 1 ? '1 pull request was' : `${merged.length} pull requests were`;
  return {
    title: TITLE,
    lines: [`${count} merged into \`main\` in ${month} (dates in UTC).`, ...merged.map(pullLine)],
  };
}
