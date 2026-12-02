/**
 * Tests that the weekly facts sort the accepted advisory exceptions by how soon they end (D-185): an exception that
 * has ended or ends within 30 days needs a decision, one that ends within 60 days is to watch, a later one is fine.
 *
 * Spec: NFR-009
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { exceptionFacts } from '../exceptionDates.mjs';

const TODAY = '2026-12-02';
const entry = (advisory, expires) => ({
  advisory,
  package: 'image-size',
  decision: 'D-030',
  expires,
  mitigation: 'Reached only after the upload check.',
});
const texts = (facts, section) => facts.filter((fact) => fact.section === section).map((fact) => fact.text);

describe('[NFR-009] the accepted advisory exceptions in the weekly facts', () => {
  it('[NFR-009] an exception that has ended, or ends within 30 days, needs a decision', () => {
    // Act
    const facts = exceptionFacts(
      [entry('GHSA-aaaa-aaaa-aaaa', '2026-12-01'), entry('GHSA-bbbb-bbbb-bbbb', '2027-01-01')],
      TODAY,
    );
    // Assert
    expect(texts(facts, 'decide')).toEqual([
      expect.stringMatching(/GHSA-aaaa-aaaa-aaaa \(image-size, D-030\) ended on 2026-12-01/),
      expect.stringMatching(/GHSA-bbbb-bbbb-bbbb \(image-size, D-030\) ends on 2027-01-01, in 30 days/),
    ]);
    expect(texts(facts, 'watch')).toEqual([]);
  });

  it('[NFR-009] one that ends within 60 days is to watch, and the later ones are fine', () => {
    // Act
    const facts = exceptionFacts(
      [
        entry('GHSA-cccc-cccc-cccc', '2027-01-02'),
        entry('GHSA-dddd-dddd-dddd', '2027-01-31'),
        entry('GHSA-eeee-eeee-eeee', '2027-02-01'),
        entry('GHSA-ffff-ffff-ffff', '2027-03-27'),
      ],
      TODAY,
    );
    // Assert
    expect(texts(facts, 'decide')).toEqual([]);
    expect(texts(facts, 'watch')).toEqual([
      expect.stringMatching(/GHSA-cccc-cccc-cccc .* ends on 2027-01-02, in 31 days/),
      expect.stringMatching(/GHSA-dddd-dddd-dddd .* ends on 2027-01-31, in 60 days/),
    ]);
    expect(texts(facts, 'fine')).toEqual([expect.stringMatching(/2 more end later; the next on 2027-02-01/)]);
  });

  it('[NFR-009] no exception at all is fine', () => {
    // Act and assert
    expect(exceptionFacts([], TODAY)).toEqual([
      { section: 'fine', topic: 'Advisory exceptions', text: 'No advisory exception is accepted.' },
    ]);
  });

  it('[NFR-009] an exception whose end date cannot be read needs a decision, never «fine»', () => {
    // Act
    const facts = exceptionFacts(
      [entry('GHSA-gggg-gggg-gggg', '2027-02-30'), entry('GHSA-hhhh-hhhh-hhhh', undefined)],
      TODAY,
    );
    // Assert
    expect(texts(facts, 'decide')).toEqual([
      'The audit exception GHSA-gggg-gggg-gggg (image-size, D-030) has no readable end date («2027-02-30»).',
      'The audit exception GHSA-hhhh-hhhh-hhhh (image-size, D-030) has no readable end date («undefined»).',
    ]);
    expect(texts(facts, 'fine')).toEqual([]);
  });

  it('[NFR-009] every committed exception has a readable end date', () => {
    // Arrange
    const committed = JSON.parse(
      readFileSync(new URL('../../dependency-check/audit-exceptions.json', import.meta.url), 'utf8'),
    );
    // Act
    const facts = exceptionFacts(committed, '2000-01-01');
    // Assert
    expect(facts.filter((fact) => /no readable end date/.test(fact.text))).toEqual([]);
  });
});
