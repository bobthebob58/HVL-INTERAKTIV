/**
 * missingPackageLibraries — reads which libraries an administrator's package lacks out of the error Lumi throws.
 *
 * Why: Lumi refuses a package whose libraries need one that is neither in the package nor installed, before it
 *      installs anything. Its error says only that the package is not valid and keeps each missing library in an error
 *      of its own inside it, so without this file an administrator would not be told which ones are missing (D-232).
 * Spec: SEC-005, PROD-012, DATA-009
 * Invariants:
 *   - Each library is named once, by name, major and minor version, and a long list is cut, as in the refusal of an
 *     author's package (../h5p/libraries/packageLibraryCheck.ts).
 *   - SECURITY: the names come from the uploaded file. `libraryLabel` cuts a long one and replaces every character no
 *     library name holds, so an answer shows them as text and nothing else.
 *   - PRIVACY: the names stand only in the new error's replacements, which the log never writes (D-229).
 *   - An error of any other kind, or one with a library that cannot be read, answers undefined: a list that leaves
 *     one out would mislead.
 * Collaborators: ./h5pErrorResponse.ts (the caller), ../h5p/libraries/packageLibraryCheck.ts (how libraries are named).
 * Tests: apps/server/test/http/missingPackageLibraries.test.ts,
 *   apps/server/test/http/packageImportMissingLibraries.int.test.ts
 */
import { AggregateH5pError, type H5pError } from '@lumieducation/h5p-server';
import { libraryLabel, librariesMissing } from '../h5p/libraries/packageLibraryCheck.js';

// UPSTREAM: https://github.com/Lumieducation/H5P-Nodejs-library/blob/v11.0.40/packages/h5p-server/src/PackageValidator.ts
// (libraryDependenciesMustBeSatisfied) adds one `missing-required-library` for each missing library.
/** A library as Lumi writes it in this error: `H5P.Name-1.2`; the name itself may hold a hyphen. */
const NAME_AND_VERSION = /^(.+)-(\d+)\.(\d+)$/;

function labelOf(error: H5pError): string | undefined {
  if (error.errorId !== 'missing-required-library') return undefined;
  const [, machineName, major, minor] = NAME_AND_VERSION.exec(String(error.replacements.library)) ?? [];
  if (machineName === undefined) return undefined;
  return libraryLabel({ machineName, majorVersion: Number(major), minorVersion: Number(minor) });
}

/**
 * Turns Lumi's refusal of a package that lacks libraries into one that names them.
 * @param error - Anything a route threw.
 * @returns H5pError `hvl:package-libraries-missing` (400) with the libraries as one text; undefined for any other
 *   error.
 * @spec SEC-005
 */
export function missingPackageLibraries(error: unknown): H5pError | undefined {
  if (!(error instanceof AggregateH5pError) || error.errorId !== 'package-validation-failed')
    return undefined;
  const labels = error.getErrors().map(labelOf);
  if (labels.length === 0 || !labels.every((label) => label !== undefined)) return undefined;
  return librariesMissing(labels);
}
