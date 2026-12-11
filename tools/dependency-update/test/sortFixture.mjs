/**
 * sortFixture — a small repository in a temporary folder for the tests of the sorter and of the weekly section
 * «Updates waiting» (D-215).
 *
 * Why: these tests state which update waits for which pin. Read from the real repository, their answers would
 *      change with every monthly update, which moves the very pins they name; a repository of their own keeps the
 *      pins still.
 * Spec: NFR-009, SEC-007
 * Invariants:
 *   - The repository holds the real rule file, a root, a server and a web manifest, one package folder, one
 *     workflow with two actions and a lock file; nothing outside the temporary folder is written.
 *   - `eslint` and `lint-staged` are kept by a development install only; the other packages by a production one.
 * Collaborators: ../sortGather.mjs, ../sortCli.mjs, tools/factory/updateFacts.mjs (they read the folder).
 * Tests: this is test support; tools/dependency-update/test/sortGather.test.mjs, sortCli.test.mjs and
 *   tools/factory/test/updateFacts.test.mjs use it.
 */
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';

const RULES = readFileSync(new URL('../updateRules.json', import.meta.url), 'utf8');
const json = (value) => `${JSON.stringify(value, null, 2)}\n`;
const entry = (name, version, extra = {}) => ({
  version,
  resolved: `https://registry.npmjs.org/${name}/-/x-${version}.tgz`,
  integrity: `sha512-${name}${version}`,
  ...extra,
});
const SERVER = { '@fastify/busboy': '3.2.6', '@lumieducation/h5p-server': '10.0.4', ltijs: '7.0.7' };
const TOOLS = { eslint: '10.15.0', 'lint-staged': '17.6.2' };
const NEXT = { next: '16.4.6' };
const locked = (pins, extra) =>
  Object.entries(pins).map(([name, version]) => [`node_modules/${name}`, entry(name, version, extra)]);

/** The repository's files and their text: the pins the tests name. */
const FILES = {
  'package.json': json({ name: 'root', workspaces: ['apps/*', 'packages/*'], devDependencies: TOOLS }),
  'apps/server/package.json': json({ name: 'server', dependencies: { ...SERVER, ...NEXT } }),
  'apps/web/package.json': json({ name: 'web', dependencies: NEXT }),
  'packages/theme/package.json': json({ name: 'theme' }),
  '.github/workflows/ci.yml':
    'jobs:\n  a:\n    steps:\n' +
    `      - uses: actions/checkout@${'e'.repeat(40)} # v6.0.0\n` +
    `      - uses: actions/setup-node@${'a'.repeat(40)} # v7.1.0\n`,
  'package-lock.json': json({
    name: 'root',
    lockfileVersion: 3,
    packages: Object.fromEntries([
      ['', { name: 'root', workspaces: ['apps/*', 'packages/*'] }],
      ...locked({ ...SERVER, ...NEXT }),
      ...locked(TOOLS, { dev: true }),
    ]),
  }),
  'tools/dependency-update/updateRules.json': RULES,
};

/**
 * A small repository with fixed pins, in a temporary folder.
 * @returns {URL} Its root folder, as the root to pass to the sorter and the facts.
 */
export function sortRepository() {
  const root = mkdtempSync(join(tmpdir(), 'deps-sort-'));
  for (const [path, text] of Object.entries(FILES)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }
  process.once('exit', () => rmSync(root, { recursive: true, force: true }));
  return pathToFileURL(`${root}/`);
}
