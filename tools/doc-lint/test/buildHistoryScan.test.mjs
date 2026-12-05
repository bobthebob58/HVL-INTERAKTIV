/**
 * Tests of the files the build-history scan reads (D-206): the specs' prose is read while their «Load in sessions»
 * row, which names the build sessions that load each section, is not; of the generated conformance report only the
 * blocks written by hand are read; and the comments of the YAML files in content/ are read like any other comment.
 *
 * Spec: DOC-015, DOC-016
 */
import { afterAll, describe, expect, it } from 'vitest';
import { checkHistory as check, makeHistoryRepo as makeRepo, OVER } from './buildHistoryRepo.mjs';
import { removeTempRepos } from './tempRepo.mjs';

afterAll(removeTempRepos);

describe('[DOC-015] the specs', () => {
  it('[DOC-015] the prose of a spec is read, its «Load in sessions» row is not', () => {
    // Arrange
    const spec = [
      '# Spec 01 — Test',
      '',
      '| | |',
      '|---|---|',
      '| **Load in sessions** | S1: §1, §2 · S6: all (widened by D-001) |',
      '',
      '#### TST-001 · MUST · S1 · First test requirement',
      "**Added (D-001):** at the owner's request.",
      '',
    ].join('\n');
    const root = makeRepo({ 'docs/specs/01-test.md': spec });
    // Act
    const found = check(root);
    // Assert
    expect(found).toEqual([
      `docs/specs/01-test.md:8 has 1 mentions of the repository owner's requests or decisions, ${OVER}; on lines 8`,
    ]);
  });
});

describe('[DOC-015] the generated conformance report', () => {
  it('[DOC-015] only its blocks written by hand are read, since its tool writes the rest again on every run', () => {
    // Arrange
    const row = '| Last automated run | 2026-12-04, commit `c1739f0298cd` (clean): 726 passed |';
    const report = [
      '# WCAG 2.2 conformance report',
      row,
      '<!-- manual:start scope -->',
      '**Status:** draft by the development team, 2026-11-05.',
      '<!-- manual:end scope -->',
      row,
      '<!-- manual:start sc-1.1.1 -->',
      '**Evaluated by HVL:** 2026-11-20, by the tester.',
      '<!-- manual:end sc-1.1.1 -->',
      '',
    ].join('\n');
    const root = makeRepo({
      'docs/accessibility/WCAG-CONFORMANCE-REPORT.md': report,
      'docs/accessibility/notes.md': `# Notes\n\n${row}\n`,
    });
    // Act
    const found = check(root);
    // Assert
    const dates = 'dates of when something was decided, written or checked';
    expect(found).toEqual([
      `docs/accessibility/WCAG-CONFORMANCE-REPORT.md:4 has 2 ${dates}, ${OVER}; on lines 4, 8`,
      `docs/accessibility/notes.md:3 has 1 ${dates}, ${OVER}; on lines 3`,
    ]);
  });
});

describe('[DOC-016] the YAML comments in content/', () => {
  it('[DOC-016] a comment in a content file is read; its values are not', () => {
    const phases = "# PROPOSAL for ALU (S5, the owner decided).\nphases:\n  - label: 'S5 step'\n";
    const root = makeRepo({ 'content/laeringsdesign/phases.yaml': phases });
    expect(check(root)).toEqual([
      `content/laeringsdesign/phases.yaml:1 has 1 mentions of the repository owner's requests or decisions, ${OVER}; on lines 1`,
      `content/laeringsdesign/phases.yaml:1 has 1 build session labels, ${OVER}; on lines 1`,
    ]);
  });
});
