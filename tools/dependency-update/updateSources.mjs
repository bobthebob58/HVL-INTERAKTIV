/**
 * updateSources — where the sorter and the apply command look (D-215): the npm registry for when each release of a
 * package came out, git for an action's tags, GitHub's API for an action's release date, and this repository's open
 * pull requests, with the files one of them changes, for Dependabot's proposals.
 *
 * Why: both commands must ask the same places in the same way, and both need this repository's name to list its
 *      pull requests: GitHub's runner gives it in `GITHUB_REPOSITORY`; a person's checkout gives it as the address
 *      of `origin`.
 * Spec: NFR-009, SEC-007
 * Invariants:
 *   - SECURITY: the token goes to ../factory/factorySources.mjs `githubJson` only, which sends it to
 *     `https://api.github.com` for a `/repos/<owner>/<repo>/…` path; the registry and git get none.
 *   - SECURITY: a repository name is used only when it is a plain `<owner>/<repo>`; `origin` counts only when it is a
 *     plain `https://github.com/<owner>/<repo>` address. Without a name the pull requests are «not read».
 *   - Every source rejects when it cannot be read; the caller decides what «not read» means. Nothing is written.
 * Collaborators: ./sortCli.mjs, ./applyCli.mjs, ../factory/factorySources.mjs, ./dependabotProposal.mjs.
 * Tests: tools/dependency-update/test/updateSources.test.mjs
 */
import {
  githubJson,
  gitTagCommits,
  isGithubRepository,
  npmTimes,
  runProgram,
} from '../factory/factorySources.mjs';

const NAME = /^[A-Za-z0-9][\w.-]*\/[A-Za-z0-9][\w.-]*$/;
const GITHUB = 'https://github.com/';

/**
 * This repository's name on GitHub.
 * @param {{ env?: Record<string, string | undefined>, run?: typeof runProgram, folder?: string }} [context] - The
 *   environment, how to run git, and the checkout's folder.
 * @returns {Promise<string | undefined>} `<owner>/<repo>`; none when neither the environment nor `origin` names one.
 */
export async function ownRepository({ env = process.env, run = runProgram, folder = '.' } = {}) {
  const named = env.GITHUB_REPOSITORY;
  if (named) return NAME.test(named) && !named.includes('..') ? named : undefined;
  try {
    const origin = (await run('git', ['-C', folder, 'remote', 'get-url', 'origin'])).trim();
    return isGithubRepository(origin) ? origin.slice(GITHUB.length).replace(/\.git$/, '') : undefined;
  } catch {
    return undefined;
  }
}

/**
 * The real sources.
 * @param {{ token?: string, repository?: string, github?: typeof githubJson }} [context] - The GitHub token, this
 *   repository's name (`ownRepository`), and how to ask GitHub's API.
 * @returns {{ npmTimes: (name: string) => Promise<object>, gitTagCommits: (address: string) => Promise<Map<string,
 *   string>>, releaseTime: (repository: string, tag: string) => Promise<string | undefined>, openPulls: () =>
 *   Promise<unknown>, pullFiles: (number: number) => Promise<unknown> }} The registry, git, an action's release
 *   date, this repository's open pull requests and the files one of them changes.
 */
export const realSources = ({ token, repository, github = githubJson } = {}) => ({
  npmTimes: (name) => npmTimes(name),
  gitTagCommits: (address) => gitTagCommits(address),
  releaseTime: async (ofRepository, tag) =>
    (await github(`/repos/${ofRepository}/releases/tags/${tag}`, { token }))?.published_at,
  openPulls: async () => {
    if (!repository) throw new Error('this repository’s name on GitHub is not known');
    return github(`/repos/${repository}/pulls`, { token });
  },
  pullFiles: async (number) => {
    if (!repository) throw new Error('this repository’s name on GitHub is not known');
    if (!Number.isInteger(number) || number < 1) throw new Error(`${number} is not a pull request's number`);
    return github(`/repos/${repository}/pulls/${number}/files`, { token });
  },
});
