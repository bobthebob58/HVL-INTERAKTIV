/**
 * applyFixture — a small repository in a temporary folder and fake sources and runners for the apply command's
 * tests (D-215).
 *
 * Why: several test files drive the whole command; one fixture keeps their repository, lock files and registry
 *      answers the same, so a test changes only what it is about.
 * Spec: NFR-009, SEC-007
 * Invariants:
 *   - The repository holds the real rule file, a server manifest, a root manifest with one development package, one
 *     workflow and a lock file; nothing outside the temporary folder is written.
 *   - The fake runners record every call; the fake sources record every question they are asked.
 * Collaborators: ../applyCli.mjs (main), the apply test files beside it.
 * Tests: this is test support; tools/dependency-update/test/applyCli.test.mjs and the other apply tests use it.
 */
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

const RULES = readFileSync(new URL('../updateRules.json', import.meta.url), 'utf8');
/** The commit the workflow pins, and the one the new tag names. */
export const [OLD, NEW] = ['b'.repeat(40), 'c'.repeat(40)];
const json = (value) => `${JSON.stringify(value, null, 2)}\n`;

/**
 * A lock-file entry.
 * @param {string} name - The package's name.
 * @param {string} version - Its version.
 * @param {object} [extra] - More fields, such as `dev: true`.
 * @returns {object} The entry.
 */
export const entry = (name, version, extra = {}) => ({
  version,
  resolved: `https://registry.npmjs.org/${name}/-/x-${version}.tgz`,
  integrity: `sha512-${name}${version}`,
  ...extra,
});

/**
 * A lock file's text.
 * @param {string} busboy - The version of @fastify/busboy.
 * @param {Record<string, object>} [extra] - More entries by path.
 * @returns {string} The text.
 */
export const lock = (busboy, extra = {}) =>
  json({
    name: 'root',
    lockfileVersion: 3,
    packages: {
      '': { name: 'root', workspaces: ['apps/*'] },
      'node_modules/@fastify/busboy': entry('@fastify/busboy', busboy),
      'node_modules/zod': entry('zod', '4.1.0'),
      'node_modules/prettier': entry('prettier', '3.6.0', { dev: true }),
      ...extra,
    },
  });

/** The repository's files and their text. */
export const FILES = {
  'package.json': json({ name: 'root', devDependencies: { prettier: '3.6.0' } }),
  'apps/server/package.json': json({
    name: 'server',
    dependencies: { '@fastify/busboy': '3.2.6', ltijs: '7.0.7', zod: '4.1.0' },
  }),
  'apps/server/src/upload.ts': "import busboy from '@fastify/busboy';\n",
  'apps/server/test/upload.test.ts': "import busboy from '@fastify/busboy';\n",
  '.github/workflows/ci.yml': `jobs:\n  a:\n    steps:\n      - uses: actions/setup-node@${OLD} # v7.1.0\n`,
  'package-lock.json': lock('3.2.6'),
  'tools/dependency-update/updateRules.json': RULES,
};

/** The lock file npm writes after the update of @fastify/busboy. */
export const NEW_LOCK = lock('3.2.7', {
  'node_modules/streamsearch': entry('streamsearch', '1.1.1'),
  'node_modules/zod': entry('zod', '4.1.0', { integrity: 'sha512-changed' }),
});

/**
 * A small repository, with the real rule file, in a temporary folder.
 * @returns {string} Its root folder.
 */
export function fakeRepository() {
  const root = mkdtempSync(join(tmpdir(), 'apply-cli-'));
  for (const [file, text] of Object.entries(FILES)) {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), text);
  }
  return root;
}

/** When each release came out, by package. */
export const TIMES = {
  '@fastify/busboy': { '3.2.6': '2026-01-01T00:00:00Z', '3.2.7': '2026-12-01T00:00:00Z' },
  zod: { '4.1.0': '2026-01-01T00:00:00Z', '4.2.0': '2026-11-01T00:00:00Z' },
  streamsearch: { '1.1.1': '2026-12-08T00:00:00Z' },
  prettier: { '3.6.0': '2026-01-01T00:00:00Z', '3.6.2': '2026-11-01T00:00:00Z' },
};

/**
 * Fake sources, fake runners and a record of every call, every question and every line printed.
 * @param {string} root - The repository's root folder.
 * @param {{ failing?: string, newLock?: string, output?: string | Error, sources?: object, now?: () => Date }}
 *   [options] - The step that fails, the lock file npm writes, what `npm diff` gives, sources to replace and the
 *   clock.
 * @returns {{ calls: string[][], asked: string[], out: string[], err: string[], seams: object }} The records and the
 *   seams to hand to main.
 */
export function fakeSeams(root, { failing, newLock = NEW_LOCK, output, sources = {}, now } = {}) {
  const [calls, asked, out, err] = [[], [], [], []];
  const runStep = async (program, args) => {
    calls.push([program, ...args]);
    if (args[0] === 'install') writeFileSync(join(root, 'package-lock.json'), newLock);
    return failing !== undefined && [args[0], args[1]].includes(failing) ? 1 : 0;
  };
  const runOutput = async (program, args) => {
    calls.push([program, ...args]);
    if (output instanceof Error) throw output;
    return output ?? 'dist/main.js\nREADME.md\n';
  };
  const fake = {
    npmTimes: async (name) => ({
      latest: Object.keys(TIMES[name] ?? {}).at(-1),
      time: TIMES[name],
      versions: Object.keys(TIMES[name] ?? {}),
    }),
    releaseTime: async () => '2026-11-20T00:00:00Z',
    gitTagCommits: async () => new Map([['v7.2.0', NEW]]),
    openPulls: async () => [],
    pullFiles: async () => [],
    ...sources,
  };
  const recorded = Object.fromEntries(
    Object.entries(fake).map(([name, read]) => [name, (...args) => (asked.push(name), read(...args))]),
  );
  const [print, warn] = [(line) => out.push(line), (line) => err.push(line)];
  const clock = now ?? (() => new Date('2026-12-11T09:00:00Z'));
  return {
    calls,
    asked,
    out,
    err,
    seams: { root, sources: recorded, runStep, runOutput, print, warn, now: clock },
  };
}

/**
 * The repository's files as they are now.
 * @param {string} root - The repository's root folder.
 * @returns {Record<string, string>} Text by file.
 */
export const readFiles = (root) =>
  Object.fromEntries(Object.keys(FILES).map((file) => [file, readFileSync(join(root, file), 'utf8')]));
