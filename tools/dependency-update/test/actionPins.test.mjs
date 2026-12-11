/**
 * Tests how the update tool reads and rewrites the actions the workflows pin (D-215): each action with its commit,
 * its version and the files that use it; a rewrite that changes the commit and the version comment together, in
 * every place and nowhere else.
 *
 * Spec: NFR-009, SEC-007
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { workflowProblems } from '../../dependency-check/checkWorkflows.mjs';
import { actionRepository, readActionPins, withActionPin, workflowActionPins } from '../actionPins.mjs';

const ROOT = new URL('../../../', import.meta.url);
const OLD = '949feb2413d6458794dcd2491c4babbbce0c15c1';
const NEW = '8fccf1513a1b2c3d4e5f60718293a4b5c6d7e8f9';
const WORKFLOW = `name: Example
permissions:
  contents: read
jobs:
  build:
    runs-on: ubuntu-24.04
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
        with:
          persist-credentials: false
      - name: Node
        uses: actions/setup-node@${OLD} # v7.1.0
      - uses: 'actions/setup-node@${OLD}' # v7.1.0
      - uses: docker://ghcr.io/ossf/scorecard-action@sha256:${'1'.repeat(64)} # v2.5.0
      - uses: ./local-action
      - run: 'echo "uses: actions/setup-node@${OLD} # v7.1.0"'
`;

describe('[NFR-009] the actions the workflows pin', () => {
  it('[NFR-009] each action is read with its commit, its version and the files that use it', () => {
    // Act
    const pins = readActionPins(ROOT);
    const node = pins.filter((pin) => pin.action === 'actions/setup-node');
    // Assert
    expect(pins.length).toBeGreaterThan(3);
    expect(node).toHaveLength(1);
    expect(node[0].commit).toMatch(/^[0-9a-f]{40}$/);
    expect(node[0].version).toMatch(/^\d+\.\d+\.\d+$/);
    expect(node[0].files).toEqual([
      '.github/workflows/audit.yml',
      '.github/workflows/ci.yml',
      '.github/workflows/docker.yml',
      '.github/workflows/factory.yml',
    ]);
    expect(pins.map((pin) => pin.action)).toEqual([...pins.map((pin) => pin.action)].sort());
    expect(pins.every((pin) => !pin.action.startsWith('docker:') && !pin.action.startsWith('.'))).toBe(true);
  });

  it('[NFR-009] one file’s pins leave out images, local actions and a line that only looks like a step', () => {
    expect(workflowActionPins(WORKFLOW)).toEqual([
      { action: 'actions/checkout', commit: '3d3c42e5aac5ba805825da76410c181273ba90b1', version: '7.0.1' },
      { action: 'actions/setup-node', commit: OLD, version: '7.1.0' },
    ]);
  });

  it('[SEC-007] a rewrite changes the commit and the version comment together, in every step that uses the action', () => {
    // Act
    const text = withActionPin(WORKFLOW, 'actions/setup-node', { commit: NEW, version: '7.2.0' });
    // Assert
    expect(text).toContain(`        uses: actions/setup-node@${NEW} # v7.2.0\n`);
    expect(text).toContain(`      - uses: 'actions/setup-node@${NEW}' # v7.2.0\n`);
    expect(text).toContain('actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1');
    // WHY: a shell line that names the action is not a step, and stays as it was
    expect(text).toContain(`echo "uses: actions/setup-node@${OLD} # v7.1.0"`);
    expect(workflowActionPins(text)[1]).toEqual({
      action: 'actions/setup-node',
      commit: NEW,
      version: '7.2.0',
    });
    // SECURITY: the rewritten file still passes the workflow check (pinned by commit, version named)
    expect(workflowProblems('example.yml', text)).toEqual([]);
  });

  it('[SEC-007] a rewrite refuses anything but a full commit and a plain version, and an action the file lacks', () => {
    const pin = { commit: NEW, version: '7.2.0' };
    expect(() => withActionPin(WORKFLOW, 'actions/setup-node', { ...pin, commit: 'v7.2.0' })).toThrow(
      /commit/,
    );
    expect(() =>
      withActionPin(WORKFLOW, 'actions/setup-node', { ...pin, commit: NEW.slice(0, 12) }),
    ).toThrow();
    expect(() => withActionPin(WORKFLOW, 'actions/setup-node', { ...pin, version: 'v7' })).toThrow(/version/);
    expect(() =>
      withActionPin(WORKFLOW, 'actions/setup-node', { ...pin, version: '7.2.0\n- run: x' }),
    ).toThrow();
    expect(() => withActionPin(WORKFLOW, 'actions/cache', pin)).toThrow(/does not use/);
    expect(() => withActionPin(WORKFLOW, 'actions/setup-node$(x)', pin)).toThrow(/not an action/);
  });

  it('[NFR-009] an action’s repository is its first two parts', () => {
    expect(actionRepository('actions/setup-node')).toBe('https://github.com/actions/setup-node');
    expect(actionRepository('github/codeql-action/init')).toBe('https://github.com/github/codeql-action');
    expect(() => actionRepository('../x')).toThrow(/not an action/);
  });

  it('[NFR-009] the committed workflows give the same text back when an action is rewritten to its own pin', () => {
    const text = readFileSync(new URL('.github/workflows/ci.yml', ROOT), 'utf8');
    const [pin] = workflowActionPins(text).filter((each) => each.action === 'actions/setup-node');
    expect(withActionPin(text, 'actions/setup-node', pin)).toBe(text);
  });
});
