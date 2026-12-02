/**
 * Tests that the Docker smoke script never says «passed» for a run that was interrupted (D-192): a TERM, an INT or
 * a hang-up ends it with a failing status, so its clean-up prints «failed»; and a signal during the clean-up
 * neither ends the clean-up nor loses the verdict. Found on 2026-12-02, when a stopped run printed «✓ docker smoke
 * passed in 13 s». The probes run the script's own trap lines around a stand-in for its clean-up.
 *
 * Spec: NFR-007
 */
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const LINES = readFileSync(new URL('../../../deploy/smoke/dockerSmoke.sh', import.meta.url), 'utf8').split(
  '\n',
);
const lineOf = (text) => LINES.findIndex((line) => line.trim() === text);
/** The script's own lines that set a signal's trap: the three before its first step, and the one in its clean-up. */
const SIGNAL_TRAPS = LINES.filter((line) => /^trap '.*' [A-Z ]+$/.test(line) && !line.endsWith('EXIT'));
const IN_CLEANUP = LINES.filter((line) => /^ {2}trap '.*' [A-Z ]+$/.test(line));

/**
 * Runs a short script with the smoke script's traps and a stand-in clean-up that prints the verdict.
 * @param {string} body - What the script does after the traps are set.
 * @param {string} duringCleanup - What happens inside the clean-up, after the script's own first lines of it.
 * @returns {[string, number | null]} What it printed and its exit status.
 */
function probe(body, duringCleanup = ':') {
  const script = [
    'cleanup() {',
    '  local status=$?',
    ...IN_CLEANUP,
    `  ${duringCleanup}`,
    '  if [[ $status -eq 0 ]]; then echo passed; else echo failed; fi',
    '  exit "$status"',
    '}',
    'trap cleanup EXIT',
    ...SIGNAL_TRAPS,
    body,
  ].join('\n');
  const run = spawnSync('bash', ['-c', script], { encoding: 'utf8' });
  return [run.stdout.trim(), run.status];
}

describe('[NFR-007] the Docker smoke script and an interrupted run', () => {
  it('[NFR-007] TERM, INT and a hang-up exit with a failing status, set before any slow step starts', () => {
    // Act
    const traps = ["trap 'exit 143' TERM", "trap 'exit 130' INT", "trap 'exit 129' HUP", 'trap cleanup EXIT'];
    const lines = traps.map(lineOf);
    // Assert
    expect(Math.min(...lines)).toBeGreaterThan(-1);
    expect(Math.max(...lines)).toBeLessThan(lineOf('step "preflight"'));
    expect([SIGNAL_TRAPS.length, IN_CLEANUP]).toEqual([3, ["  trap ':' TERM INT HUP"]]);
  });

  it.each([
    ['TERM', 143],
    ['INT', 130],
    ['HUP', 129],
  ])('[NFR-007] a run that is sent %s prints «failed» and exits %i', (signal, status) => {
    expect(probe(`kill -${signal} $$\nsleep 5`)).toEqual(['failed', status]);
  });

  it('[NFR-007] a TERM that arrives while a command runs gives «failed» when the command ends', () => {
    expect(probe('(sleep 0.2; kill -TERM $$) &\nsleep 1\necho not reached')).toEqual(['failed', 143]);
  });

  it('[NFR-007] a second signal during the clean-up neither ends it nor loses the verdict', () => {
    expect(probe('kill -INT $$', 'kill -TERM $$')).toEqual(['failed', 130]);
  });

  it('[NFR-007] a run that is not interrupted still says «passed»', () => {
    expect(probe('true')).toEqual(['passed', 0]);
  });
});
