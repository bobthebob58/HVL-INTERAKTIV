/**
 * monthlyPapers — two sections of the monthly health report read from the project's own papers (D-187): the privacy
 * risks still open in the DPIA, and the questions waiting on HVL and others in PROGRESS.md.
 *
 * Why: the owner forwards the monthly report to HVL; it shows what the data protection officer has to weigh and who
 *      owes an answer, from the same papers they read (NFR-009, docs/ops/software-factory.md §2).
 * Spec: NFR-009
 * Invariants:
 *   - A residual is a row `| R<n> |` in the DPIA's section 12, and it was added in the month when its row says
 *     `(added YYYY-MM-DD)` with that month.
 *   - A question is a row `| Q<n> |` in PROGRESS.md's «Open questions and blockers»; one whose text starts struck
 *     through (`~~`) is resolved and left out. Its «Owner» cell (who answers) is split at `,` and `/`; a part that
 *     starts with the word «with» points at other questions and is dropped whole; the rest is split at the word
 *     «and», read word by word, so «Sandra» stays one name (D-217). Each answerer left lists the question, so a
 *     question with two answerers is under both; «Owner», «The owner» and «Repository owner», in any case, are
 *     one, «Owner». The largest group comes first, and each lists its questions by number.
 *   - Only numbers and IDs are written, never a residual's or a question's text.
 * Collaborators: ./monthlyRun.mjs, docs/privacy/DPIA-INPUT.md, PROGRESS.md.
 * Tests: tools/factory/test/monthlySections.test.mjs, tools/factory/test/monthlyAnswerers.test.mjs
 */

/** The lines of a Markdown file from the heading that starts with `heading` to the next heading of its level. */
function sectionLines(text, heading) {
  const lines = text.split('\n');
  const start = lines.findIndex((line) => line.startsWith(heading));
  if (start === -1) return [];
  const level = /^#+ /.exec(heading)[0];
  const end = lines.findIndex((line, i) => i > start && line.startsWith(level));
  return lines.slice(start + 1, end === -1 ? undefined : end);
}

/** The cells of a table row, trimmed. */
const cells = (row) =>
  row
    .split('|')
    .slice(1, -1)
    .map((cell) => cell.trim());

/** One answerer's name as the report groups it: trimmed, and the owner under one name. */
function answerer(name) {
  const trimmed = name.trim();
  return /^(?:the |repository )?owner$/i.test(trimmed) ? 'Owner' : trimmed;
}

/**
 * The names in one part of a cell, split at the word «and». WHY: the part is read word by word, so «and» at the
 * start or the end of a part names no one, and the time is linear in the part's length.
 */
function namesIn(part) {
  const names = [[]];
  for (const word of part.split(/\s+/)) {
    if (word.toLowerCase() === 'and') names.push([]);
    else if (word !== '') names.at(-1).push(word);
  }
  return names.map((words) => words.join(' '));
}

/**
 * The answerers an «Owner» cell names. WHY: the «with» part is dropped before the split at «and», so the question
 * numbers in «with Q2 and Q17» never become answerers of their own.
 */
const answerers = (cell) =>
  cell
    .split(/[,/]/)
    .map((part) => part.trim())
    .filter((part) => !/^with\b/i.test(part))
    .flatMap(namesIn)
    .map(answerer)
    .filter(Boolean);

/**
 * The «Privacy risks» section.
 * @param {string} dpia - The text of docs/privacy/DPIA-INPUT.md.
 * @param {string} month - The month, `YYYY-MM`.
 * @returns {{ title: string, lines: string[] }} The section.
 */
export function residualSection(dpia, month) {
  const rows = sectionLines(dpia, '## 12.').filter((line) => /^\| R\d+ \|/.test(line));
  const added = rows.filter((row) => row.includes(`(added ${month}-`)).map((row) => cells(row)[0]);
  return {
    title: 'Privacy risks',
    lines: [
      `The DPIA lists ${rows.length} residual risks for the data protection officer (docs/privacy/DPIA-INPUT.md §12).`,
      added.length === 0 ? `None added in ${month}.` : `Added in ${month}: ${added.join(', ')}.`,
    ],
  };
}

/**
 * The «Waiting on HVL and others» section.
 * @param {string} progress - The text of PROGRESS.md.
 * @returns {{ title: string, lines: string[] }} The section.
 */
export function questionSection(progress) {
  const open = sectionLines(progress, '## Open questions and blockers')
    .filter((line) => /^\| Q\d+ \|/.test(line))
    .map(cells)
    .filter(([, question]) => !question.startsWith('~~'));
  const byWho = new Map();
  for (const [id, , who] of open) {
    for (const name of new Set(answerers(who))) {
      byWho.set(name, [...(byWho.get(name) ?? []), id]);
    }
  }
  const groups = [...byWho].sort((a, b) => b[1].length - a[1].length);
  const number = (id) => Number(id.slice(1));
  return {
    title: 'Waiting on HVL and others',
    lines: [
      `${open.length} open ${open.length === 1 ? 'question' : 'questions'} in PROGRESS.md. By who answers (a question ` +
        'with two answerers is under both):',
      ...groups.map(([who, ids]) => `${who}: ${ids.sort((a, b) => number(a) - number(b)).join(', ')}`),
    ],
  };
}
