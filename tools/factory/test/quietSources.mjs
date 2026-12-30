/**
 * quietSources — test support for the weekly facts: sources that answer as if nothing upstream had changed, and a
 * copy of the files the facts read on which no decision is due.
 *
 * Why: a test of the weekly run must get its decisions from the sources it passes in, never from what the committed
 *      files happen to hold that day (an exception about to end, a calendar row).
 * Spec: NFR-009
 * Invariants:
 *   - `quietSources` answers each repository's pinned tags with their pinned commits, read from the real pins, says
 *     every pinned commit exists, and gives `main`'s rules as recorded from GitHub. The registry lists no newer
 *     release of any direct pin, no action has a newer tag or a release date, and no pull request is open.
 *   - `quietRoot()` copies the real files the facts read (the manifests, the lock file and the update rules among
 *     them, for «Updates waiting») and replaces the runbook with one far date. WHY: on the
 *     quiet day (2000-01-01) a real row «yearly 08-01, done 2026» names a year still to come, which is a typing error
 *     and so a decision (D-188).
 * Collaborators: ./weeklyReport.test.mjs, ./weeklyPins.test.mjs.
 * Tests: this file is test support.
 */
import { cpSync, mkdirSync, mkdtempSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { readPins } from '../upstreamPins.mjs';

/** The repository's root. */
export const ROOT = new URL('../../../', import.meta.url);
/** A day on which no advisory exception and no fixed calendar date is near. */
export const QUIET_DAY = '2000-01-01';
/** The real pins. */
export const PINS = readPins(ROOT);

const TAG = 'refs/tags/';
const COPIED = [
  'apps/server/package.json',
  'tools/h5p-core/fetchCoreClients.sh',
  '.github/workflows/factory.yml',
  'tools/h5p-libraries/libraries.manifest.json',
  'tools/h5p-libraries/held-libraries.json',
  'tools/dependency-check/audit-exceptions.json',
  'docs/upstream/README.md',
  'package.json',
  'apps/web/package.json',
  'package-lock.json',
  'tools/dependency-update/updateRules.json',
  ...readdirSync(new URL('packages/', ROOT), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => `packages/${entry.name}/package.json`),
];
const RUNBOOK = [
  '### 4.1 The operations calendar',
  '',
  '| Date | What falls due | Who |',
  '|---|---|---|',
  '| 2999-01-01 | A far date | HVL IT |',
  '',
].join('\n');

/**
 * A repository's pinned tags with their pinned commits: what upstream answers while nothing has changed.
 * @param {string} repository - The repository's address.
 * @returns {Map<string, string>} Tag name → commit.
 */
export const pinnedTags = (repository) =>
  new Map([
    ...PINS.libraries
      .filter((library) => library.repository === repository && library.ref.startsWith(TAG))
      .map((library) => [library.ref.slice(TAG.length), library.commit]),
    ...PINS.tagged.filter((pin) => pin.repository === repository).map((pin) => [pin.version, pin.commit]),
  ]);

/** Sources that answer as if nothing upstream had changed. */
export const quietSources = {
  npmLatest: async (name) => ({ '@lumieducation/h5p-server': '10.0.4', ltijs: '7.0.7' })[name],
  gitTagCommits: async (repository) => pinnedTags(repository),
  gitHead: async () => undefined,
  commitExists: async () => true,
  npmTimes: async () => ({ latest: undefined, time: {}, versions: [] }),
  releaseTime: async () => undefined,
  openPulls: async () => [],
  mainRules: async () => [
    { type: 'deletion' },
    { type: 'non_fast_forward' },
    {
      type: 'required_status_checks',
      parameters: { required_status_checks: [{ context: 'Session gate', integration_id: 15368 }] },
    },
    { type: 'pull_request', parameters: {} },
  ],
};

/**
 * A folder with the files the weekly facts read, on which no decision is due on the quiet day.
 * @returns {URL} The folder, as the root to pass to the facts.
 */
export function quietRoot() {
  const folder = mkdtempSync(join(tmpdir(), 'factory-root-'));
  for (const file of COPIED) {
    mkdirSync(dirname(join(folder, file)), { recursive: true });
    cpSync(new URL(file, ROOT), join(folder, file));
  }
  mkdirSync(join(folder, 'docs/ops'), { recursive: true });
  writeFileSync(join(folder, 'docs/ops/runbook.md'), RUNBOOK);
  return pathToFileURL(`${folder}/`);
}
