/**
 * Tests how the apply command lists the published files that differ between two versions of a package (D-215), and
 * splits them into code the service runs and the rest, which decides whether a step needs the full gate. The
 * package's own test files are named apart and stay among the running files (D-217).
 *
 * Spec: NFR-009, SEC-007
 */
import { describe, expect, it, vi } from 'vitest';
import { npmDiffRunner, publishedFileChanges, splitPublishedFiles } from '../publishedFiles.mjs';

describe('[NFR-009] the published files an update changes', () => {
  it('[SEC-007] npm diff is run without a shell, each argument separate, names only', async () => {
    // Act
    const run = vi.fn(async () => 'lib/main.js\nREADME.md\n\n');
    const files = await publishedFileChanges('@fastify/busboy', '3.2.6', '3.2.7', { run });
    // Assert
    expect(files).toEqual(['lib/main.js', 'README.md']);
    expect(run).toHaveBeenCalledWith('npm', [
      'diff',
      '--diff=@fastify/busboy@3.2.6',
      '--diff=@fastify/busboy@3.2.7',
      '--diff-name-only',
    ]);
  });

  it('[SEC-007] a name or a version that is not plain never reaches the command line', async () => {
    const run = vi.fn(async () => '');
    await expect(publishedFileChanges('--x', '1.0.0', '1.0.1', { run })).rejects.toThrow(
      /not a package name/,
    );
    await expect(publishedFileChanges('zod', '1.0.0', '1.0.1 --y', { run })).rejects.toThrow(/plain/);
    expect(run).not.toHaveBeenCalled();
  });

  it('[NFR-009] a .js under dist is running code; README.md, a .d.ts and a .map are not', () => {
    // Act
    const split = splitPublishedFiles([
      'dist/index.js',
      'package.json',
      'lib/parser.cjs',
      'README.md',
      'dist/index.d.ts',
      'dist/index.js.map',
      'LICENSE',
      'CHANGELOG.md',
    ]);
    // Assert
    expect(split.running).toEqual(['dist/index.js', 'package.json', 'lib/parser.cjs']);
    expect(split.other).toEqual([
      'README.md',
      'dist/index.d.ts',
      'dist/index.js.map',
      'LICENSE',
      'CHANGELOG.md',
    ]);
  });

  it('[SEC-007] code named like a document, or under a docs folder, runs; only a document name with a document ending does not', () => {
    // Act
    const running = [
      'lib/history.js',
      'lib/notice.js',
      'src/changes.js',
      'lib/docs/index.js',
      'docs/index.js',
      'lib/license.js',
      'lib/readme.cjs',
      'lib/authors.mjs',
      'docs/guide.html',
      'test/parser.test.js',
      'README.nb',
    ];
    const other = [
      'LICENSE',
      'LICENSE-MIT',
      'README.md',
      'README.nb.md',
      'docs/guide.md',
      'CHANGELOG.md',
      'HISTORY.rst',
    ];
    const split = splitPublishedFiles([...running, ...other]);
    // Assert
    expect(split.running).toEqual(running);
    expect(split.other).toEqual(other);
  });

  it("[NFR-009] the package's own test files are named apart and stay among the running files, in the same order", () => {
    // Act
    const files = [
      'dist/index.js',
      'test/a.test.js',
      'lib/deep/__tests__/b.js',
      'src/c.spec.ts',
      'tests/fixture.json',
      'lib/testing.js',
      'test/README.md',
      'test/types.d.ts',
    ];
    const split = splitPublishedFiles(files);
    // Assert
    expect(split.running).toEqual(files.slice(0, 6));
    expect(split.ownTests).toEqual([
      'test/a.test.js',
      'lib/deep/__tests__/b.js',
      'src/c.spec.ts',
      'tests/fixture.json',
    ]);
    expect(split.ownTests.every((file) => split.running.includes(file))).toBe(true);
    expect(split.other).toEqual(['test/README.md', 'test/types.d.ts']);
  });

  it('[SEC-007] npm diff runs in the repository with a time limit, an output limit and no token', async () => {
    // Act
    const calls = [];
    const execute = (program, args, options, done) => {
      calls.push({ program, args, options });
      done(null, 'lib/a.js\n');
    };
    const run = npmDiffRunner('/repo/', {
      env: { GITHUB_TOKEN: 'secret', GH_TOKEN: 'x', PATH: '/bin' },
      execute,
    });
    const output = await run('npm', ['diff']);
    // Assert
    expect(output).toBe('lib/a.js\n');
    expect(calls[0].options).toMatchObject({ cwd: '/repo/', timeout: 300_000, maxBuffer: 64 * 1024 * 1024 });
    expect(calls[0].options.env).toEqual({ PATH: '/bin', GIT_TERMINAL_PROMPT: '0' });
    expect(calls[0].options.shell).toBeFalsy();
  });
});
