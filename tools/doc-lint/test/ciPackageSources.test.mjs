/**
 * Tests that the two workflows which install Ubuntu packages on GitHub's runner first leave out Microsoft's package
 * source, which the runner comes with and nothing here installs from: when that server refuses, `apt-get update`
 * fails and the run is red without a fault in the repository (D-247). The step's own command is run here, on a
 * folder made for the test.
 *
 * Spec: NFR-004, NFR-009
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { parse } from 'yaml';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const SOURCES = '/etc/apt/sources.list.d';

/** The steps of a workflow's one job that installs Ubuntu packages, and the places of the two kinds of step. */
function placesIn(file) {
  const workflow = parse(readFileSync(`${root}.github/workflows/${file}`, 'utf8'));
  const jobs = Object.values(workflow.jobs).filter((job) => /apt-get|--with-deps/.test(JSON.stringify(job)));
  expect(jobs, file).toHaveLength(1);
  const steps = jobs[0].steps;
  const first = (pattern) => steps.findIndex((step) => pattern.test(String(step.run ?? '')));
  return { steps, leftOut: first(/packages\.microsoft\.com/), install: first(/apt-get|--with-deps/) };
}

describe('[NFR-004] a package source nothing uses cannot stop GitHub’s check (D-247)', () => {
  let folder;
  beforeEach(() => void (folder = mkdtempSync(join(tmpdir(), 'apt sources-'))));
  afterEach(() => rmSync(folder, { recursive: true }));

  /** Runs a workflow's own command as GitHub's runner does, on the test's folder and without `sudo`. */
  const runOn = (file) => {
    const { steps, leftOut } = placesIn(file);
    const command = steps[leftOut].run.replaceAll(SOURCES, `'${folder}'`).replaceAll('sudo ', '');
    // WHY: the command deletes files, so it never runs here on a folder of the machine itself
    expect(command).toContain(folder);
    expect(command).not.toContain('/etc');
    execFileSync('bash', ['-e', '-c', command]);
    return readdirSync(folder).sort();
  };

  it.each(['ci.yml', 'docker.yml'])(
    '[NFR-004] %s leaves it out before the first step that installs',
    (file) => {
      // Act
      const { steps, leftOut, install } = placesIn(file);
      // Assert
      expect(leftOut).toBeGreaterThanOrEqual(0);
      expect(leftOut).toBeLessThan(install);
      expect(steps[leftOut].if).toBe(steps[install].if);
    },
  );

  it.each(['ci.yml', 'docker.yml'])(
    '[NFR-004] %s: the command removes the files that name that server, and only those',
    (file) => {
      // Arrange
      writeFileSync(
        join(folder, 'microsoft-prod.list'),
        'deb https://packages.microsoft.com/ubuntu noble main\n',
      );
      writeFileSync(
        join(folder, 'another name.sources'),
        'URIs: https://packages.microsoft.com/repos/azure-cli/\n',
      );
      writeFileSync(join(folder, 'ubuntu.sources'), 'URIs: http://archive.ubuntu.com/ubuntu/\n');
      // Act and assert
      expect(runOn(file)).toEqual(['ubuntu.sources']);
    },
  );

  it.each(['ci.yml', 'docker.yml'])('[NFR-004] %s: the command passes when no file names it', (file) => {
    writeFileSync(join(folder, 'ubuntu.sources'), 'URIs: http://archive.ubuntu.com/ubuntu/\n');
    expect(runOn(file)).toEqual(['ubuntu.sources']);
  });
});
