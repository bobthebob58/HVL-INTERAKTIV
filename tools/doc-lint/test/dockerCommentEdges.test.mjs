/**
 * Tests of the Dockerfile and Prisma readers: parser directives in every spelling BuildKit reads, only in the block
 * at the top of the file, and the lines above them that decide whether BuildKit reads them, here-document bodies, the
 * escape directive, and Prisma's doc comments, which are prose unless they hold a generator's annotation.
 *
 * Spec: DOC-016
 */
import { describe, expect, it } from 'vitest';
import { codeTokensOf } from '../lib/sourceComments.mjs';

/** Whether two texts of one kind reduce to the same code. */
const same = (path, before, after) =>
  JSON.stringify(codeTokensOf(path, before)) === JSON.stringify(codeTokensOf(path, after));

describe('[DOC-016] Dockerfile', () => {
  it('[DOC-016] a parser directive in any case and with spaces around = is code', () => {
    // Arrange
    const pairs = [
      ['# syntax = docker/dockerfile:1.7\nFROM x\n', '# syntax = docker/dockerfile:1.4\nFROM x\n'],
      ['# SYNTAX=docker/dockerfile:1.7\nFROM x\n', 'FROM x\n'],
      ['# check = skip=all\nFROM x\n', 'FROM x\n'],
      ['# escape = `\nFROM x\nRUN a `\n  b\n', 'FROM x\nRUN a `\n  b\n'],
    ];
    // Act
    const passing = pairs.filter(([before, after]) => same('deploy/Dockerfile', before, after));
    // Assert
    expect(passing).toEqual([]);
  });

  it('[DOC-016] a comment or blank line put above, or taken from above, a parser directive changes the code', () => {
    // Arrange
    const pairs = [
      [
        '# syntax=docker/dockerfile:1\nFROM node:24\n',
        '# The image\n# syntax=docker/dockerfile:1\nFROM node:24\n',
      ],
      ['# check=error=true\nFROM node:24\n', '\n# check=error=true\nFROM node:24\n'],
      ['# The image\n# check=error=true\nFROM node:24\n', '# check=error=true\nFROM node:24\n'],
      ['#!/usr/bin/env docker\n# check=error=true\nFROM x\n', '# check=error=true\nFROM x\n'],
    ];
    // Act
    const passing = pairs.filter(([before, after]) => same('deploy/Dockerfile', before, after));
    const below = '# syntax=docker/dockerfile:1\n# The image.\nFROM x\n';
    // Assert
    expect(passing).toEqual([]);
    expect(same('deploy/Dockerfile', below, below.replace('The image.', 'The server image.'))).toBe(true);
  });

  it('[DOC-016] a line of a directive form below the top block is a plain comment that may change', () => {
    // Arrange
    const top = '# syntax=docker/dockerfile:1\n# check=skip=all\nFROM x\n';
    const lower = '# The image.\n# syntax=docker/dockerfile:1\nFROM x\n# escape=`\nRUN a\n';
    // Act and assert
    expect(same('deploy/Dockerfile', lower, lower.replace('dockerfile:1', 'dockerfile:2'))).toBe(true);
    expect(same('deploy/Dockerfile', lower, lower.replace('# escape=`\n', ''))).toBe(true);
    expect(codeTokensOf('deploy/Dockerfile', lower)).not.toEqual([lower]);
    expect(same('deploy/Dockerfile', top, top.replace('# check=skip=all\n', ''))).toBe(false);
    expect(same('deploy/Dockerfile', top, `# The image.\n${top}`)).toBe(false);
  });

  it('[DOC-016] the whole top block stays code, the lines after a key BuildKit does not know included', () => {
    // WHY: BuildKit ends the block at a key it does not know, but the keys it knows change between its versions.
    const text = '# foo=bar\n# syntax=a\nFROM node\n';
    expect(same('deploy/Dockerfile', text, text.replace('syntax=a', 'syntax=b'))).toBe(false);
  });

  it('[DOC-016] a first #! line is code, and BuildKit reads the directives below it', () => {
    // Arrange: BuildKit drops a byte order mark and a first #! line before it reads the syntax directive.
    const shebang = '#!/usr/bin/env -S docker build . --file\n# syntax=docker/dockerfile:1.7\nFROM x\n';
    const marked = '﻿#!/usr/bin/env docker-build\n# check=skip=all\nFROM x\n';
    // Act and assert
    expect(same('deploy/Dockerfile', shebang, shebang.replace('dockerfile:1.7', 'dockerfile:1.4'))).toBe(
      false,
    );
    expect(same('deploy/Dockerfile', marked, marked.replace('skip=all', 'error=true'))).toBe(false);
    expect(same('deploy/Dockerfile', 'FROM x\n', `#!/usr/bin/env docker-build\n${'FROM x\n'}`)).toBe(false);
    expect(codeTokensOf('deploy/Dockerfile', '#!/bin/docker\n# escape=`\nFROM x\n')).toHaveLength(1);
  });

  it('[DOC-016] a directive form is read as loosely as Go reads it: a carriage return, U+2028 or NEL', () => {
    // Arrange: Go's `.` matches \r and U+2028, its \s does not stop at them, and BuildKit trims NEL after #.
    const lines = ['# syntax = img \rx', '# syntax = img  x', '#\u0085syntax=img', '# syntax=', '#syntax\t='];
    // Act
    const passing = lines.filter((line) => same('deploy/Dockerfile', 'FROM x\n', `${line}\nFROM x\n`));
    // Assert
    expect(passing).toEqual([]);
    expect(codeTokensOf('deploy/Dockerfile', '#\u0085escape=`\nFROM x\n')).toHaveLength(1);
  });

  it('[DOC-016] a here-document opener split by a continued line is found in the joined instruction', () => {
    // Arrange: BuildKit joins `RUN cat <\` and `<EOF > /etc/motd` before it looks for `<<`.
    const split = 'FROM x\nRUN cat <\\\n<EOF > /etc/motd\n# one\nEOF\n';
    const commented = 'FROM x\nRUN cat <\\\n# a note\n\n<EOF > /etc/motd\n# one\nEOF\n';
    // Act and assert
    expect(same('deploy/Dockerfile', split, split.replace('# one', '# two'))).toBe(false);
    expect(same('deploy/Dockerfile', commented, commented.replace('# one', '# two'))).toBe(false);
    expect(same('deploy/Dockerfile', split, split.replace('# one\n', ''))).toBe(false);
  });

  it('[DOC-016] a here-document body is code with its whitespace; a file with an escape directive is one piece', () => {
    // Arrange
    const heredoc = 'FROM x\nCOPY <<EOF /etc/x.yaml\na:\n  b: 1\n# c\nEOF\n';
    const escaped = '# escape=`\n# The image.\nFROM x\n';
    // Act and assert
    expect(same('deploy/Dockerfile', heredoc, heredoc.replace('  b: 1', 'b: 1'))).toBe(false);
    expect(same('deploy/Dockerfile', heredoc, heredoc.replace('# c', '# d'))).toBe(false);
    expect(codeTokensOf('deploy/Dockerfile', escaped)).toEqual([escaped]);
  });

  it('[DOC-016] a comment line may be reworded or removed with the blank line beside it', () => {
    // Arrange
    const before = '# The image.\n\nFROM x\n# Install.\nRUN a \\\n  && b\n';
    // Act and assert
    expect(same('deploy/Dockerfile', before, before.replace('The image.', 'The server image.'))).toBe(true);
    expect(same('deploy/Dockerfile', before, 'FROM x\nRUN a \\\n  && b\n')).toBe(true);
    expect(same('deploy/Dockerfile', before, before.replace('  && b', '&& b'))).toBe(false);
  });
});

describe('[DOC-016] Prisma', () => {
  it('[DOC-016] a // comment and a /// doc comment may be reworded; a generator annotation is code', () => {
    // Arrange
    const schema = '/// A learner.\nmodel Learner {\n  key String @id // the pseudonym\n  // own line\n}\n';
    const annotated = '/// @zod.string.max(5)\n/// [Settings]\nmodel A {\n  id Int @id\n}\n';
    // Act and assert
    expect(same('a.prisma', schema, schema.replace('the pseudonym', 'the keyed pseudonym'))).toBe(true);
    expect(same('a.prisma', schema, schema.replace('  // own line\n', ''))).toBe(true);
    expect(same('a.prisma', schema, schema.replace('A learner.', 'A learner, by pseudonym.'))).toBe(true);
    expect(same('a.prisma', annotated, annotated.replace('max(5)', 'max(9)'))).toBe(false);
    expect(same('a.prisma', annotated, annotated.replace('[Settings]', '[Options]'))).toBe(false);
  });
});
