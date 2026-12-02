/**
 * cli — `npm run ticket:check`: checks one problem ticket before the AI reads it (D-186) and prints one verdict line.
 *
 * Why: the AI's ticket run fetches a ticket, its events and its comments from the private ticket place into files,
 *      and hands them to this check first; it reads the ticket only after «godteke» (NFR-010).
 * Spec: NFR-010
 * Invariants:
 *   - All four files are required: a ticket's comments are checked too, every page of them (GitHub's comment count
 *     is compared with the comments handed over).
 *   - Exit 0 and «godteke»: the AI may read the ticket. Exit 1 and «avvist: …»: it may not. Exit 2: a file is missing
 *     or is not what it should be, and nothing was decided.
 *   - PRIVACY: nothing from the files is printed: not the text found, not who set a label, and not a parser's message,
 *     which can quote the file. An error names only the option whose file failed.
 *   - The list of logins that may accept tickets is a file given at run time: one login per line, `#` starts a
 *     comment. It is never kept in this repository.
 * Collaborators: ./ticketRules.mjs.
 * Tests: tools/ticket-check/test/ticketCli.test.mjs
 */
import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { checkTicket, verdictLine } from './ticketRules.mjs';

const USAGE =
  'usage: npm run ticket:check -- --ticket <issue.json> --events <events.json> --comments <comments.json> ' +
  '--accepters <logins.txt>';

/** Stops with exit code 2 and a message that holds nothing from the files. */
function stop(message) {
  console.error(`ticket-check: ${message}`);
  process.exit(2);
}

/** Reads a file's text, or stops naming only the option. */
function readText(option, path) {
  try {
    return readFileSync(path, 'utf8');
  } catch {
    return stop(`--${option} could not be read`);
  }
}

/** Reads a JSON file, or stops naming only the option. */
function readJson(option, path) {
  const text = readText(option, path);
  try {
    return JSON.parse(text);
  } catch {
    return stop(`--${option} is not JSON`);
  }
}

let values;
try {
  ({ values } = parseArgs({
    options: {
      ticket: { type: 'string' },
      events: { type: 'string' },
      comments: { type: 'string' },
      accepters: { type: 'string' },
    },
  }));
} catch {
  stop(USAGE);
}
if (!values.ticket || !values.events || !values.comments || !values.accepters) stop(USAGE);

const accepters = readText('accepters', values.accepters)
  .split('\n')
  .map((line) => (line.includes('#') ? line.slice(0, line.indexOf('#')) : line).trim())
  .filter(Boolean);
let result;
try {
  result = checkTicket({
    ticket: readJson('ticket', values.ticket),
    events: readJson('events', values.events),
    comments: readJson('comments', values.comments),
    accepters,
  });
} catch {
  stop('the files are not a ticket, its events, its comments and a list of logins');
}
process.stdout.write(`${verdictLine(result)}\n`);
process.exitCode = result.accepted ? 0 : 1;
