/**
 * filesNamedIn — answers which of an activity's stored files its parameters name.
 *
 * Why: a save marks the files the activity no longer uses, and two later deletions must never take one it does use. If
 *      each asked in its own way, a file could be in use for one and unused for another. The question needs no content
 *      type: a stored file is named by a text that is exactly its name, wherever in the parameters the text stands. So
 *      the answer is right also when the author has changed the type.
 * Spec: H5P-004, H5P-006
 * Invariants:
 *   - Every text value counts, at any depth; the names of fields do not.
 *   - A text that happens to equal a file's name keeps that file. That is the safe side: nothing in use is deleted.
 * Collaborators: ./fileMarks.ts, ./removedFileDeletion.ts.
 * Tests: apps/server/test/h5p/storage/filesNamedIn.test.ts
 */

/**
 * Reads parameters once and answers for any number of file names.
 * @param params - The parameters (content.json) as they are stored.
 * @returns Whether the parameters name the stored file with this name.
 * @example
 * filesNamedIn({ media: { path: 'images/a.png' } })('images/a.png'); // true
 * @spec H5P-006
 */
export function filesNamedIn(params: unknown): (filename: string) => boolean {
  const texts = new Set<string>();
  // WHY: a list of what is left to read, not a function that calls itself, so no depth of nesting can stop it.
  const unread: unknown[] = [params];
  while (unread.length > 0) {
    const value = unread.pop();
    if (typeof value === 'string') texts.add(value);
    else if (typeof value === 'object' && value !== null)
      for (const inner of Object.values(value)) unread.push(inner);
  }
  return (filename) => texts.has(filename);
}
