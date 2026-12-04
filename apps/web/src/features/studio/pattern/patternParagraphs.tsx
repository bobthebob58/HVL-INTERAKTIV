/**
 * patternParagraphs — a pattern's plain text («Når passar mønsteret?», «Døme») as paragraphs.
 *
 * Why: the content files write these texts as plain text with an empty line between paragraphs (PED-011); the
 *      pattern's page and the guidance beside the editor show them alike (PED-010, PED-012, D-202).
 * Spec: PED-010, PED-012
 * Invariants:
 *   - An empty line (also one with only spaces) starts a new paragraph; the text is shown as text, never as markup.
 * Collaborators: ../PatternDetailView.tsx, ../../activity/patternGuide/PatternGuidePanel.tsx.
 * Tests: apps/web/test/features/PatternDetailView.test.tsx, apps/web/test/features/PatternGuidePanel.test.tsx
 */

/**
 * A plain text in paragraphs.
 * @param text - The text, with an empty line between paragraphs.
 * @returns One `p` per paragraph.
 */
export const patternParagraphs = (text: string) =>
  text.split(/\n\s*\n/).map((part, index) => <p key={index}>{part}</p>);
