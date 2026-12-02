/**
 * Tests the operations calendar in the weekly facts (D-185): HVL IT keeps a table of dates in the runbook (§4.1), one
 * date or a yearly day per row, and the facts sort each row by how soon it falls due. The table holds dates only.
 *
 * Spec: NFR-009
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { calendarFacts, calendarRows } from '../operationsCalendar.mjs';

const TODAY = '2026-12-02';
const runbook = (rows) =>
  [
    '## 4. Secrets and their rotation',
    '',
    '### 4.1 The operations calendar',
    '',
    'Some words first.',
    '',
    '| Date | What falls due | Who |',
    '|---|---|---|',
    ...rows,
    '',
    '## 5. The yearly purge',
    '',
    '| Date | Not this table | Who |',
    '|---|---|---|',
    '| 2026-12-03 | Outside the calendar | Nobody |',
  ].join('\n');
const sectionTexts = (facts, section) =>
  facts.filter((fact) => fact.section === section).map((fact) => fact.text);

describe('[NFR-009] the operations calendar in the weekly facts', () => {
  it('[NFR-009] reads only the calendar’s own table, one date or a yearly day per row', () => {
    // Act
    const rows = calendarRows(
      runbook([
        '| 2027-05-01 | The files address’s certificate | HVL IT |',
        '| yearly 08-01, done 2026 | Next year’s pseudonym secret | HVL IT |',
      ]),
    );
    // Assert
    expect(rows).toEqual([
      { date: '2027-05-01', what: 'The files address’s certificate', who: 'HVL IT' },
      { date: 'yearly 08-01, done 2026', what: 'Next year’s pseudonym secret', who: 'HVL IT' },
    ]);
  });

  it('[NFR-009] a date passed or within 30 days needs a decision, within 60 days is to watch', () => {
    // Arrange
    const rows = calendarRows(
      runbook([
        '| 2026-11-30 | Feide client secret | HVL IT |',
        '| 2026-12-20 | Tool address certificate | HVL IT |',
        '| yearly 12-24, done 2025 | A yearly step | HVL IT |',
        '| 2027-01-15 | Canvas developer key | TeCopp |',
        '| yearly 08-01, done 2026 | Next year’s pseudonym secret | HVL IT |',
      ]),
    );
    // Act
    const facts = calendarFacts(rows, TODAY);
    // Assert
    expect(sectionTexts(facts, 'decide')).toEqual([
      'Feide client secret (HVL IT): the date 2026-11-30 has passed; record what was done and the next date.',
      'Tool address certificate (HVL IT): due on 2026-12-20, in 18 days.',
      'A yearly step (HVL IT): due on 2026-12-24, in 22 days.',
    ]);
    expect(sectionTexts(facts, 'watch')).toEqual([
      'Canvas developer key (TeCopp): due on 2027-01-15, in 44 days.',
    ]);
    expect(sectionTexts(facts, 'fine')).toEqual([
      expect.stringMatching(/1 more date; the next on 2027-08-01/),
    ]);
  });

  it('[NFR-009] a yearly step stays a decision once its day has passed, until its row says it is done this year', () => {
    // Arrange
    const rows = calendarRows(
      runbook([
        '| yearly 11-01, done 2025 | Not done | HVL IT |',
        '| yearly 11-01, done 2026 | Done this year | HVL IT |',
        '| yearly 12-20, done 2025 | Due again | HVL IT |',
      ]),
    );
    // Act
    const facts = calendarFacts(rows, TODAY);
    // Assert
    expect(sectionTexts(facts, 'decide')).toEqual([
      'Not done (HVL IT): the date 2026-11-01 has passed; record what was done and the next date.',
      'Due again (HVL IT): due on 2026-12-20, in 18 days.',
    ]);
    expect(sectionTexts(facts, 'fine')).toEqual([
      expect.stringMatching(/1 more date; the next on 2027-11-01/),
    ]);
  });

  it('[NFR-009] a yearly step not done last year is still due when the new year starts', () => {
    // Act
    const facts = calendarFacts(
      calendarRows(runbook(['| yearly 08-01, done 2025 | Missed | HVL IT |'])),
      '2027-01-04',
    );
    // Assert
    expect(sectionTexts(facts, 'decide')).toEqual([
      'Missed (HVL IT): the date 2026-08-01 has passed; record what was done and the next date.',
    ]);
  });

  it('[NFR-009] a runbook without the calendar is to watch, never «fine»', () => {
    // Act
    const facts = calendarFacts(calendarRows('## 4. Secrets\n\n### 4.2 Another table\n'), TODAY);
    // Assert
    expect(facts).toEqual([
      {
        section: 'watch',
        topic: 'Operations calendar',
        text: 'The runbook has no section «4.1 The operations calendar» (docs/ops/runbook.md); its dates were not read.',
      },
    ]);
  });

  it('[NFR-009] a row whose date is not a date needs a decision, so a typing error cannot hide an expiry', () => {
    // Act
    const facts = calendarFacts(
      calendarRows(
        runbook([
          '| 2027-02-30 | A wrong date | HVL IT |',
          '| soon | Vague | HVL IT |',
          '| yearly 08-01, done soon | Half | HVL IT |',
          '| yearly 08-01 | No year done | HVL IT |',
          '| yearly 08-01, done 2072 | Ahead | HVL IT |',
        ]),
      ),
      TODAY,
    );
    // Assert
    expect(sectionTexts(facts, 'watch')).toEqual([]);
    expect(sectionTexts(facts, 'decide')).toEqual([
      'A wrong date (HVL IT): «2027-02-30» cannot be read (write YYYY-MM-DD, or yearly MM-DD, done YYYY).',
      'Vague (HVL IT): «soon» cannot be read (write YYYY-MM-DD, or yearly MM-DD, done YYYY).',
      'Half (HVL IT): «yearly 08-01, done soon» cannot be read (write YYYY-MM-DD, or yearly MM-DD, done YYYY).',
      'No year done (HVL IT): «yearly 08-01» cannot be read (write YYYY-MM-DD, or yearly MM-DD, done YYYY).',
      'Ahead (HVL IT): «yearly 08-01, done 2072» cannot be read (write YYYY-MM-DD, or yearly MM-DD, done YYYY).',
    ]);
  });

  it('[NFR-009] the committed runbook has the calendar, and every row in it is a date', () => {
    // Arrange
    const text = readFileSync(new URL('../../../docs/ops/runbook.md', import.meta.url), 'utf8');
    // Act
    const rows = calendarRows(text);
    const facts = calendarFacts(rows, TODAY);
    // Assert
    expect(rows.length).toBeGreaterThan(0);
    expect(facts.filter((fact) => /cannot be read/.test(fact.text))).toEqual([]);
  });
});
