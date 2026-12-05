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
 *   - Any failure of git is a `GitRefusal` whose message starts with ✗ and names the git command; a wrong argument
 *     is an `ArgumentError`. The command line prints either as one line.
 *   - Text is decoded as strict UTF-8: bytes that are not UTF-8 give undefined, never replacement marks that could
 *     make two different files look the same.
 *   - A name in a message is written out (`shownName`), so a line break or a control character in it cannot split the
 *     line the command prints.
 * Collaborators: git, ./visibleText.mjs; ./gitChanges.mjs, ./gitObjects.mjs, ../commentOnly.mjs.
 * Tests: tools/doc-lint/test/commentOnlyGitErrors.test.mjs, tools/doc-lint/test/commentOnlyGit.test.mjs,
 *   tools/doc-lint/test/commentOnlyOutput.test.mjs
 */
import { execFileSync } from 'node:child_process';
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

// WHY: the repository is the one at `root`; a location that git inherits from a calling hook would point elsewhere.
const gitEnv = () => Object.fromEntries(Object.entries(process.env).filter(([name]) => !LOCATION.has(name)));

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

/**
 * A name as git gave it, written out for a message: a name that is UTF-8 with its characters that cannot be seen
 * written out (./visibleText.mjs), any other name with each byte that is not printable ASCII as \xNN.
 * @param {Uint8Array} bytes - The name's bytes.
 * @returns {string} The name for a message, on one line.
 */
export function shownName(bytes) {
  const text = utf8Text(bytes);
  if (text !== undefined) return visible(text);
  return [...bytes]
    .map((byte) => (byte >= 0x20 && byte < 0x7f ? String.fromCharCode(byte) : `\\x${byte.toString(16)}`))
    .join('');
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
 * Runs git in a repository and gives its output as bytes.
 * @param {string} root - The repository's folder.
 * @param {string[]} args - git's arguments, the command first.
 * @param {string} [input] - What git reads.
 * @returns {Buffer} What git printed.
 * @throws {GitRefusal} When git cannot be run or fails.
 */
export function git(root, args, input) {
  try {
    // SECURITY: a replacement object would show git a commit other than the one that is pushed.
    // WHY: the proof only reads; without optional locks git status does not rewrite the index.
    return execFileSync('git', ['--no-replace-objects', '--no-optional-locks', ...args], {
      cwd: root,
      env: gitEnv(),
      input,
      maxBuffer: 1 << 30,
      stdio: ['pipe', 'pipe', 'pipe'],
    });
  } catch (error) {
    const said = `${error.stderr ?? ''}`.trim().split('\n')[0] || error.message;
    throw Object.assign(new GitRefusal(`✗ git ${args[0]} failed: ${said}`), { status: error.status });
  }
}
