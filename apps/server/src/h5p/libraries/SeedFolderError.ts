/**
 * SeedFolderError — says why a folder of seed packages cannot be installed as it is.
 *
 * Why: the seed command refuses a bad folder before the first install, from more than one check, and the operator who
 *      runs it needs to read which file is wrong. The message names it.
 * Spec: H5P-003
 * Invariants:
 *   - Thrown only before the first install, so nothing has changed when it reaches the caller.
 * Collaborators: ./seedLibraries.ts, ./seedOrder.ts, ./seedCli.ts (prints the message).
 * Tests: apps/server/test/h5p/libraries/seedOrder.test.ts, apps/server/test/h5p/libraries/seedLibraries.int.test.ts
 */

/**
 * Thrown when the package folder and SHA256SUMS disagree, when a package cannot be read, or when no order of the
 * packages gives each one the libraries it needs.
 */
export class SeedFolderError extends Error {
  /**
   * @param problem - What is wrong, naming the file.
   */
  constructor(problem: string) {
    super(problem);
    this.name = 'SeedFolderError';
  }
}
