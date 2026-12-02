/**
 * monthlyAccessibility — the monthly health report's «Accessibility» (D-187): the automated suite's last recorded run
 * and how far the manual run with screen readers has come.
 *
 * Why: WCAG 2.2 AA is a fixed rule of the service, and its conformance report rests on both the automated suite and
 *      the manual protocol (UD-031, UD-040); the owner sees both each month (NFR-009).
 * Spec: NFR-009, UD-031
 * Invariants:
 *   - The automated run is read from `docs/accessibility/automated-run.json`, as `npm run a11y:report` writes it.
 *   - A manual result file is one named `YYYY-MM-DD-<release>-<set-up>.md` in `docs/accessibility/results/`; the
 *     folder's README and anything else do not count.
 * Collaborators: ./monthlyRun.mjs, tools/a11y-report.
 * Tests: tools/factory/test/monthlySections.test.mjs
 */

const RESULT_FILE = /^(\d{4}-\d{2}-\d{2})-[^/]+\.md$/;

/**
 * The «Accessibility» section.
 * @param {{ date: string, totals: { files: number, passed: number, failed: number } }} run - The automated run.
 * @param {string[]} resultFiles - The names in `docs/accessibility/results/`.
 * @returns {{ title: string, lines: string[] }} The section.
 */
export function accessibilitySection(run, resultFiles) {
  const { files, passed, failed } = run.totals;
  const dates = resultFiles
    .map((name) => RESULT_FILE.exec(name)?.[1])
    .filter(Boolean)
    .sort();
  const manual =
    dates.length === 0
      ? 'No manual result file yet (docs/accessibility/results/): the manual run with screen readers is still to do.'
      : `${dates.length} manual result ${dates.length === 1 ? 'file' : 'files'}; the newest is from ${dates.at(-1)}.`;
  return {
    title: 'Accessibility',
    lines: [
      `The automated suite last ran on ${run.date}: ${passed} checks passed and ${failed} failed, in ${files} files.`,
      manual,
    ],
  };
}
