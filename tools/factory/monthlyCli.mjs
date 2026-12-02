/**
 * monthlyCli — `npm run factory:monthly`: writes the monthly health report (D-187) and prints it.
 *
 * Why: the AI's run on the first Monday of a month fetches the merged pull requests from GitHub and the open
 *      tickets' count from the private ticket place, and hands both to this fixed code (NFR-009).
 * Spec: NFR-009
 * Invariants:
 *   - `--month YYYY-MM` (default: last month), `--merged <file>` (GitHub's closed pull requests, every page),
 *     `--open-tickets <n>`, `--out <folder>` (default `monthly-report`). A wrong option stops with exit code 2.
 *   - The registry is reached with Node's own `fetch`; behind a proxy, set `NODE_USE_ENV_PROXY=1`.
 * Collaborators: ./monthlyRun.mjs, ./factorySources.mjs.
 * Tests: tools/factory/test/monthlyReport.test.mjs (the run it calls)
 */
import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { npmTimes } from './factorySources.mjs';
import { parseCount, parseMonth, runMonthly } from './monthlyRun.mjs';

try {
  const { values } = parseArgs({
    options: {
      month: { type: 'string' },
      merged: { type: 'string' },
      'open-tickets': { type: 'string' },
      out: { type: 'string', default: 'monthly-report' },
    },
  });
  const today = new Date().toISOString().slice(0, 10);
  const { report } = await runMonthly({
    root: new URL('../../', import.meta.url),
    month: parseMonth(values.month, today),
    today,
    merged: values.merged ? JSON.parse(readFileSync(values.merged, 'utf8')) : undefined,
    openTickets: parseCount(values['open-tickets']),
    sources: { npmTimes: (name) => npmTimes(name) },
    out: values.out,
  });
  process.stdout.write(report);
} catch (error) {
  console.error(`factory:monthly: ${error instanceof Error ? error.message : 'stopped'}`);
  process.exitCode = 2;
}
