/**
 * Tests for what a PDF export that failed leaves in the log: a reason code, the kind of error, and our own message for
 * the time limit, but no word of the browser's or of its driver's, which can hold paths and command lines.
 *
 * Spec: MAPPE-004, DATA-009, NFR-006
 */
import { expect, it } from 'vitest';
import { capturedLogger } from '../../support/capturedLogger.js';
import { codeOf, fakeBrowser, renderer, type FakeBrowserOptions } from './pdfFakeBrowser.js';

const FOREIGN = "browserType.launch: Executable doesn't exist at /home/kari/chromium";
const failed = () => Promise.reject(Object.assign(new Error(FOREIGN), { path: '/home/kari' }));

/** Runs one export that fails, and gives its answer and its log line. */
async function failedExport(launch: () => Promise<never> | ReturnType<typeof fakeBrowser>, extra = {}) {
  const { logger, lines } = capturedLogger();
  const pdf = renderer(async () => (await launch()).browser, { logger, ...extra });
  const answer = await pdf.render('<html></html>', 'kari').catch(codeOf);
  expect(lines).toHaveLength(1);
  return { answer, text: lines[0], line: JSON.parse(lines[0] ?? '') as Record<string, unknown> };
}

it.each([
  ['a browser that does not start', failed, 'pdf browser unavailable', 'no-browser'],
  ['a print that fails', () => fakeBrowser({ print: failed }), 'pdf export failed', undefined],
] as [string, () => Promise<never>, string, string | undefined][])(
  '[DATA-009] %s: the line holds the kind of error and no word of it',
  async (_case, launch, msg, reason) => {
    // Act
    const { answer, text, line } = await failedExport(launch);
    // Assert
    expect(answer).toBe('503 hvl:pdf-unavailable');
    expect(line).toMatchObject({ level: 'warn', msg, err: { type: 'Error' } });
    expect(line.reason).toBe(reason);
    expect(line.err).not.toHaveProperty('message');
    expect(text).not.toMatch(/kari|Executable/);
  },
);

it('[NFR-006] an export past its time limit says so in our own words', async () => {
  // Act
  const stalled: FakeBrowserOptions = { print: () => new Promise<Buffer>(() => undefined) };
  const { line } = await failedExport(() => fakeBrowser(stalled), { timeLimitMs: 20 });
  // Assert
  expect(line).toMatchObject({
    msg: 'pdf export failed',
    err: { type: 'Error', message: 'the export took longer than its time limit' },
  });
});
