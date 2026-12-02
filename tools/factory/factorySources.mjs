/**
 * factorySources — where the weekly facts look (D-185): the npm registry for a package's newest version, git for a
 * GitHub repository's tags and head, and GitHub's API for `main`'s rules.
 *
 * Why: NFR-009's weekly list compares the pins with what is published, and holds `main`'s rules, which live in
 *      GitHub's settings. The workflow that runs it installs nothing, so this uses Node's own `fetch` and the
 *      runner's git.
 * Spec: NFR-009
 * Invariants:
 *   - SECURITY: the job's token is sent to `https://api.github.com` only, for a `/repos/<owner>/<repo>/…` path
 *     without a query, `..` or `//`; the registry and git get no token.
 *   - SECURITY: git is run without a shell, with the address as one argument, and only for a plain
 *     `https://github.com/<owner>/<repo>` address (a `.git` ending allowed), so an address in a manifest cannot become
 *     an option or a git transport.
 *   - Every request has a time limit; an answer that is not 2xx is an error, which the caller treats as «not read».
 * Collaborators: ./weeklyFacts.mjs, ./cli.mjs.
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

/** Runs a program without a shell and returns its standard output. */
export const runProgram = (program, args) =>
  new Promise((resolve, reject) => {
    execFile(
      program,
      args,
      {
        timeout: TIME_LIMIT_MS,
        maxBuffer: 8 * 1024 * 1024,
        env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
      },
      (error, stdout) => (error ? reject(error) : resolve(stdout)),
    );
  });

/** Fetches JSON and refuses an answer that is not 2xx. */
async function fetchJson(url, headers, fetchImpl) {
  const answer = await fetchImpl(url, { headers, signal: AbortSignal.timeout(TIME_LIMIT_MS) });
  if (!answer.ok) throw new Error(`${url} answered ${answer.status}`);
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
    `https://registry.npmjs.org/${name.replace('/', '%2F')}/latest`,
    { accept: 'application/json' },
    fetchImpl,
  );
  return body.version;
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
 * A repository's tags.
 * @param {string} address - The repository's address.
 * @param {{ run?: typeof runProgram }} [options] - How to run git.
 * @returns {Promise<string[]>} The tag names.
 */
export async function gitTags(address, { run = runProgram } = {}) {
  const output = await run('git', ['ls-remote', '--tags', '--refs', checked(address)]);
  return output
    .split('\n')
    .map((line) => /^[0-9a-f]+\trefs\/tags\/(.+)$/.exec(line)?.[1])
    .filter(Boolean);
}

/**
 * The commit a repository's default branch (`HEAD`) is at.
 * @param {string} address - The repository's address.
 * @param {{ run?: typeof runProgram }} [options] - How to run git.
 * @returns {Promise<string | undefined>} The commit, or none.
 */
export async function gitHead(address, { run = runProgram } = {}) {
  const output = await run('git', ['ls-remote', checked(address), 'HEAD']);
  return /^([0-9a-f]{40})\tHEAD$/m.exec(output)?.[1];
}
