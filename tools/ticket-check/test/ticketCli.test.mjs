/**
 * Tests the ticket check as the AI's run calls it (D-186): files in, one verdict line out, and an exit code the run
 * can act on; nothing it found, and no one's name, is printed.
 *
 * Spec: NFR-010
 */
import { execFile } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';

const CLI = fileURLToPath(new URL('../cli.mjs', import.meta.url));
const folder = mkdtempSync(join(tmpdir(), 'ticket-check-'));
afterAll(() => rmSync(folder, { recursive: true, force: true }));

const write = (name, value) => {
  const path = join(folder, name);
  writeFileSync(path, typeof value === 'string' ? value : JSON.stringify(value));
  return path;
};
const run = (args) =>
  new Promise((resolve) => {
    execFile(process.execPath, [CLI, ...args], (error, stdout, stderr) =>
      resolve({ code: error ? error.code : 0, stdout, stderr }),
    );
  });
const AT = '2026-12-02T10:00:00Z';
const ticket = (body, comments = 0) => ({
  title: 'Sak',
  body,
  state: 'open',
  labels: [{ name: 'sak' }, { name: 'klar' }],
  comments,
  updated_at: AT,
});
const events = write('events.json', [
  { event: 'labeled', label: { name: 'klar' }, actor: { login: 'stotte-a' }, created_at: AT },
]);
const noComments = write('no-comments.json', []);
const accepters = write('accepters.txt', '# who may accept\nstotte-a\n\n');
/** The options for one run; `comments: null` leaves the option out. */
const options = ({ ticketFile, comments = noComments }) => [
  ...['--ticket', ticketFile, '--events', events, '--accepters', accepters],
  ...(comments === null ? [] : ['--comments', comments]),
];

describe('[NFR-010] the ticket check on the command line', () => {
  it('[NFR-010] an accepted ticket prints «godteke» and exits 0', async () => {
    // Act
    const result = await run(options({ ticketFile: write('ok.json', ticket('Lagring feilar.')) }));
    // Assert
    expect(result).toEqual({ code: 0, stdout: 'godteke\n', stderr: '' });
  });

  it('[NFR-010] a refused ticket prints the kinds only and exits 1, with its comments checked too', async () => {
    // Arrange
    const comments = write('comments.json', [
      { body: 'Svar til kari.nordmann@hvl.no', created_at: '2026-12-02T09:00:00Z' },
    ]);
    // Act
    const result = await run(
      options({ ticketFile: write('bad.json', ticket('Lagring feilar.', 1)), comments }),
    );
    // Assert
    expect(result.code).toBe(1);
    expect(result.stdout).toBe('avvist: e-postadresse eller Feide-ID\n');
    expect(`${result.stdout}${result.stderr}`).not.toMatch(/kari|hvl\.no|stotte-a/);
  });

  it('[NFR-010] a missing file, a file that is not a ticket, or no comments file exits 2 without printing content', async () => {
    // Act
    const results = [
      await run(options({ ticketFile: join(folder, 'none.json') })),
      await run(options({ ticketFile: write('ok2.json', ticket('Lagring feilar.')), comments: null })),
      await run(options({ ticketFile: write('broken.json', '{"body": "ola@hvl.no"') })),
      await run(options({ ticketFile: write('list.json', ['ola@hvl.no']) })),
    ];
    // Assert
    for (const result of results) {
      expect(result.code).toBe(2);
      expect(result.stdout).toBe('');
      expect(result.stderr).not.toMatch(/ola|hvl\.no/);
    }
  });
});
