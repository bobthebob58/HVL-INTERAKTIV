/**
 * Tests of where a comment that steers a tool counts as code: a line-scoped directive keeps its own line and the
 * lines down to the next code line, even when its words also name a marker kept whole, except a trailing one that
 * acts on its own line, which keeps that line only; a comment that only mentions a directive keyword is code on that
 * line only, and the markers a tool reads anywhere in a comment are found anywhere.
 *
 * Spec: DOC-016
 */
import { describe, expect, it } from 'vitest';
import { codeTokensOf } from '../lib/sourceComments.mjs';

// WHY: Vitest picks a test's environment from this marker wherever it stands in the file, strings included, so the
// samples build it from two parts and this file keeps running in Node.
const ENVIRONMENT = '@vitest' + '-environment';

/** Whether two texts of one kind reduce to the same code. */
const same = (path, before, after) =>
  JSON.stringify(codeTokensOf(path, before)) === JSON.stringify(codeTokensOf(path, after));

describe('[DOC-016] a line-scoped directive keeps its place', () => {
  it('[DOC-016] a blank line or a comment put between a script directive and its code line changes the code', () => {
    // Arrange
    const pairs = [
      ["// @ts-expect-error the old library\nimport old from 'old';\n", '\n'],
      ['// eslint-disable-next-line no-console\nconsole.log(1);\n', '// it prints\n'],
      ['/* c8 ignore next */\nif (a) b();\n', '\n'],
      ['// prettier-ignore\nconst m = [1,0,\n  0,1];\n', '// a matrix\n'],
    ];
    // Act
    const passing = pairs.filter(([text, inserted]) => {
      const at = text.indexOf('\n') + 1;
      return same('src/a.ts', text, text.slice(0, at) + inserted + text.slice(at));
    });
    // Assert
    expect(passing).toEqual([]);
  });

  it('[DOC-016] eslint-disable-line moved from a code line to a line of its own changes the code', () => {
    const before = 'console.log(1); // eslint-disable-line no-console\nfoo();\n';
    const after = '// eslint-disable-line no-console\nconsole.log(1);\nfoo();\n';
    expect(same('src/a.ts', before, after)).toBe(false);
  });

  it('[DOC-016] CSS and shell directives keep the lines down to their code line', () => {
    const css = '/* stylelint-disable-next-line declaration-no-important */\n.a { color: red !important; }\n';
    const shell = '# shellcheck disable=SC2086\necho $x\n';
    expect(same('a.css', css, css.replace('*/\n', '*/\n/* why */\n'))).toBe(false);
    expect(same('a.sh', shell, shell.replace('SC2086\n', 'SC2086\n\n'))).toBe(false);
  });

  it('[DOC-016] a CSS comment over two lines put before a trailing directive moves it off its line', () => {
    const before = '.a { color: red; } /* stylelint-disable-line color-named */\n';
    const after = '.a { color: red; } /* a\n note */ /* stylelint-disable-line color-named */\n';
    expect(same('a.css', before, after)).toBe(false);
    expect(same('a.css', after, before)).toBe(false);
  });

  it('[DOC-016] a trailing directive for its own line reaches only that line: the prose below it may change', () => {
    // Arrange
    const samples = [
      ['src/a.ts', 'f([1, 2]); // prettier-ignore\n// Act\ng();\n'],
      ['src/a.ts', 'f(); // eslint-disable-line no-console\n// Act\ng();\n'],
      [
        'a.css',
        '.a { color: red; } /* stylelint-disable-line color-named */\n/* Act */\n.b { color: blue; }\n',
      ],
    ];
    // Act
    const failing = samples.filter(([path, text]) => !same(path, text, text.replace('Act', 'Act on it')));
    // Assert
    expect(failing).toEqual([]);
  });

  it('[DOC-016] code moved onto or off the line of a trailing directive for its own line changes the code', () => {
    const before = 'f(a /* x\n */); // eslint-disable-line no-undef\n';
    expect(same('src/a.ts', before, 'f(a /* x */); // eslint-disable-line no-undef\n')).toBe(false);
    expect(same('src/a.ts', before, before.replace('x\n', 'y\n'))).toBe(true);
  });

  it('[DOC-016] a line-scoped directive that also names a kept-whole marker still keeps its place', () => {
    // Arrange: ESLint and TypeScript act on the next code line whatever else the comment says
    const eslint = '// eslint-disable-next-line no-console -- see webpackPrefetch: true\n';
    const licence = '/** @license MIT\n * @ts-expect-error the old library */\n';
    const pairs = [
      [`${eslint}console.log(1);\n`, `${eslint}// A note.\nconsole.log(1);\n`],
      [`${eslint}console.log(1);\n`, `${eslint}\nconsole.log(1);\n`],
      [`${licence}import old from 'old';\n`, `${licence}/* A note. */\nimport old from 'old';\n`],
    ];
    // Act
    const passing = pairs.filter(([before, after]) => same('src/a.ts', before, after));
    // Assert
    expect(passing).toEqual([]);
  });

  it('[DOC-016] a prose comment before a line-scoped directive may be reworded', () => {
    const before = '// The old library.\n// @ts-expect-error no types\nimport old from "old";\n';
    expect(same('src/a.ts', before, before.replace('The old library.', 'A library without types.'))).toBe(
      true,
    );
  });
});

describe('[DOC-016] a comment that only mentions a directive keyword', () => {
  const header = [
    '/**',
    ' * vitest.config — test settings for the web app.',
    ' *',
    ` * Why: a test file picks jsdom with a \`${ENVIRONMENT} jsdom\` docblock.`,
    ' * Spec: DOC-016',
    ' */',
    'export default {};',
    '',
  ].join('\n');

  it('[DOC-016] the prose around the keyword may be reworded; the line with the keyword is code', () => {
    expect(same('vitest.config.ts', header, header.replace('test settings for', 'the settings of'))).toBe(
      true,
    );
    expect(same('vitest.config.ts', header, header.replace('jsdom` docblock', 'node` docblock'))).toBe(false);
  });

  it('[DOC-016] a comment a bundler keeps whole stays whole', () => {
    const notice = '/*! The bundle notice.\n * Kept by minifiers. */\nexport const a = 1;\n';
    expect(same('src/a.js', notice, notice.replace('Kept by', 'Kept whole by'))).toBe(false);
  });
});

describe('[DOC-016] markers a tool reads anywhere', () => {
  it('[DOC-016] a JSX pragma anywhere in a block comment is code', () => {
    const before = '/** The view, compiled with @jsx h for preact. */\nexport const V = 1;\n';
    expect(same('src/v.jsx', before, before.replace('@jsx h', '@jsx React.createElement'))).toBe(false);
  });

  it('[DOC-016] an import note of webpack is code as a whole: webpack runs the comment as an object', () => {
    const before = "import(/* webpackChunkName:\n  'editor' */ './editor.js');\n";
    expect(same('src/a.js', before, before.replace("'editor'", "'viewer'"))).toBe(false);
    expect(same('src/a.js', before, before.replace(':\n', ': a note\n'))).toBe(false);
  });

  it('[DOC-016] source map comments and shellcheck source-path and external-sources are code', () => {
    // Arrange
    const map = 'export const a = 1;\n//# sourceMappingURL=a.js.map\n';
    const url = 'export const a = 1;\n//# sourceURL=a.js\n';
    const shell = '# shellcheck source-path=SCRIPTDIR\n# shellcheck external-sources=true\n. ./lib.sh\n';
    // Act and assert
    expect(same('src/a.js', map, map.replace('a.js.map', 'b.js.map'))).toBe(false);
    expect(same('src/a.js', url, url.replace('a.js', 'b.js'))).toBe(false);
    expect(same('a.sh', shell, shell.replace('SCRIPTDIR', 'lib'))).toBe(false);
    expect(same('a.sh', shell, shell.replace('=true', '=false'))).toBe(false);
  });
});
