/**
 * Tests the monthly health report as a whole (D-187): its sections in order, the tickets' count, the one fixed
 * security line, no e-mail address, and a run that gathers it from the committed files with the network passed in.
 *
 * Spec: NFR-009
 */
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { SECURITY_LINE, renderMonthly, ticketSection } from '../monthlyReport.mjs';
import { parseCount, parseMonth, runMonthly } from '../monthlyRun.mjs';

const ROOT = new URL('../../../', import.meta.url);
const EMAIL = /[\w.+-]+@[\w-]+\.[\w.-]+/;
const folder = mkdtempSync(join(tmpdir(), 'monthly-'));
afterAll(() => rmSync(folder, { recursive: true, force: true }));

describe('[NFR-009] the monthly health report', () => {
  it('[NFR-009] has its sections in order and ends with the fixed security line', () => {
    // Act
    const report = renderMonthly('2026-11', [
      { title: 'Fixes merged', lines: ['#61 Step 65'] },
      { title: 'Tickets', lines: ['No ticket is open.'] },
    ]);
    // Assert
    expect(report).toBe(
      [
        '# Monthly health report, 2026-11',
        '',
        '## Fixes merged',
        '',
        '- #61 Step 65',
        '',
        '## Tickets',
        '',
        '- No ticket is open.',
        '',
        '## Security',
        '',
        '- Security: see the private channel.',
        '',
      ].join('\n'),
    );
    expect(SECURITY_LINE).toBe('Security: see the private channel.');
  });

  it('[NFR-009] the tickets are a count passed in, never their text', () => {
    // Act and assert
    expect(ticketSection(undefined).lines).toEqual([
      'Not given: the private ticket place is not set up yet.',
    ]);
    expect(ticketSection(0).lines).toEqual(['No ticket is open.']);
    expect(ticketSection(1).lines).toEqual(['1 ticket is still open.']);
    expect(ticketSection(4).lines).toEqual(['4 tickets are still open.']);
    expect(() => ticketSection(-1)).toThrow(/count/);
    expect(() => ticketSection(1.5)).toThrow(/count/);
  });

  it('[NFR-009] the open tickets given on the command line are a whole number, never an empty value read as 0', () => {
    // Act and assert
    expect(parseCount(undefined)).toBeUndefined();
    expect(parseCount('3')).toBe(3);
    expect(parseCount('0')).toBe(0);
    for (const wrong of ['', ' ', '1.5', '-1', '3 ', 'tre']) {
      expect(() => parseCount(wrong), JSON.stringify(wrong)).toThrow(/whole number/);
    }
  });

  it('[NFR-009] a month is written YYYY-MM, and the default is the month before today', () => {
    // Act and assert
    expect(parseMonth('2026-11', '2026-12-02')).toBe('2026-11');
    expect(parseMonth(undefined, '2026-12-02')).toBe('2026-11');
    expect(parseMonth(undefined, '2027-01-04')).toBe('2026-12');
    for (const wrong of ['2026-13', '2026-1', 'november', '2026-11-01']) {
      expect(() => parseMonth(wrong, '2026-12-02'), wrong).toThrow(/YYYY-MM/);
    }
  });

  it('[NFR-009] gathered from the repository, every section is present, unreadable npm answers are named, and no e-mail address is written', async () => {
    // Arrange
    const asked = [];
    const sources = {
      npmTimes: async (name) => {
        asked.push(name);
        if (name === 'ltijs') throw new Error('no answer');
        return { latest: '0.0.1', time: { '0.0.1': '2020-01-01T00:00:00Z' } };
      },
    };
    const merged = [
      {
        number: 61,
        title: 'Step 65: a warmer look',
        merged_at: '2026-11-30T12:00:00Z',
        base: { ref: 'main' },
      },
    ];
    // Act
    const { report } = await runMonthly({
      root: ROOT,
      month: '2026-11',
      today: '2026-12-02',
      merged,
      openTickets: 2,
      sources,
      out: folder,
    });
    // Assert
    const titles = [...report.matchAll(/^## (.+)$/gm)].map((match) => match[1]);
    expect(titles).toEqual([
      'Fixes merged',
      'Tickets',
      'Accessibility',
      'Dependencies',
      'Privacy risks',
      'Waiting on HVL and others',
      'Security',
    ]);
    expect(report).toContain('#61 Step 65: a warmer look');
    expect(report).toContain('2 tickets are still open.');
    expect(report).toContain('could not be read from npm this month: ltijs.');
    expect(new Set(asked).size).toBe(asked.length);
    expect(report).not.toMatch(EMAIL);
    expect(readFileSync(join(folder, 'monthly-2026-11.md'), 'utf8')).toBe(report);
  });
});
