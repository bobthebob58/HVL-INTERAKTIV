/**
 * checkPins — fails when any package.json in the workspace uses a version range instead of an exact pin.
 *
 * Why: a range such as `^10.0.4` lets `npm install` pick up a new release nobody reviewed. For an H5P
 *      engine with a known unpatched CVE (D-003) every version change must be a deliberate commit.
 * Spec: SEC-007
 * Invariants:
 *   - Checks dependencies, devDependencies, optionalDependencies, peerDependencies and overrides,
 *     including overrides scoped to a parent package (every nested leaf must be exact).
 *   - Accepts only exact semver (`1.2.3`, `1.2.3-rc.1`); `^`, `~`, `*`, `x`, `>=`, tags and URLs fail.
 *   - A root override for a package that a manifest also names must be the same version: the installed version
 *     is the override's, so a manifest that differs names a version nobody runs (D-221). This holds for each way
 *     npm lets an override name the package itself: `"name"`, `"name@range"` when the range begins in the pin's
 *     major version, `"name": { ".": … }`, and any of these inside an entry keyed by the workspace's own name,
 *     which, when it applies to the pin, counts for that workspace in place of the general entry.
 * Collaborators: root package.json, apps/* and packages/* package.json files; CI (`npm run check:pins`).
 * Tests: tools/dependency-check/test/checkPins.test.mjs
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const FIELDS = ['dependencies', 'devDependencies', 'optionalDependencies', 'peerDependencies', 'overrides'];
const EXACT = /^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/;

/**
 * Lists every workspace manifest: the root package.json and one per app or package.
 * @param {string} root - Absolute repository root.
 * @returns {string[]} Repository-relative paths of existing package.json files.
 */
export function manifestPaths(root) {
  const nested = ['apps', 'packages'].flatMap((dir) =>
    existsSync(join(root, dir))
      ? readdirSync(join(root, dir)).map((child) => `${dir}/${child}/package.json`)
      : [],
  );
  return ['package.json', ...nested].filter((f) => existsSync(join(root, f)));
}

/**
 * Finds version specifiers that are not exact pins.
 * @param {string} file - Manifest path, used in messages.
 * @param {object} manifest - Parsed package.json.
 * @returns {string[]} One message per loose specifier.
 */
export function loosePins(file, manifest) {
  // WHY: npm overrides may be scoped to one parent, e.g. {"h5p-express": {"express": "4.22.3"}}; every leaf counts.
  const leaves = (path, spec) =>
    spec !== null && typeof spec === 'object' && path.startsWith('overrides.')
      ? Object.entries(spec).flatMap(([name, inner]) => leaves(`${path}.${name}`, inner))
      : [[path, spec]];
  return FIELDS.flatMap((field) =>
    Object.entries(manifest[field] ?? {})
      .flatMap(([name, spec]) => leaves(`${field}.${name}`, spec))
      .filter(([, spec]) => typeof spec !== 'string' || !EXACT.test(spec))
      .map(([path, spec]) => `${file}: ${path} is "${JSON.stringify(spec)}"; pin an exact version`),
  );
}

/**
 * Lists the versions an `overrides` object sets for packages themselves, not for one parent's copy.
 * @param {object | undefined} overrides - A package.json `overrides` object, or one entry's inner object.
 * @param {string} path - Where the object is, used in messages.
 * @returns {{ name: string, range: string, version: string, path: string }[]} One entry per package the object
 *   pins; `range` is what follows the name in the key, empty when the key is the name alone.
 */
function ownVersions(overrides, path) {
  return Object.entries(overrides ?? {}).flatMap(([key, spec]) => {
    // WHY: npm reads "name@range" as the same package, and "." inside an object as the package itself; an object's
    //      other keys change only the copies under that parent.
    const version = typeof spec === 'string' ? spec : spec?.['.'];
    const at = key.lastIndexOf('@') > 0 ? key.lastIndexOf('@') : key.length;
    // WHY: a version that is not exact is `loosePins`'s to refuse; one message per fault.
    return typeof version === 'string' && EXACT.test(version)
      ? [{ name: key.slice(0, at), range: key.slice(at + 1), version, path: `${path}.${key}` }]
      : [];
  });
}

/**
 * Finds root overrides that differ from the version a manifest names for the same package.
 * @param {{ file: string, manifest: object }[]} manifests - Every workspace manifest; the root is `package.json`.
 * @returns {string[]} One message per manifest entry that differs from the override.
 */
export function overridesApartFromPins(manifests) {
  const overrides = manifests.find(({ file }) => file === 'package.json')?.manifest.overrides ?? {};
  return manifests.flatMap(({ file, manifest }) => {
    const inner = typeof overrides[manifest.name] === 'object' ? overrides[manifest.name] : undefined;
    const own = ownVersions(inner, `overrides.${manifest.name}`);
    const general = ownVersions(overrides, 'overrides');
    // WHY: npm applies an entry with a range only to a version inside the range. Ranges are not worked out here:
    //      an entry counts when its range begins in the pin's major version (`6`, `^6.0.0`, `~6.4`, `6.x`).
    const applies = (pin) => (one) => one.range === '' || /\d+/.exec(one.range)?.[0] === pin.split('.')[0];
    // WHY: npm takes the entry under the workspace's own name before the general one for the same package. A pin
    //      that is no string is `loosePins`'s to refuse.
    const entriesFor = (name, pin) =>
      [own, general]
        .map((list) => list.filter((one) => one.name === name).filter(applies(pin)))
        .find((list) => list.length > 0) ?? [];
    return ['dependencies', 'devDependencies', 'optionalDependencies'].flatMap((field) =>
      Object.entries(manifest[field] ?? {})
        .filter(([, pin]) => typeof pin === 'string')
        .flatMap(([name, pin]) => entriesFor(name, pin).filter(({ version }) => version !== pin))
        .map(
          ({ name, version, path }) =>
            `${file}: ${field}.${name} is "${manifest[field][name]}" but package.json ${path} is "${version}"; ` +
            `the installed version is the override's: change both together`,
        ),
    );
  });
}

/**
 * Lists everything the check refuses in a set of manifests.
 * @param {{ file: string, manifest: object }[]} manifests - Every workspace manifest; the root is `package.json`.
 * @returns {string[]} The loose pins, then the overrides that differ from a manifest's pin.
 */
export function pinProblems(manifests) {
  return [
    ...manifests.flatMap(({ file, manifest }) => loosePins(file, manifest)),
    ...overridesApartFromPins(manifests),
  ];
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = fileURLToPath(new URL('../../', import.meta.url));
  const files = manifestPaths(root);
  const problems = pinProblems(
    files.map((file) => ({ file, manifest: JSON.parse(readFileSync(join(root, file), 'utf8')) })),
  );
  for (const p of problems) console.error(`✗ ${p}`);
  if (problems.length > 0) process.exit(1);
  console.log(`✓ check:pins: ${files.length} manifests, every version is pinned exactly.`);
}
