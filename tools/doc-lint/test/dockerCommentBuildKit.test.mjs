/**
 * Tests of the Dockerfile reader against the way BuildKit splits a Dockerfile into instructions: which line ends
 * continue an instruction, how many carriage returns a line end drops, which words open a here-document, and the
 * other places BuildKit finds a syntax directive.
 *
 * Spec: DOC-016
 */
import { describe, expect, it } from 'vitest';
import { codeTokensOf } from '../lib/sourceComments.mjs';

/** Whether two Dockerfile texts reduce to the same code. */
const same = (before, after) =>
  JSON.stringify(codeTokensOf('deploy/Dockerfile', before)) ===
  JSON.stringify(codeTokensOf('deploy/Dockerfile', after));
/** Whether rewording the comment `# one` leaves the code the same. */
const reworded = (text) => same(text, text.replace('# one', '# two'));
/** Whether the reader compares the text whole. */
const whole = (text) => JSON.stringify(codeTokensOf('deploy/Dockerfile', text)) === JSON.stringify([text]);

describe('[DOC-016] Dockerfile lines as BuildKit splits them', () => {
  it('[DOC-016] a line that ends in two backslashes does not continue its instruction', () => {
    // Arrange: BuildKit continues a line only when the backslash at its end follows another character.
    const twice = 'FROM x\nRUN cat <<EOF \\\\\nEOF\nRUN cat <<B\nEOF\n# one\nB\n';
    const note = 'FROM x\nRUN echo a \\\\\n# one\nRUN b\n';
    const alone = 'FROM x\nRUN cat <\\\n\\\n<EOF\n# one\nEOF\n';
    // Act and assert
    expect(reworded(twice)).toBe(false);
    expect(reworded(note)).toBe(true);
    expect(reworded(alone)).toBe(false);
    expect(same('FROM x\nRUN a \\\n  b\n', 'FROM x\nRUN a \\\n# one\n  b\n')).toBe(false);
  });

  it('[DOC-016] a line end drops every carriage return before its line feed', () => {
    // Arrange: BuildKit trims every carriage return and line feed at the end of a line.
    const split = 'FROM x\nRUN cat <\\\r\r\n<EOF\n# one\nEOF\n';
    const ended = 'FROM x\nRUN cat <<EOF\na\nEOF\r\r\nRUN cat <<X\nEOF\n# one\nX\n';
    const comment = 'FROM x\n# one\r\r\nRUN a\n';
    // Act and assert
    expect(reworded(split)).toBe(false);
    expect(reworded(ended)).toBe(false);
    expect(reworded(comment)).toBe(true);
  });

  it('[DOC-016] an instruction whose words the shell reads differently from a split at spaces is one piece', () => {
    // Arrange: BuildKit finds here-document words with a shell lexer, which keeps quoted and escaped text together.
    const quoted = "FROM x\nRUN echo 'x <<A y'\nCOPY <<B /f\nA\n# one\nB\n";
    const escaped = 'FROM x\nRUN echo x\\ <<A\nCOPY <<B /f\nA\n# one\nB\n';
    const expanded = 'FROM x\nRUN cat <${N}<B <<A\nA\n# one\nB\nA\n';
    const plain = [
      'FROM x\nCOPY <<EOF /etc/motd\nhello\nEOF\n# one\n',
      "FROM x\nRUN <<'EOF' sh\nid\nEOF\n# one\n",
    ];
    // Act and assert
    expect([quoted, escaped, expanded].filter(reworded)).toEqual([]);
    expect([quoted, escaped, expanded].filter(whole)).toEqual([quoted, escaped, expanded]);
    expect(plain.filter(reworded)).toEqual(plain);
  });

  it('[DOC-016] a byte order mark past the first character makes the file one piece', () => {
    // Arrange: Go does not read U+FEFF as white space, where JavaScript does.
    const marked = 'FROM x\nRUN echo a\uFEFF<<A\nCOPY <<B /f\nA\n# one\nB\n';
    const first = '\uFEFF# one\nFROM x\n';
    // Act and assert
    expect(reworded(marked)).toBe(false);
    expect(whole(marked)).toBe(true);
    expect(reworded(first)).toBe(true);
  });
});

describe('[DOC-016] Dockerfile syntax directives outside the # form', () => {
  it('[DOC-016] a file whose first instruction is a // directive or a JSON object is one piece', () => {
    // Arrange: BuildKit also reads `// syntax=` lines at the top of the file and a file that is a JSON object, and a
    // comment line above them decides whether it finds them.
    const slashes = '# one\n// syntax=example/frontend\nFROM x\n';
    const json = '# one\n{"syntax": "example/frontend"}\n';
    const later = 'FROM x\n# one\nRUN a \\\n  // b\n';
    // Act and assert
    expect(whole(slashes)).toBe(true);
    expect(same(slashes, slashes.replace('# one\n', ''))).toBe(false);
    expect(whole(json)).toBe(true);
    expect(same(json, json.replace('# one\n', ''))).toBe(false);
    expect(reworded(later)).toBe(true);
  });
});
