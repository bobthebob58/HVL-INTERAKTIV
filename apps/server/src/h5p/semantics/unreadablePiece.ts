/**
 * unreadablePiece — empties a piece of sub-content that the walk cannot enter.
 *
 * Why: a piece is stored as `{ library: "H5P.Name 1.2", params, subContentId, metadata }`, and the walk reads its
 *      `params` by that library's semantics. Without a name that can be read there are no semantics to read them
 *      by, so nothing in them can be fitted, cleaned or checked. H5P's editor writes no such piece with content;
 *      H5P's own server software sets one to nothing (`H5PContentValidator::validateLibrary`), and Lumi from
 *      version 11 refuses to save one whose `params` have content when it sits in a list of a field that is not
 *      optional (D-223).
 * Spec: SEC-008, H5P-002
 * Invariants:
 *   - A piece is unreadable when its `library` is anything but text that `readableLibraryName` reads: absent,
 *     `null`, empty, another type, a list that holds a name, a name without a version. A readable piece gets
 *     no fix from here.
 *   - An unreadable piece that is an item of a list stays in its place, so the items after it keep their
 *     positions: its `params` and its `metadata`, where the piece has them, become `{}` unless they are an empty
 *     object already (a missing one is not added), and its `library` key is removed (./semanticsConformance.ts removes every other key but a
 *     valid `subContentId`). An entry without a `library` key whose `params` and `metadata` are absent or
 *     empty objects gets no fix: that is what H5P's editor leaves when no type is chosen.
 *   - An unreadable piece under a key of an object is removed whole, as Lumi removes it on a save.
 *   - Nothing is changed here: the fixes are returned, and ./semanticsConformance.ts makes them with its own.
 * Collaborators: ./semanticsConformance.ts (calls it for every library value), ./paramsWalker.ts (the reading
 *   of a name, shared with the walk so the two never disagree).
 * Tests: apps/server/test/h5p/semantics/unreadablePiece.test.ts,
 *   apps/server/test/h5p/semantics/unreadablePieceRefusals.test.ts,
 *   apps/server/test/h5p/semantics/unreadablePieceShown.test.ts
 */
import type { ConformanceFix } from './fileValueConformance.js';
import { readableLibraryName } from './paramsWalker.js';

const isEmptyObject = (value: unknown): boolean =>
  typeof value === 'object' && value !== null && !Array.isArray(value) && Object.keys(value).length === 0;

/**
 * The fixes that empty a piece the walk cannot enter.
 * @param piece - The value of a library field.
 * @param container - The object or list that holds the piece.
 * @param key - The piece's key or index in its container.
 * @returns The fixes (none for an entry that is empty already), or undefined for a piece with a readable name.
 * @spec SEC-008
 */
export function unreadablePieceFixes(
  piece: Record<string, unknown>,
  container: Record<string, unknown> | unknown[],
  key: string | number,
): ConformanceFix[] | undefined {
  if (readableLibraryName(piece.library) !== undefined) return undefined;
  if (!Array.isArray(container)) return [{ remove: String(key), from: container }];
  const fixes: ConformanceFix[] = [];
  if ('library' in piece) fixes.push({ remove: 'library', from: piece });
  for (const part of ['params', 'metadata']) {
    if (part in piece && !isEmptyObject(piece[part])) fixes.push({ set: part, on: piece, to: {} });
  }
  return fixes;
}
