/**
 * buildHistoryProcedures — finds the numbered procedure around a step, so that the step form can tell a procedure's
 * own step («the last step-2 restart» of a key rotation) from a build step.
 *
 * Why: a described procedure numbers its steps, and its text then names them by number; those steps are not the
 *      build's, and counting them would make the clean-up reword correct text (D-206). The numbering is either
 *      written in the sentence or a Markdown ordered list.
 * Spec: DOC-016
 * Invariants:
 *   - In a block (a paragraph, a list item, a table row or a whole comment), «(1)», «(2)» and on without a gap number
 *     a procedure; its length is the last of them.
 *   - A Markdown ordered list, items opened «1.» or «1)» after indentation or a comment's own line marker, numbers a
 *     procedure for the text of its items: an item runs on over indented lines and over lines that follow it without
 *     a blank line; a blank line keeps the list open for the next item, and a line that is neither ends it. Its length
 *     is the last number of «1», «2» and on without a gap.
 *   - Fewer than two numbered steps make no procedure (length 0). Whether a step of that length is the procedure's
 *     own, or a build step whose words say so, the caller decides.
 * Collaborators: ./buildHistorySteps.mjs (the only caller).
 * Tests: tools/doc-lint/test/buildHistoryProcedures.test.mjs, tools/doc-lint/test/buildHistorySteps.test.mjs,
 *   tools/doc-lint/test/buildHistoryExports.test.mjs
 */

const NUMBERED = /\((\d{1,2})\)/g;
const LINE_MARKER = /^[ \t]*(?:(?:\/\/+|\*+(?!\/)|#+|>+)[ \t]?)?/;
const LIST_ITEM = /^[ \t]*(\d{1,2})[.)][ \t]/;

/** The last of the numbers 1, 2 and on without a gap, or 0 when fewer than two are there. */
function consecutiveLength(numbers) {
  const present = new Set(numbers);
  let last = 0;
  while (present.has(last + 1)) last += 1;
  return last >= 2 ? last : 0;
}

/** The length of the Markdown ordered list whose item holds an offset, or 0 when no such list holds it. */
function listLength(text, index) {
  let [run, found, blank, offset] = [null, null, false, 0];
  for (const line of text.split('\n')) {
    const body = line.replace(LINE_MARKER, '');
    const item = LIST_ITEM.exec(body);
    if (item) {
      run ??= [];
      run.push(Number(item[1]));
      blank = false;
    } else if (!body.trim()) blank = run !== null;
    else if (run && (!blank || /^[ \t]{2,}/.test(body))) blank = false;
    else if (found) break;
    else run = null;
    if (run && index >= offset && index <= offset + line.length) found = run;
    offset += line.length + 1;
  }
  return found ? consecutiveLength(found) : 0;
}

/**
 * The length of the numbered procedure around an offset: the last step number of a procedure its block writes as
 * «(1)», «(2)», or of the Markdown ordered list whose item holds it.
 * @param {string} text - One source comment with its markers, or a whole Markdown document.
 * @param {number} index - The offset of the step.
 * @param {string} block - The block of text that holds the offset.
 * @returns {number} The procedure's last step number, or 0 when no procedure numbers two steps or more.
 */
export function procedureLength(text, index, block) {
  return Math.max(
    consecutiveLength([...block.matchAll(NUMBERED)].map((m) => Number(m[1]))),
    listLength(text, index),
  );
}
