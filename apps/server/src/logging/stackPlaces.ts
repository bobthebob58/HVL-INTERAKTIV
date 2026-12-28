/**
 * stackPlaces — takes the places in the program out of an error's stack, without the message that stands above them.
 *
 * Why: the text of a stack begins with the error's message, which can quote a file name an author chose, and a message
 *      can have several lines, also lines that look like places. Only the message itself, which is known, tells where
 *      it ends; a pattern alone cannot (D-229).
 * Spec: DATA-009, NFR-006
 * Invariants:
 *   - A stack that does not begin with the kind of error and exactly this message gives no places at all: what stands
 *     there instead can be an earlier message.
 *   - The same holds for a stack with any other line among its places.
 *   - However many places a stack has, all are kept.
 * Collaborators: ./errorSummary.ts (the only caller).
 * Tests: apps/server/test/logging/stackPlaces.test.ts, apps/server/test/logging/errorSummaryUnusual.test.ts,
 *   apps/server/test/logging/errorSummaryMessage.test.ts
 */

/** The kind of error at the start of a stack, e.g. `TypeError` or Node's `Error [ERR_STREAM_DESTROYED]`. */
const KIND = /^[\w.$-]+(?: \[\w+\])?/;
const PLACE = /^ {4}at \S/;
/**
 * Marks of a place in a package or in Node, in the engine itself or in code made of a text; and of one that awaits,
 * where nothing is raised.
 * WHY: `<anonymous>` stands for the file only when a line number or the end of the place follows it. In front of a file
 * it is a function without a name, which our code has too: `at <anonymous> (/app/save.ts:3:7)`.
 */
const FOREIGN_PLACE = /[\\/]node_modules[\\/]|[( ]node:|<anonymous>[:)]|\(eval at |^ {4}at async /;
const LINE_OF_A_FILE = /:\d+:\d+\)?$/;

/**
 * Gives the places a stack names.
 * @param stack - The error's `stack`, whatever it is.
 * @param message - The error's `message`, whatever it is.
 * @returns The lines `    at …`, the innermost place first; none when the message cannot be cut off with certainty.
 * @spec DATA-009
 */
export function placesIn(stack: unknown, message: unknown): string[] {
  if (typeof stack !== 'string' || typeof message !== 'string') return [];
  const kind = KIND.exec(stack)?.[0] ?? '';
  // WHY: an error without a message has its kind alone above the places, with or without the colon.
  const above = message === '' && !stack.startsWith(`${kind}: `) ? kind : `${kind}: ${message}`;
  if (!stack.startsWith(`${above}\n`)) return [];
  const places = stack.slice(above.length + 1).split('\n');
  // PRIVACY: a line that is no place is the rest of an earlier, longer message.
  return places.every((line) => PLACE.test(line)) ? places : [];
}

/**
 * Tells whether a place is a line of this repository's own code.
 * @param place - A line of `placesIn`.
 * @returns True for a line of a file outside every package and outside Node, in a function with or without a name.
 * @spec DATA-009
 */
export const isPlaceOfOurs = (place: string): boolean =>
  LINE_OF_A_FILE.test(place) && !FOREIGN_PLACE.test(place);
