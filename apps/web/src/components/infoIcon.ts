/**
 * infoIcon — the information icon that opens a notice or a note, as one text character.
 *
 * Why: a notice is never told apart by colour alone (UD-003): an icon and a title carry it. Every note in the web app
 *      shows the same character, so it is written once.
 * Spec: UD-003
 * Invariants:
 *   - The character carries the text variation selector (U+FE0E), so a phone draws it as text in the text colour,
 *     not as a coloured emoji.
 *   - It is decoration beside a title or a sentence: the element that shows it is `aria-hidden`.
 * Collaborators: ./FormativeUseNotice.tsx, ../features/canvasReturn/CanvasReturnLine.tsx,
 *   ../features/gradeSync/FormativeScoresNote.tsx, ../features/insight/InsightNotes.tsx,
 *   ../features/learningDesign/LearningDesignPrompt.tsx.
 * Tests: apps/web/test/features/canvasReturn.test.tsx, apps/web/test/features/LearningDesignPrompt.test.tsx,
 *   apps/web/test/features/gradeSync/GradeSyncPanel.test.tsx, apps/web/test/features/insight/InsightPanel.test.tsx
 */

/** The information icon shown before a notice's title or a note's text. */
export const INFO_ICON = 'ℹ︎';
