/**
 * Tests of the comment-only proof started as a script: its exit code is the gate a comment-only step trusts, so the
 * command must run whatever path node was given, a path through a symbolic link included. A run that does nothing
 * would exit 0 and read as a pass. The folder that holds the link is made before the tests and removed after them,
 * so a run that filters both tests out leaves nothing behind.
 *
 * Spec: DOC-016
 */
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const TOOL = fileURLToPath(new URL('..', import.meta.url));
/** The folder that holds the symbolic link to the tool while the tests run. */
let links;

beforeAll(() => {
  links = mkdtempSync(join(tmpdir(), 'comment-only-link-'));
  symlinkSync(TOOL, join(links, 'doc-lint'), 'dir');
});

afterAll(() => {
  if (links !== undefined) rmSync(links, { recursive: true, force: true });
});

describe('[DOC-016] the comment-only proof started as a script', () => {
  it.each([
    ['its own path', () => join(TOOL, 'commentOnly.mjs')],
    ['a path through a symbolic link', () => join(links, 'doc-lint', 'commentOnly.mjs')],
  ])('[DOC-016] started by %s, it runs: no base is refused with the usage and exit 2', (_, script) => {
    // Act: no argument at all, so the proof stops before it asks git anything
    const result = spawnSync(process.execPath, [script()], { encoding: 'utf8' });
    // Assert
    expect({ status: result.status, stdout: result.stdout }).toEqual({
      status: 2,
      stdout:
        '✗ --base is missing\nusage: npm run check:comment-only -- --base <commit> [--allow <path>]...\n',
    });
  });
});
