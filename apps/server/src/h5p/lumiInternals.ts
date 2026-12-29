/**
 * lumiInternals — the Lumi classes we use that are not exported from the package index.
 *
 * Why: h5p-server does not export its SemanticsEnforcer (needed to sanitise list items, D-039), its
 *      PackageImporter or its PackageValidator (whose package reading is replaced, D-118), or its check of a file's
 *      first bytes (which ./libraries/lumiContentCheck.ts wraps). Loading them in one place keeps the deep paths
 *      visible and makes them load the same way under Node, tsx and Vitest.
 * Spec: SEC-008, SEC-005
 * Invariants:
 *   - Only this module loads Lumi's internal modules at run time; other files import types only from
 *     `build/src/types.js`, which compile away. A Lumi upgrade that moves these files fails here at startup.
 * Collaborators: ./semantics/lumiTextSanitizer.ts, ./libraries/checkedPackageReading.ts,
 *   ./libraries/lumiContentCheck.ts.
 * Tests: apps/server/test/h5p/upstream/semanticsEnforcerListGap.test.ts,
 *   apps/server/test/h5p/upstream/lumiPackageReading.test.ts, apps/server/test/h5p/upstream/lumiContentCheck.test.ts
 */
import { createRequire } from 'node:module';

// WHY: these modules are CommonJS with `exports.default`. Node and Vitest unwrap such a default
// differently on `import`; `require` returns the same object in both.
const load = createRequire(import.meta.url);

/** Lumi's semantics enforcer (sanitises text, removes libraries a field does not offer). */
export const SemanticsEnforcer = (
  load(
    '@lumieducation/h5p-server/build/src/SemanticsEnforcer.js',
  ) as typeof import('@lumieducation/h5p-server/build/src/SemanticsEnforcer.js')
).default;

/** Lumi's package importer; its static `extractPackage` is the one place where it unpacks a package. */
export const PackageImporter = (
  load(
    '@lumieducation/h5p-server/build/src/PackageImporter.js',
  ) as typeof import('@lumieducation/h5p-server/build/src/PackageImporter.js')
).default;

/** Lumi's package validator; its `validateFileSizes` is the one place where it lists a package's entries. */
export const PackageValidator = (
  load(
    '@lumieducation/h5p-server/build/src/PackageValidator.js',
  ) as typeof import('@lumieducation/h5p-server/build/src/PackageValidator.js')
).default;

/**
 * Lumi's check that a file's first bytes fit its name, as the module object its callers read at each call:
 * `validateContent` for an editor upload, `validateFileContent` for a file of a package.
 */
export const contentFileValidation = load(
  '@lumieducation/h5p-server/build/src/contentFileValidation.js',
) as Pick<
  typeof import('@lumieducation/h5p-server/build/src/contentFileValidation.js'),
  'validateContent' | 'validateFileContent'
>;
