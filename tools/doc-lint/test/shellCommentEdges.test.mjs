/**
 * Tests of the shell reader against the ways bash reads a `#`: inside a string over several lines, in backticks and
 * `$'…'`, after an escaped space, after an opener split by one or more backslash-newlines, in `$[…]` and extglob
 * patterns, and in the here-documents of every form, a body line that a backslash joins to the next included; and of
 * what stays code byte for byte.
 *
 * Spec: DOC-016
 */
import { describe, expect, it } from 'vitest';
import { codeTokensOf } from '../lib/sourceComments.mjs';

/** Whether two shell scripts reduce to the same code. */
const same = (before, after) =>
  JSON.stringify(codeTokensOf('deploy/a.sh', before)) === JSON.stringify(codeTokensOf('deploy/a.sh', after));

describe('[DOC-016] a # that bash reads as code', () => {
  it("[DOC-016] a # inside quotes over two lines, in backticks or in $'…' is code, with what follows it", () => {
    // Arrange
    const pairs = [
      ['MSG="first line\n #" ; echo safe\n', 'MSG="first line\n #" ; touch pwned\n'],
      ["echo 'a\n # b' && echo safe\n", "echo 'a\n # b' && touch pwned\n"],
      ['x=`echo a #`; echo safe\n', 'x=`echo a #`; touch pwned\n'],
      ["echo $'it\\'s # 1'\n", "echo $'it\\'s # 2'; touch pwned\n"],
      ['echo a\\ #b\n', 'echo a\\ #c\n'],
    ];
    // Act
    const passing = pairs.filter(([before, after]) => same(before, after));
    // Assert
    expect(passing).toEqual([]);
  });

  it('[DOC-016] the body of every here-document form is code, its whitespace included', () => {
    // Arrange
    const pairs = [
      ['cat <<\\EOF > out.conf\n# setting = 1\nEOF\n', 'cat <<\\EOF > out.conf\n# setting = 2\nEOF\n'],
      ["cat <<'EOF' > out.yaml\na:\n  b: 1\nEOF\n", "cat <<'EOF' > out.yaml\na:\nb: 1\nEOF\n"],
      ['cat <<"EOF"\n  # x  y\nEOF\n', 'cat <<"EOF"\n  # x y\nEOF\n'],
      ['cat <<-EOF\n\t# one\n\tEOF\n', 'cat <<-EOF\n\t# two\n\tEOF\n'],
      ['cat <<EOF\nbody\n\tEOF\n# note 1\nEOF\n', 'cat <<EOF\nbody\n\tEOF\n# note 2\nEOF\n'],
    ];
    // Act
    const passing = pairs.filter(([before, after]) => same(before, after));
    // Assert
    expect(passing).toEqual([]);
  });

  it('[DOC-016] a backslash-newline after $ or < makes the script one piece, since bash joins it first', () => {
    // Arrange: bash reads `<\` and a line that starts with `<EOF` as `<<EOF`, and `$\` and `{` as `${`.
    const scripts = [
      'cat <\\\n<EOF\n# one\nEOF\n',
      'echo $\\\n{x:-\n# one\n}\n',
      'echo "$\\\n(echo "\n# one\n")"\n',
      'echo ${x:-$\\\n(echo a\n# one\n)}\n',
      '(\\\n(x = 1\n# one\n))\n',
      'tee >\\\n(cat\n# one\n)\n',
    ];
    // Act
    const views = scripts.map((text) => codeTokensOf('deploy/a.sh', text));
    // Assert
    expect(views).toEqual(scripts.map((text) => [text]));
    expect(same('echo a \\\n  b\n# one\n', 'echo a \\\n  b\n# two\n')).toBe(true);
  });

  it('[DOC-016] two or more backslash-newlines inside an opener are joined too, so the script is one piece', () => {
    // Arrange: bash removes every backslash-newline before it reads a token, so `(`, two of them and `(` is `((`.
    const scripts = [
      '(\\\n\\\n( 1 +\n# two\n2 ))\necho "s=$?"\n',
      'echo $(\\\n\\\n\\\n(1 +\n# two\n2))\n',
      'tee >\\\n\\\n(cat\n# one\n)\n',
    ];
    // Act
    const views = scripts.map((text) => codeTokensOf('deploy/a.sh', text));
    // Assert
    expect(views).toEqual(scripts.map((text) => [text]));
  });

  it('[DOC-016] a case inside $(…) makes the script one piece, with backslash-newlines in its word too', () => {
    // Arrange: a pattern's `)` would end `$(…)` early for the scanner; bash reads `ca\` and `se` as `case`.
    const scripts = ['x=$(case', 'x=$(ca\\\nse', 'x=$(case\\\n'].map(
      (head) => `${head} y in\ny) a;;\n# b\nesac)\n`,
    );
    // Act
    const views = scripts.map((text) => codeTokensOf('deploy/a.sh', text));
    // Assert
    expect(views).toEqual(scripts.map((text) => [text]));
  });

  it('[DOC-016] $[…] or an extglob pattern such as @(…) makes the script one piece: a # line in it is text', () => {
    // Arrange: bash still reads `$[…]` as arithmetic, and after `shopt -s extglob` a pattern runs to its `)`.
    const patterns = ['@', '!', '+', '*', '?'].map((sign) => `shopt -s extglob\necho ${sign}(a|\n# b\n)\n`);
    const scripts = ['echo $[ 1 +\n# two\n2 ]\n', 'ls x.@\\\n(jpg|\n# b\n)\n', ...patterns];
    // Act
    const views = scripts.map((text) => codeTokensOf('deploy/a.sh', text));
    // Assert
    expect(views).toEqual(scripts.map((text) => [text]));
  });

  it('[DOC-016] in an unquoted here-document body a line ending in an odd number of \\ joins the next', () => {
    // Arrange: bash and dash read `a\` and `EOF` as the body line `aEOF`, so the body ends at the later `EOF`.
    // bash ends a body at `EO\` and `F`, which dash does not, so that body makes the script one piece.
    const odd = 'cat <<EOF\na\\\nEOF\n# one\nEOF\n';
    const even = 'cat <<EOF\na\\\\\nEOF\n# one\nEOF\n';
    const quoted = "cat <<'EOF'\na\\\nEOF\n# one\nrm x\n";
    const split = 'cat <<EOF\nEO\\\nF\n# one\nEOF\n';
    // Act and assert
    expect(same(odd, odd.replace('# one', '# two'))).toBe(false);
    expect(same(even, even.replace('# one', '# two'))).toBe(true);
    expect(same(quoted, quoted.replace('# one', '# two'))).toBe(true);
    expect(codeTokensOf('deploy/a.sh', split)).toEqual([split]);
  });

  it('[DOC-016] line endings are code: a script turned to CRLF changes the code', () => {
    expect(same('set -eu\n# a note\necho a\n', 'set -eu\r\n# a note\r\necho a\r\n')).toBe(false);
  });
});

describe('[DOC-016] the comments a shell reword may change', () => {
  it('[DOC-016] a whole-line comment at the top level may be reworded or removed with its blank line', () => {
    // Arrange
    const before = '#!/usr/bin/env bash\n# One.\n\nset -eu\nif true; then\n  # Two.\n  echo a\nfi\n';
    // Act
    const reworded = before.replace('# One.', '# The first.').replace('# Two.', '# The second, longer.');
    const removed = '#!/usr/bin/env bash\nset -eu\nif true; then\n  echo a\nfi\n';
    // Assert
    expect(same(before, reworded)).toBe(true);
    expect(same(before, removed)).toBe(true);
  });

  it('[DOC-016] a comment after code, or right after a continued line, is code', () => {
    expect(same('echo a # one\n', 'echo a # two\n')).toBe(false);
    expect(
      same('docker run \\\n  # the image\n  node:24\n', 'docker run \\\n  # which image\n  node:24\n'),
    ).toBe(false);
  });

  it('[DOC-016] a script the scanner cannot follow is one piece', () => {
    const open = 'echo "never closed\n# a note\n';
    expect(codeTokensOf('a.sh', open)).toEqual([open]);
  });
});
