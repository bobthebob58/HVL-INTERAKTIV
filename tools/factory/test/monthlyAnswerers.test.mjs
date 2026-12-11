/**
 * Tests how the monthly health report reads the «Owner» cell of the question table in PROGRESS.md: who counts as
 * an answerer, and what in the cell names no one (D-217).
 *
 * Spec: NFR-009
 */
import { describe, expect, it } from 'vitest';
import { questionSection } from '../monthlyPapers.mjs';

describe('[NFR-009] who answers an open question', () => {
  /** The «Owner» column (who answers) of a question table, one row per cell, as PROGRESS.md writes it. */
  const table = (...who) =>
    [
      '## Open questions and blockers',
      '| # | Question | Owner | Blocks |',
      '|---|---|---|---|',
      ...who.map((cell, i) => `| Q${i + 1} | Question ${i + 1} | ${cell} | — |`),
    ].join('\n');

  it('[NFR-009] reads «Owner», «The owner» and «Repository owner» in any case as one answerer', () => {
    // Act
    const section = questionSection(table('Owner', 'The owner', 'REPOSITORY OWNER', 'the Owner'));
    // Assert
    expect(section.lines.slice(1)).toEqual(['Owner: Q1, Q2, Q3, Q4']);
  });

  it('[NFR-009] leaves out a part that starts with «with», and names no answerer from it', () => {
    // Act
    const section = questionSection(table("ALU and HVL's language advisers, with Q2 and Q17", 'ALU'));
    // Assert
    expect(section.lines.slice(1)).toEqual(['ALU: Q1, Q2', "HVL's language advisers: Q1"]);
    expect(section.lines.some((line) => /^(?:with|Q17|Q2)\b/.test(line))).toBe(false);
  });

  it('[NFR-009] counts a question for «A and B» under both', () => {
    // Act
    const section = questionSection(table('HVL IT and HVL DPO', 'HVL DPO'));
    // Assert
    expect(section.lines.slice(1)).toEqual(['HVL DPO: Q1, Q2', 'HVL IT: Q1']);
  });

  it('[NFR-009] reads «and» after a comma, or at an end of a part, as the word and not as a name', () => {
    // Act
    const section = questionSection(table('HVL IT, and ALU', 'ALU and', 'ALU'));
    // Assert
    expect(section.lines.slice(1)).toEqual(['ALU: Q1, Q2, Q3', 'HVL IT: Q1']);
  });

  it('[NFR-009] does not split a name that only holds the letters «and»', () => {
    // Act
    const section = questionSection(table('Sandra', 'Pedagogisk akademi', 'Anders/Brandvern'));
    // Assert
    expect(section.lines.slice(1)).toEqual([
      'Sandra: Q1',
      'Pedagogisk akademi: Q2',
      'Anders: Q3',
      'Brandvern: Q3',
    ]);
  });
});
