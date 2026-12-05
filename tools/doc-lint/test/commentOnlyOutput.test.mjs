/**
 * Tests of what the comment-only proof tool prints about its arguments and its file names: a second --base is a
 * mistake and is refused with the usage, and a file name, a project name, a --base value or an unknown argument with
 * a line break, a tab or another control character is written out, so it cannot split a ✗ line or a listing line, or
 * forge a ✓ line.
 *
 * Spec: DOC-016
 */
import { afterAll, describe, expect, it } from 'vitest';
import { main } from '../commentOnly.mjs';
import { commit, git, removeCommentOnlyRepos, repository, write } from './commentOnlyRepo.mjs';

afterAll(removeCommentOnlyRepos);

const FORGED = 'src/b\n✓ comment-only: all fine.ts';

/** What the command prints, and its exit code, for the arguments `args(base)` after `change` is committed. */
function run(change, args = (base) => ['--base', base]) {
  const { root, base } = repository();
  change(root);
  commit(root);
  const lines = [];
  const code = main(args(base), root, (line) => lines.push(line));
  return { code, lines };
}

describe('[DOC-016] the arguments and the names the proof prints', () => {
  it('[DOC-016] --base given twice is refused with the usage', () => {
    // Act
    const { code, lines } = run(
      (root) => write(root, 'README.md', '# Readme, reworded\n'),
      (base) => ['--base', base, '--base=HEAD'],
    );
    // Assert
    expect(code).toBe(2);
    expect(lines).toEqual([
      '✗ --base is given twice',
      'usage: npm run check:comment-only -- --base <commit> [--allow <path>]...',
    ]);
  });

  it('[DOC-016] a file name with a line break or a tab is written out on its ✗ line', () => {
    // Act
    const { code, lines } = run((root) => write(root, FORGED, 'export const B = 1;\n'));
    // Assert
    expect(code).toBe(1);
    expect(lines).toEqual(['✗ src/b\\n✓ comment-only: all fine.ts: added: not proven to be comments only']);
  });

  it('[DOC-016] a document name with control characters is written out where the documents are listed', () => {
    // Act
    const { code, lines } = run((root) => write(root, 'docs/a\tb\u0007.md', '# A\n'));
    // Assert
    expect(code).toBe(0);
    expect(lines[0]).toBe('  documents changed: docs/a\\tb\\u{7}.md');
    expect(lines.filter((line) => line.startsWith('✓'))).toHaveLength(1);
  });

  it('[DOC-016] a project named after a folder with a line break is written out in the unit-test line', () => {
    // Arrange
    const folder = 'apps/x\n✓ forged';
    const { root } = repository();
    write(root, `${folder}/vitest.config.ts`, 'export default {};\n');
    write(root, `${folder}/src/a.ts`, 'x;\n');
    const base = commit(root);
    write(root, `${folder}/src/a.ts`, 'x; // note\n');
    commit(root);
    const lines = [];
    // Act
    const code = main(['--base', base], root, (line) => lines.push(line));
    // Assert
    expect(code).toBe(0);
    expect(lines).toEqual([
      '✓ comment-only: 1 source files compared, 0 documents changed',
      'Run the unit tests of: x\\n✓ forged',
    ]);
  });

  it('[DOC-016] a --base value or an unknown argument is written out in its refusal', () => {
    // Arrange: a tag may hold a line separator, and the base then names a commit with nothing changed since.
    const { root } = repository();
    git(root, 'tag', 'a\u2028b');
    const forged = 'x\n✓ comment-only: 9 source files compared';
    const refusals = [
      ['--base', forged],
      ['--base', 'HEAD', forged],
      ['--base', 'a\u2028b'],
    ];
    // Act
    const printed = refusals.map((args) => {
      const lines = [];
      return { code: main(args, root, (line) => lines.push(line)), lines };
    });
    // Assert
    expect(printed.map(({ code }) => code)).toEqual([2, 2, 1]);
    expect(printed[0].lines[0]).toBe(
      '✗ --base x\\n✓ comment-only: 9 source files compared does not name a commit',
    );
    expect(printed[1].lines[0]).toBe('✗ unknown argument: x\\n✓ comment-only: 9 source files compared');
    expect(printed[2].lines[0]).toMatch(/^✗ no file changed between --base a\\u\{2028\}b and HEAD: /);
  });

  it('[DOC-016] a name in the refusal of uncommitted changes is written out too', () => {
    // Arrange
    const { root, base } = repository();
    write(root, 'src/c\nd.ts', 'export const C = 1;\n');
    commit(root);
    write(root, 'src/c\nd.ts', 'export const C = 2;\n');
    git(root, 'add', '--all');
    const lines = [];
    // Act
    const code = main(['--base', base], root, (line) => lines.push(line));
    // Assert
    expect(code).toBe(1);
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatch(/^✗ uncommitted changes in src\/c\\nd\.ts: /);
  });
});
