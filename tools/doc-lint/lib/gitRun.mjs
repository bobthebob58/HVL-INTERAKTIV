/**
 * gitRun — runs git for the comment-only proof and reads what it prints: its errors, its NUL-separated lists and the
 * text of the files it gives.
 *
 * Why: the proof reads everything it compares from git, so how git is started, and what a failure of git becomes, is
 *      decided once here. A failure must end in one line a person can act on, never a stack trace, and the git that
 *      runs must be the repository the proof was asked about (D-206).
 * Spec: DOC-016
 * Invariants:
 *   - SECURITY: git is run with its arguments as an array, never through a shell, without the location variables a
 *     calling hook sets and without replacement objects, so it reads the repository at `root` as it is stored.
 *   - Any failure of git is a `GitRefusal` whose message starts with ✗ and names the git command; it carries git's
 *     exit code and its error output, so a caller can tell a name git refuses without a word from a failure of git
 *     itself. A run that succeeds can also give what git wrote as its error output (`gitWithWarning`), so a caller
 *     sees a warning. git runs with its trace switched off, since a trace would write into that output: without the
 *     trace variables (GIT_TRACE…), and with the three trace2 targets set to 0, which also switches off a target a
 *     config file names. A setting a caller gives (`settings`) reaches git as `-c name=value`, which wins over every
 *     config file and every GIT_CONFIG variable. A wrong argument is an `ArgumentError`. The command line prints
 *     either as one line.
 *   - Text is decoded as strict UTF-8: bytes that are not UTF-8 give undefined, never replacement marks that could
 *     make two different files look the same.
 *   - A name in a message is written out (`shownName`), so a line break or a control character in it cannot split the
 *     line the command prints. A name that is not UTF-8 has each byte that is not printable ASCII written as \xNN,
 *     with two hexadecimal digits, and each backslash doubled, so two such names never print the same. A UTF-8 name
 *     keeps its backslashes, as every name written out by ./visibleText.mjs does, so one that holds the text \xff
 *     can print like a name that is not UTF-8; the proof's refusal of a changed name that is not UTF-8 says so in
 *     words.
 * Collaborators: git, ./visibleText.mjs; the callers: ./gitChanges.mjs, ./gitObjects.mjs and ../commentOnly.mjs
 *   (running git, and the two kinds of error that decide the exit code), ./changeVerdicts.mjs, ./allowanceRise.mjs,
 *   ./documentReaders.mjs and ./testProjects.mjs (`utf8Text`).
 * Tests: tools/doc-lint/test/commentOnlyGitErrors.test.mjs, tools/doc-lint/test/commentOnlyGit.test.mjs,
 *   tools/doc-lint/test/commentOnlyOutput.test.mjs, tools/doc-lint/test/commentOnlyBase.test.mjs,
 *   tools/doc-lint/test/commentOnlyBaseSettings.test.mjs
 */
import { spawnSync } from 'node:child_process';
import { visible } from './visibleText.mjs';

/** A wrong argument: the command prints it with its usage and exits 2. */
export class ArgumentError extends Error {}

/** A run the proof cannot make (uncommitted changes, a name git cannot give, a failure of git): exit 1. */
export class GitRefusal extends Error {}

/** The variables that tell git where a repository is; a calling hook sets them for its own repository. */
const LOCATION = new Set([
  'GIT_DIR',
  'GIT_WORK_TREE',
  'GIT_INDEX_FILE',
  'GIT_COMMON_DIR',
  'GIT_OBJECT_DIRECTORY',
  'GIT_PREFIX',
]);

/** The trace2 targets: a value of 0 in the variable switches a target off, one a config file names included. */
const TRACE2_OFF = { GIT_TRACE2: '0', GIT_TRACE2_PERF: '0', GIT_TRACE2_EVENT: '0' };

// WHY: the repository is the one at `root`; a location that git inherits from a calling hook would point elsewhere.
// A trace would write into git's error output, where the proof looks for git's own words about a base.
const gitEnv = () => ({
  ...Object.fromEntries(
    Object.entries(process.env).filter(([name]) => !LOCATION.has(name) && !name.startsWith('GIT_TRACE')),
  ),
  ...TRACE2_OFF,
});

const UTF8 = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });

/**
 * Decodes bytes as UTF-8, keeping a byte order mark.
 * @param {Uint8Array} bytes - The bytes.
 * @returns {string | undefined} The text, or undefined when the bytes are not valid UTF-8.
 */
export function utf8Text(bytes) {
  try {
    return UTF8.decode(bytes);
  } catch {
    return undefined;
  }
}

/** One byte of a name that is not UTF-8, as `shownName` writes it. */
function shownByte(byte) {
  if (byte === 0x5c) return '\\\\';
  if (byte >= 0x20 && byte < 0x7f) return String.fromCharCode(byte);
  return `\\x${byte.toString(16).padStart(2, '0')}`;
}

/**
 * A name as git gave it, written out for a message on one line. A name that is UTF-8 has its characters that cannot be
 * seen written out (./visibleText.mjs). Any other name has each byte that is not printable ASCII written as \xNN,
 * with two hexadecimal digits, and each backslash doubled, so two names that are not UTF-8 never print the same.
 * @param {Uint8Array} bytes - The name's bytes.
 * @returns {string} The name for a message, on one line.
 */
export function shownName(bytes) {
  const text = utf8Text(bytes);
  return text === undefined ? [...bytes].map(shownByte).join('') : visible(text);
}

/**
 * git's -z output cut at its NUL bytes, without the empty end.
 * @param {Buffer} bytes - What git printed.
 * @returns {Buffer[]} The fields.
 */
export function splitFields(bytes) {
  const fields = [];
  for (let start = 0; start < bytes.length;) {
    const end = bytes.indexOf(0, start);
    fields.push(bytes.subarray(start, end === -1 ? bytes.length : end));
    start = end === -1 ? bytes.length : end + 1;
  }
  return fields;
}

/**
 * Runs git in a repository and gives its output as bytes, with what it wrote as its error output although it
 * succeeded, such as a warning.
 * @param {string} root - The repository's folder.
 * @param {string[]} args - git's arguments, the command first.
 * @param {{input?: string, settings?: string[]}} [options] - What git reads, and settings as `name=value` that git
 *   is given with `-c`, so they win over every config file and every GIT_CONFIG variable.
 * @returns {{output: Buffer, warning: string}} What git printed, and its error output, trimmed (empty when it said
 *   nothing).
 * @throws {GitRefusal} When git cannot be run or fails; `status` holds git's exit code (null when git did not run to
 *   its end) and `stderr` what git printed as its error, trimmed (empty when it said nothing).
 */
export function gitWithWarning(root, args, { input, settings = [] } = {}) {
  const given = settings.flatMap((setting) => ['-c', setting]);
  // SECURITY: a replacement object would show git a commit other than the one that is pushed.
  // WHY: the proof only reads; without optional locks git status does not rewrite the index.
  const ran = spawnSync('git', ['--no-replace-objects', '--no-optional-locks', ...given, ...args], {
    cwd: root,
    env: gitEnv(),
    input,
    maxBuffer: 1 << 30,
  });
  const stderr = `${ran.stderr ?? ''}`.trim();
  if (ran.error === undefined && ran.status === 0) return { output: ran.stdout, warning: stderr };
  const ended = ran.signal ? `git was stopped by ${ran.signal}` : `git exited with ${ran.status}`;
  const said = stderr.split('\n')[0] || ran.error?.message || ended;
  throw Object.assign(new GitRefusal(`✗ git ${args[0]} failed: ${said}`), {
    status: ran.status ?? null,
    stderr,
  });
}

/**
 * Runs git in a repository and gives its output as bytes.
 * @param {string} root - The repository's folder.
 * @param {string[]} args - git's arguments, the command first.
 * @param {string} [input] - What git reads.
 * @returns {Buffer} What git printed.
 * @throws {GitRefusal} When git cannot be run or fails, as `gitWithWarning` says.
 */
export const git = (root, args, input) => gitWithWarning(root, args, { input }).output;
