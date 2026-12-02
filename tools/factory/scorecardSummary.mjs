/**
 * scorecardSummary — prints OpenSSF Scorecard's result for the weekly run (D-188): the overall score and each
 * check's score, in the run's log and summary and as one notice.
 *
 * Why: the score was kept only as a run file, which the AI's weekly run cannot download and a person has to unpack.
 *      A printed score is read where the run is read, and a notice is returned by GitHub's API (NFR-009).
 * Spec: NFR-009
 * Invariants:
 *   - SECURITY: only a check's plain name (letters and hyphens), numbers, a date and a version are printed; no text
 *     of the result (a reason, a detail, a link) reaches the log, the summary or the notice, where it could act as a
 *     workflow command or as markup.
 *   - A score outside 0 to 10 reads «not scored» (Scorecard writes -1 for a check it could not run); at most 40
 *     checks are printed, lowest score first.
 *   - A result that is missing or cannot be read says so in the same places; the step still succeeds, since the
 *     scoring step above it has its own result.
 *   - Node alone: nothing is installed for it, and it is handed no token.
 * Collaborators: .github/workflows/factory.yml (the job `scorecard`).
 * Tests: tools/factory/test/scorecardSummary.test.mjs, tools/factory/test/factoryWorkflows.test.mjs
 */
import { appendFileSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const TITLE = 'OpenSSF Scorecard';
const MOST_CHECKS = 40;
const LOWEST = 3;
const NAME = /^[A-Za-z][A-Za-z-]{0,40}$/;
const DATE = /^\d{4}-\d{2}-\d{2}/;
const VERSION = /^v?\d+\.\d+\.\d+$/;

/** A score from 0 to 10, or none. */
const scoreOf = (value) => (typeof value === 'number' && value >= 0 && value <= 10 ? value : undefined);
/** A score as written: at most one decimal. */
const written = (score) => String(Math.round(score * 10) / 10);

/**
 * The summary of a Scorecard result.
 * @param {string} text - The text of Scorecard's JSON result.
 * @returns {{ read: boolean, lines: string[], notice: string }} Whether it could be read, the lines for the log and
 *   the run's summary (Markdown), and the notice as a workflow command.
 */
export function scorecardSummary(text) {
  let result;
  try {
    result = JSON.parse(text);
  } catch {
    result = undefined;
  }
  const overall = scoreOf(result?.score);
  if (overall === undefined || !Array.isArray(result.checks)) {
    const unread = 'The result could not be read this week.';
    return { read: false, lines: [`## ${TITLE}`, '', unread], notice: `::notice title=${TITLE}::${unread}` };
  }
  const checks = result.checks
    .filter((check) => typeof check?.name === 'string' && NAME.test(check.name))
    .map((check) => ({ name: check.name, score: scoreOf(check.score) }))
    .sort((a, b) => (a.score ?? 11) - (b.score ?? 11))
    .slice(0, MOST_CHECKS);
  const date = DATE.exec(typeof result.date === 'string' ? result.date : '')?.[0];
  const version = VERSION.test(result.scorecard?.version ?? '') ? result.scorecard.version : undefined;
  const scored = date && version ? `Scored ${date} with Scorecard ${version}. ` : '';
  const lowest = checks
    .filter((check) => check.score !== undefined)
    .slice(0, LOWEST)
    .map((check) => `${check.name} ${written(check.score)}`);
  return {
    read: true,
    lines: [
      `## ${TITLE}: ${written(overall)} of 10`,
      '',
      `${scored}Each check is scored 0 to 10.`,
      '',
      ...checks.map(
        (check) => `- ${check.name}: ${check.score === undefined ? 'not scored' : written(check.score)}`,
      ),
    ],
    notice: `::notice title=${TITLE}::${written(overall)} of 10.${lowest.length > 0 ? ` Lowest: ${lowest.join(', ')}.` : ''}`,
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  let text = '';
  try {
    text = readFileSync(process.argv[2] ?? 'scorecard.json', 'utf8');
  } catch {
    // WHY: a missing file reads as a result that could not be read, which the summary says.
  }
  const summary = scorecardSummary(text);
  console.log(summary.lines.join('\n'));
  console.log(summary.notice);
  if (process.env.GITHUB_STEP_SUMMARY)
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${summary.lines.join('\n')}\n`);
}
