/**
 * pieceRegister — reads `piece-register.json`, the list of every piece the six containers offer and what HVL does
 * with each, and tells the fetch command which extra pieces a seed package carries (D-204).
 *
 * Why: the editor offers a piece only when the seed installs it (H5P-003). A piece the owner chooses to offer is
 *      added to its container's package here, by name, instead of to the package's example activity, which every
 *      accessibility test plays (D-204). The server test `apps/server/test/h5p/semantics/pieceRegister.test.ts`
 *      holds the statuses equal to the packages and to the refusal list.
 * Spec: H5P-002, H5P-003
 * Invariants:
 *   - Each container has a `version` (`major.minor`) and `pieces` whose statuses are `tested`, `untested`,
 *     `notInstalled` or `refused`.
 *   - A seed addition is written `Name major.minor` with a machine name of letters, digits and dots only, so it can
 *     name nothing but a library folder (`Name-major.minor`).
 *   - A register that breaks either rule stops the fetch before anything is packed.
 * Collaborators: ./piece-register.json, ./fetchLibraries.mjs, ./packContentTypes.mjs.
 * Tests: tools/h5p-libraries/test/pieceRegister.test.mjs
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const REGISTER_FILE = fileURLToPath(new URL('./piece-register.json', import.meta.url));
const STATUSES = new Set(['tested', 'untested', 'notInstalled', 'refused']);
/** A library written as H5P does in a `library` option: `H5P.Name 1.2`. */
export const LIBRARY_NAME = /^[A-Za-z][\w.]*[A-Za-z\d] \d+\.\d+$/;

const fail = (message) => {
  throw new Error(`piece register: ${message}`);
};

/**
 * Checks a parsed register.
 * @param {unknown} register - The parsed JSON.
 * @returns {{ containers: Record<string, { version: string, seedAdditions?: string[], pieces: Record<string, string> }> }}
 *   The same register.
 * @throws {Error} Naming the first entry that breaks a rule.
 */
export function checkedPieceRegister(register) {
  const containers = register?.containers;
  if (!containers || typeof containers !== 'object') fail('has no containers');
  for (const [name, container] of Object.entries(containers)) {
    if (!/^\d+\.\d+$/.test(container?.version ?? '')) fail(`${name} has no version`);
    for (const [piece, status] of Object.entries(container.pieces ?? {}))
      if (!STATUSES.has(status)) fail(`${name}: ${piece} has the unknown status «${status}»`);
    for (const addition of container.seedAdditions ?? [])
      if (typeof addition !== 'string' || !LIBRARY_NAME.test(addition))
        fail(`${name}: «${addition}» is not a library name`);
  }
  return register;
}

/**
 * Reads and checks the register.
 * @param {string} [file] - The register file; `piece-register.json` beside this module by default.
 * @returns {ReturnType<typeof checkedPieceRegister>} The register.
 */
export function readPieceRegister(file = REGISTER_FILE) {
  return checkedPieceRegister(JSON.parse(readFileSync(file, 'utf8')));
}

/**
 * The extra pieces a container's seed package carries.
 * @param {ReturnType<typeof checkedPieceRegister>} register - The register.
 * @param {string} machineName - The package example's main library, e.g. `H5P.Column`.
 * @returns {string[]} Libraries as `Name major.minor`; none for a type the register does not list.
 */
export function seedAdditionsFor(register, machineName) {
  return [
    ...(Object.hasOwn(register.containers, machineName)
      ? (register.containers[machineName].seedAdditions ?? [])
      : []),
  ];
}
