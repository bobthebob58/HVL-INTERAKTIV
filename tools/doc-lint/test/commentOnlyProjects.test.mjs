/**
 * Tests of the unit-test projects the comment-only proof tool names when it passes: a few unit tests read comments as
 * text, so a step still runs the unit tests of each package its change touched. The project of a file is the one its
 * package's vitest.config names; the tools' project is the root's, and the server's covers content/, which it loads.
 *
 * Spec: DOC-016
 */
import { readFileSync } from 'node:fs';
import { afterAll, describe, expect, it } from 'vitest';
import { main } from '../commentOnly.mjs';
import { unitTestProjects } from '../lib/testProjects.mjs';
import { commit, removeCommentOnlyRepos, repository, write } from './commentOnlyRepo.mjs';

afterAll(removeCommentOnlyRepos);

const REPO = new URL('../../../', import.meta.url);
const config = (name) =>
  `export default defineConfig({ test: { name: '${name}', include: ['test/**'] } });\n`;

/** A package's files: a config with its project's name, when it has one, and a source file with a comment. */
const FILES = {
  'apps/server/vitest.config.ts': config('server'),
  'apps/web/vitest.config.ts': config('web'),
  'packages/kit/vitest.config.ts': config('kit'),
  'apps/web/src/b.ts': '// The view.\nexport const B = 1;\n',
  'packages/kit/src/c.ts': '// The kit.\nexport const C = 1;\n',
  'packages/plain/src/d.ts': '// No tests.\nexport const D = 1;\n',
  'tools/x/e.mjs': '// The tool.\nexport const E = 1;\n',
  'content/f.yaml': '# The phases.\nphases: []\n',
  'docs/g.md': '# A guide\n',
};

/** The lines the command prints after a change that rewords the comment of each named file. */
function linesAfter(...paths) {
  const { root } = repository();
  Object.entries(FILES).forEach(([path, text]) => write(root, path, text));
  const base = commit(root);
  paths.forEach((path) => write(root, path, FILES[path].replace(/^(#|\/\/) /, '$1 Reworded: ')));
  commit(root);
  const lines = [];
  return { code: main(['--base', base], root, (line) => lines.push(line)), lines };
}

describe('[DOC-016] the unit tests of the changed packages', () => {
  it('[DOC-016] a passing change names the projects of its files, the server for content/ and the tools', () => {
    // Act
    const { code, lines } = linesAfter(
      'apps/web/src/b.ts',
      'packages/plain/src/d.ts',
      'tools/x/e.mjs',
      'content/f.yaml',
    );
    // Assert
    expect(code).toBe(0);
    expect(lines.at(-2)).toBe('✓ comment-only: 4 source files compared, 0 documents changed');
    expect(lines.at(-1)).toBe('Run the unit tests of: server, tools, web');
  });

  it('[DOC-016] a package without a vitest.config, or a document outside every package, names no project', () => {
    const { code, lines } = linesAfter('packages/plain/src/d.ts', 'docs/g.md');
    expect(code).toBe(0);
    expect(lines.some((line) => line.startsWith('Run the unit tests of'))).toBe(false);
  });

  it('[DOC-016] the project names are those this repository configures', () => {
    // Arrange
    const configs = ['apps/server', 'apps/web', 'packages/api-contract', 'packages/design-tokens'].concat(
      'packages/hvl-h5p-theme',
    );
    const files = configs.map((folder) => ({ path: `${folder}/vitest.config.ts`, id: folder }));
    const read = (ids) =>
      new Map(ids.map((id) => [id, readFileSync(new URL(`${id}/vitest.config.ts`, REPO))]));
    const paths = [...configs.map((folder) => `${folder}/src/a.ts`), 'tools/doc-lint/a.mjs'];
    // Act
    const projects = unitTestProjects(paths, files, read);
    const root = readFileSync(new URL('vitest.config.mjs', REPO), 'utf8');
    // Assert
    expect(projects).toEqual(['api-contract', 'design-tokens', 'hvl-h5p-theme', 'server', 'tools', 'web']);
    expect(root).toMatch(/name: 'tools',\s+include: \['tools\/\*\*\/\*\.test\.mjs'\]/);
  });
});
