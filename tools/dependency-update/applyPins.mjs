/**
 * applyPins — what the repository pins (every manifest's direct dependencies, every workflow's actions) and the
 * writing of new pins for the apply command (D-215).
 *
 * Why: an update changes the exact version in every manifest that pins the package, and an action's commit and
 *      version comment in every workflow that uses it. Working out every new file before writing any keeps the
 *      command all or nothing.
 * Spec: NFR-009, SEC-007
 * Invariants:
 *   - A package's pins are its entries in `dependencies`, `devDependencies` and `optionalDependencies` of the root
 *     manifest and of each `apps/*` and `packages/*` manifest; `peerDependencies` and `overrides` are not changed.
 *   - SECURITY: only a plain exact version (`1.2.3`, ./versionSteps.mjs) is written, so the written manifest passes
 *     `npm run check:pins`.
 *   - A manifest is written as JSON with two spaces and a final line break, the form the committed files have.
 *   - An action is rewritten with withActionPin (./actionPins.mjs), which changes the commit and the version comment
 *     together and nothing else.
 *   - plannedWrites reads and computes only; writePlanned writes exactly the files it is given.
 * Collaborators: tools/dependency-check/checkPins.mjs (manifestPaths), ./actionPins.mjs, ./versionSteps.mjs, ./applyRequests.mjs,
 *                ./applyCli.mjs.
 * Tests: tools/dependency-update/test/applyPins.test.mjs
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { manifestPaths } from '../dependency-check/checkPins.mjs';
import { readActionPins, withActionPin } from './actionPins.mjs';
import { versionParts } from './versionSteps.mjs';

/** The manifest fields whose pins an update changes. */
export const PIN_FIELDS = ['dependencies', 'devDependencies', 'optionalDependencies'];

/**
 * Everything the repository pins.
 * @param {string} root - The repository's root folder (an absolute path).
 * @returns {{ packages: Map<string, { file: string, field: string, version: string }[]>,
 *   actions: Map<string, { action: string, commit: string, version: string, files: string[] }[]> }} Each package's
 *   pins by name, and each action's pins (one per commit) by name.
 */
export function readRepositoryPins(root) {
  const packages = new Map();
  for (const file of manifestPaths(root)) {
    const manifest = JSON.parse(readFileSync(join(root, file), 'utf8'));
    for (const field of PIN_FIELDS)
      for (const [name, version] of Object.entries(manifest[field] ?? {}))
        packages.set(name, [...(packages.get(name) ?? []), { file, field, version }]);
  }
  const actions = new Map();
  for (const pin of readActionPins(pathToFileURL(`${root.replace(/\/$/, '')}/`)))
    actions.set(pin.action, [...(actions.get(pin.action) ?? []), pin]);
  return { packages, actions };
}

/**
 * A manifest's text with every pin of one package set to a version.
 * @param {string} text - The manifest's text.
 * @param {string} name - The package's name.
 * @param {string} version - The exact version, `1.2.3`.
 * @returns {string} The new text: JSON with two spaces and a final line break.
 * @throws {Error} When the version is not plain.
 */
export function withPackagePin(text, name, version) {
  if (!versionParts(version)) throw new Error(`${name}: the version must be plain (1.2.3)`);
  const manifest = JSON.parse(text);
  for (const field of PIN_FIELDS)
    if (Object.hasOwn(manifest[field] ?? {}, name)) manifest[field][name] = version;
  return `${JSON.stringify(manifest, null, 2)}\n`;
}

/**
 * Every file the updates change, with its new text, worked out before anything is written.
 * @param {string} root - The repository's root folder.
 * @param {({ kind: 'package', name: string, to: string, pins: { file: string }[] } |
 *   { kind: 'action', name: string, to: string, commit: string, files: string[] })[]} updates - The checked
 *   updates (applyRequests.checkRequests).
 * @returns {{ file: string, text: string }[]} The changed files, in the order they were first touched.
 */
export function plannedWrites(root, updates) {
  const texts = new Map();
  const current = (file) => texts.get(file) ?? readFileSync(join(root, file), 'utf8');
  for (const update of updates) {
    if (update.kind === 'package')
      for (const file of new Set(update.pins.map((pin) => pin.file)))
        texts.set(file, withPackagePin(current(file), update.name, update.to));
    else
      for (const file of update.files)
        texts.set(
          file,
          withActionPin(current(file), update.name, { commit: update.commit, version: update.to }),
        );
  }
  return [...texts].flatMap(([file, text]) =>
    text === readFileSync(join(root, file), 'utf8') ? [] : [{ file, text }],
  );
}

/**
 * Writes the planned files.
 * @param {string} root - The repository's root folder.
 * @param {{ file: string, text: string }[]} writes - The files and their new text (plannedWrites).
 * @returns {void}
 */
export function writePlanned(root, writes) {
  for (const { file, text } of writes) writeFileSync(join(root, file), text);
}
