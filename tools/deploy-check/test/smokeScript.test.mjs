/**
 * Tests that the Docker smoke script never says «passed» for a run that was interrupted (D-192): a TERM or an INT
 * ends it with a failing status, so its clean-up prints «failed». Found on 2026-12-02, when a stopped run printed
 * «✓ docker smoke passed in 13 s» and exited 0.
 *
 * Spec: NFR-007
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const SCRIPT = readFileSync(new URL('../../../deploy/smoke/dockerSmoke.sh', import.meta.url), 'utf8');
const lineOf = (text) => SCRIPT.split('\n').findIndex((line) => line.trim() === text);

describe('[NFR-007] the Docker smoke script and an interrupted run', () => {
  it('[NFR-007] TERM and INT exit with a failing status, set before any slow step starts', () => {
    // Act
    const term = lineOf("trap 'exit 143' TERM");
    const int = lineOf("trap 'exit 130' INT");
    const verdict = lineOf('trap cleanup EXIT');
    const firstStep = lineOf('step "preflight"');
    // Assert
    expect(Math.min(term, int, verdict)).toBeGreaterThan(-1);
    expect(Math.max(term, int, verdict)).toBeLessThan(firstStep);
  });

  it('[NFR-007] the same traps make a script that is sent TERM print «failed» and exit 143', () => {
    // Arrange: the script's own trap lines around a wait, with its verdict line
    const trapLines = SCRIPT.split('\n').filter((line) => /^trap '.*' (TERM|INT)$/.test(line));
    const probe = [
      'cleanup() { local status=$?; if [[ $status -eq 0 ]]; then echo passed; else echo failed; fi; exit "$status"; }',
      'trap cleanup EXIT',
      ...trapLines,
      'kill -TERM $$',
      'sleep 5',
    ].join('\n');
    // Act
    const run = () => {
      try {
        return { status: 0, out: execFileSync('bash', ['-c', probe], { encoding: 'utf8' }) };
      } catch (error) {
        return { status: error.status, out: String(error.stdout) };
      }
    };
    const { status, out } = run();
    // Assert
    expect(trapLines).toHaveLength(2);
    expect([out.trim(), status]).toEqual(['failed', 143]);
  });
});
