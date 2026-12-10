/**
 * factorySources — where the weekly facts look (D-185): the npm registry for a package's newest version, git for a
 * GitHub repository's tags (each with the commit it points at, D-188) and head, and GitHub's API for `main`'s rules
 * and for a pinned commit; and, for the monthly report (D-187), the registry for when each release of a package came
 * out.
 *
 * Why: NFR-009's weekly list compares the pins with what is published, and holds `main`'s rules, which live in
 *      GitHub's settings. The workflow that runs it installs nothing, so this uses Node's own `fetch` and the
 *      runner's git.
 * Spec: NFR-009
 * Invariants:
 *   - SECURITY: the job's token is sent to `https://api.github.com` only, for a `/repos/<owner>/<repo>/…` path
 *     without a query, `..` or `//`; the registry and git get no token.
 *   - SECURITY: git runs without the token in its environment and with no credential helper, so neither a helper nor
 *     an answer from a host can get the job's token.
 *   - SECURITY: git is run without a shell, with the address as one argument, and only for a plain
 *     `https://github.com/<owner>/<repo>` address (a `.git` ending allowed), so an address in a manifest cannot become
 *     an option or a git transport.
 *   - Every request has a time limit; an answer that is not 2xx is an error, which the caller treats as «not read».
 * Collaborators: ./weeklyFacts.mjs, ./weeklyCli.mjs, ./monthlyCli.mjs (`npmTimes`, D-187).
 * Tests: tools/factory/test/factorySources.test.mjs
 */
import { execFile } from 'node:child_process';

const TIME_LIMIT_MS = 30_000;
const GITHUB_API = 'https://api.github.com';
const REPOSITORY = /^https:\/\/github\.com\/[A-Za-z0-9][\w.-]*\/[A-Za-z0-9][\w.-]*$/;
const PACKAGE = /^(@[a-z0-9][\w.-]*\/)?[a-z0-9][\w.-]*$/;
const API_PATH = /^\/repos\/[A-Za-z0-9][\w.-]*\/[A-Za-z0-9][\w.-]*(\/[\w.-]+)+$/;

/**
 * Whether an address is a plain GitHub repository address.
 * @param {string} address - The address.
 * @returns {boolean} True for `https://github.com/<owner>/<repo>`, with or without `.git`.
 */
export const isGithubRepository = (address) =>
  typeof address === 'string' && REPOSITORY.test(address) && !address.split('/').includes('..');

/** The variables that could hand git a credential. */
const CREDENTIALS = new Set(['GITHUB_TOKEN', 'GH_TOKEN', 'GIT_ASKPASS', 'SSH_ASKPASS']);

/**
 * The environment git runs with: this process's, without any credential, and with prompts off.
 * @param {Record<string, string | undefined>} env - The process's environment.
 * @returns {Record<string, string>} The environment for git.
 */
export function gitEnvironment(env) {
  const kept = Object.entries(env).filter(([name, value]) => value !== undefined && !CREDENTIALS.has(name));
  return { ...Object.fromEntries(kept), GIT_TERMINAL_PROMPT: '0' };
}

/** WHY: an empty helper setting clears every credential helper git's own settings name. */
const NO_HELPER = ['-c', 'credential.helper='];

/** Runs a program without a shell and returns its standard output. */
export const runProgram = (program, args) =>
  new Promise((resolve, reject) => {
    execFile(
      program,
      args,
      {
        timeout: TIME_LIMIT_MS,
        maxBuffer: 8 * 1024 * 1024,
        env: gitEnvironment(process.env),
      },
      (error, stdout) => (error ? reject(error) : resolve(stdout)),
    );
  });

/** Fetches JSON and refuses an answer that is not 2xx. */
async function fetchJson(url, headers, fetchImpl) {
  const answer = await fetchImpl(url, { headers, signal: AbortSignal.timeout(TIME_LIMIT_MS) });
  if (!answer.ok)
    throw Object.assign(new Error(`${url} answered ${answer.status}`), { status: answer.status });
  return answer.json();
}

/**
 * The newest version of a package on npm.
 * @param {string} name - The package's name.
 * @param {{ fetchImpl?: typeof fetch }} [options] - The fetch to use.
 * @returns {Promise<string>} The version its `latest` tag names.
 */
export async function npmLatest(name, { fetchImpl = fetch } = {}) {
  if (!PACKAGE.test(name)) throw new Error(`${name} is not a package name`);
  const body = await fetchJson(
    `https://registry.npmjs.org/${name.replaceAll('/', '%2F')}/latest`,
    { accept: 'application/json' },
    fetchImpl,
  );
  return body.version;
}

/**
 * When each release of a package came out, and which version its `latest` tag names (the monthly report, D-187).
 * @param {string} name - The package's name.
 * @param {{ fetchImpl?: typeof fetch }} [options] - The fetch to use.
 * @returns {Promise<{ latest: string | undefined, time: Record<string, string>, versions: string[] }>} The registry's
 *   answer; `versions` are the versions it still lists, since `time` keeps those that were unpublished.
 */
export async function npmTimes(name, { fetchImpl = fetch } = {}) {
  if (!PACKAGE.test(name)) throw new Error(`${name} is not a package name`);
  const body = await fetchJson(
    `https://registry.npmjs.org/${name.replaceAll('/', '%2F')}`,
    { accept: 'application/json' },
    fetchImpl,
  );
  return {
    latest: body['dist-tags']?.latest,
    time: body.time ?? {},
    versions: Object.keys(body.versions ?? {}),
  };
}

/**
 * A JSON answer of GitHub's API for one repository.
 * @param {string} path - `/repos/<owner>/<repo>/…`.
 * @param {{ token?: string, fetchImpl?: typeof fetch }} [options] - The job's token, and the fetch to use.
 * @returns {Promise<unknown>} The parsed answer.
 */
export async function githubJson(path, { token, fetchImpl = fetch } = {}) {
  if (!API_PATH.test(path) || path.split('/').includes('..'))
    throw new Error(`${path} is not a repository path`);
  const headers = { accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28' };
  if (token) headers.authorization = `Bearer ${token}`;
  return fetchJson(`${GITHUB_API}${path}`, headers, fetchImpl);
}

/** Refuses an address that is not a plain GitHub repository address. */
function checked(address) {
  if (!isGithubRepository(address)) throw new Error(`${address} is not a GitHub repository address`);
  return address;
}

/**
 * A repository's tags, each with the commit it points at.
 * @param {string} address - The repository's address.
 * @param {{ run?: typeof runProgram }} [options] - How to run git.
 * @returns {Promise<Map<string, string>>} Tag name → commit.
 */
export async function gitTagCommits(address, { run = runProgram } = {}) {
  const output = await run('git', [...NO_HELPER, 'ls-remote', '--tags', checked(address)]);
  const tags = new Map();
  for (const line of output.split('\n')) {
    const [commit, ref = ''] = line.split('\t');
    if (!/^[0-9a-f]+$/.test(commit) || !ref.startsWith('refs/tags/')) continue;
    // WHY: git lists an annotated tag twice: the tag itself, and with `^{}` the commit it points at, which a pin records.
    const pointsAt = ref.endsWith('^{}');
    const name = ref.slice('refs/tags/'.length, pointsAt ? -3 : undefined);
    if (pointsAt || !tags.has(name)) tags.set(name, commit);
  }
  return tags;
}

/**
 * Whether GitHub still has a commit of a repository (D-188).
 * @param {string} address - The repository's address.
 * @param {string} commit - The commit, 40 hex digits.
 * @param {{ token?: string, fetchImpl?: typeof fetch }} [options] - The job's token, and the fetch to use.
 * @returns {Promise<boolean>} False when GitHub answers that it has no such commit (or repository).
 * @throws {Error} When the answer is anything else than «here» or «not here», which the caller treats as «not read».
 */
export async function commitExists(address, commit, options = {}) {
  const [owner, name] = checked(address).slice('https://github.com/'.length).split('/');
  if (!/^[0-9a-f]{40}$/.test(commit)) throw new Error('not a commit');
  try {
    await githubJson(`/repos/${owner}/${name.replace(/\.git$/, '')}/commits/${commit}`, options);
    return true;
  } catch (error) {
    if (error?.status === 404 || error?.status === 422) return false;
    throw error;
  }
}

/**
 * The commit a repository's default branch (`HEAD`) is at.
 * @param {string} address - The repository's address.
 * @param {{ run?: typeof runProgram }} [options] - How to run git.
 * @returns {Promise<string | undefined>} The commit, or none.
 */
export async function gitHead(address, { run = runProgram } = {}) {
  const output = await run('git', [...NO_HELPER, 'ls-remote', checked(address), 'HEAD']);
  return /^([0-9a-f]{40})\tHEAD$/m.exec(output)?.[1];
}
