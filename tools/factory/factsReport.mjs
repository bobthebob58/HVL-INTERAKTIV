/**
 * factsReport — the weekly facts as Markdown (D-185), in three sections in a fixed order: «Needs a decision»,
 * «Watch», «All fine».
 *
 * Why: the owner reads the report first for what needs them (software-factory.md §2, NFR-009); the same text is the
 *      run's summary on GitHub and the file the AI's weekly run starts from.
 * Spec: NFR-009
 * Invariants:
 *   - The three sections always appear, in that order; an empty one says «Nothing.».
 *   - Each line is `- **<topic>:** <text>`, in the order the facts came.
 *   - It prints what the facts say and nothing else: counts, versions, dates and repository files, no person.
 * Collaborators: ./weeklyFacts.mjs, ./weeklyCli.mjs.
 * Tests: tools/factory/test/weeklyReport.test.mjs
 */

/** The sections, in the report's order. */
export const SECTIONS = [
  ['decide', 'Needs a decision'],
  ['watch', 'Watch'],
  ['fine', 'All fine'],
];

/**
 * Renders the facts.
 * @param {{ section: string, topic: string, text: string }[]} facts - The facts.
 * @param {string} date - The report's date, `YYYY-MM-DD`.
 * @returns {string} The Markdown, ending with a line break.
 */
export function renderReport(facts, date) {
  const lines = [`# Weekly facts, ${date}`, ''];
  for (const [section, heading] of SECTIONS) {
    const items = facts.filter((fact) => fact.section === section);
    lines.push(`## ${heading}`, '');
    lines.push(
      ...(items.length === 0 ? ['Nothing.'] : items.map((fact) => `- **${fact.topic}:** ${fact.text}`)),
      '',
    );
  }
  return lines.join('\n');
}
