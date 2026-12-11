/**
 * updateClass — the class of an update (D-215): code that runs (a package the image keeps), tools only (a direct
 * pin used only by the checks, the tests and the build), or build steps and images (GitHub's actions; the sorter
 * reads no container image: Dependabot proposes new digests of the base images in deploy/Dockerfile, and the
 * images the workflows name are updated by hand).
 *
 * Why: an update of code that runs needs more care than one of a tool: the published files that changed are read,
 *      and the tests of the files that import the package are run (D-215). The class is read from the lock file, so
 *      it cannot drift from what the image contains.
 * Spec: NFR-009, SEC-007
 * Invariants:
 *   - A package is code that runs when the lock file keeps any copy of it in a production install, in any folder:
 *     an entry whose key ends in `node_modules/<name>` for which tools/dependency-check/lockFileProduction.mjs
 *     `keptByProductionInstall` is true. That is what the image holds, because its build runs
 *     `npm prune --omit=dev` at the root (deploy/Dockerfile). The manifests do not decide.
 *   - The name is the whole part after the last `node_modules/`: `x-jose` and `@scope/jose` are not `jose`.
 *   - Every other direct pin is tools only; an action or an image is a build step.
 *   - SECURITY: a lock file that cannot be read, or that lists no packages, stops the command with an error; it is
 *     never read as «everything is tools only».
 *   - Reads package-lock.json; writes nothing.
 * Collaborators: tools/dependency-check/lockFileProduction.mjs, deploy/Dockerfile, ./sortGather.mjs, ./sortCli.mjs,
 *                tools/factory/updateFacts.mjs.
 * Tests: tools/dependency-update/test/updateClass.test.mjs
 */
import { fileURLToPath } from 'node:url';
import {
  keptByProductionInstall,
  LOCK_FILE,
  readLockPackages,
} from '../dependency-check/lockFileProduction.mjs';

/** The three classes with their plain headings, in the order a report lists them. */
export const CLASS_HEADINGS = {
  tools: 'Tools only',
  runs: 'Code that runs',
  build: 'Build steps and images',
};

const FOLDER = 'node_modules/';

/**
 * The packages of which a production install keeps at least one copy.
 * @param {URL} root - The repository's root folder.
 * @returns {Set<string>} The names of the packages that are code that runs.
 * @throws {Error} When the lock file cannot be read or lists no packages.
 */
export function runningPackages(root) {
  const lock = readLockPackages(fileURLToPath(root));
  if (Object.keys(lock).length === 0) throw new Error(`${LOCK_FILE} lists no packages`);
  const names = new Set();
  for (const [key, locked] of Object.entries(lock)) {
    const at = key.lastIndexOf(FOLDER);
    if (at < 0 || (at > 0 && key[at - 1] !== '/')) continue;
    if (keptByProductionInstall(locked)) names.add(key.slice(at + FOLDER.length));
  }
  return names;
}

/**
 * The class of one pin.
 * @param {{ name: string, kind: 'npm' | 'action' | 'image' }} pin - The pin.
 * @param {Set<string>} running - The packages that are code that runs (`runningPackages`).
 * @returns {'tools' | 'runs' | 'build'} The class.
 */
export function pinClass(pin, running) {
  if (pin.kind === 'action' || pin.kind === 'image') return 'build';
  return running.has(pin.name) ? 'runs' : 'tools';
}
