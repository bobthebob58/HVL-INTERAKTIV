/**
 * actionPins — the GitHub actions the workflows pin, read from `.github/workflows/`, and a rewrite of one action's
 * pin (D-215).
 *
 * Why: a workflow names each action by its commit, with the version as a comment (`npm run check:workflows`). An
 *      update changes both, in every workflow that uses the action. Doing that by hand in four files is where a
 *      commit and its comment drift apart.
 * Spec: NFR-009, SEC-007
 * Invariants:
 *   - Only a step's own `uses:` line counts (`uses:` first on the line, after an optional `- `); a shell line that
 *     names an action is not a step. Images (`docker://`) and local actions (`./`) are not actions to update here.
 *   - SECURITY: a rewrite takes a full 40-digit commit and a plain `1.2.3` version only, and writes
 *     `<action>@<commit> # v<version>`; nothing else on the line or in the file changes.
 *   - An action's repository is `https://github.com/<owner>/<repo>`, the first two parts of its name.
 * Collaborators: ./sortCli.mjs, ./applyCli.mjs, tools/dependency-check/checkWorkflows.mjs (the check the rewritten
 *                files must pass).
 * Tests: tools/dependency-update/test/actionPins.test.mjs
 */
import { readdirSync, readFileSync } from 'node:fs';

/** The folder of the workflows, from the repository's root. */
export const WORKFLOW_FOLDER = '.github/workflows/';

const ACTION = /^[A-Za-z0-9][\w.-]*\/[A-Za-z0-9][\w.-]*(\/[\w.-]+)*$/;
const COMMIT = /^[0-9a-f]{40}$/;
const VERSION = /^\d+\.\d+\.\d+$/;
const STEP =
  /^([ \t]*(?:-[ \t]+)?uses:[ \t]*["']?)([A-Za-z0-9][\w./-]*)@([0-9a-f]{40})(["']?[ \t]*#[ \t]*v)(\d+\.\d+\.\d+)([ \t]*)$/gm;

/** Refuses a name that is not `<owner>/<repo>` with optional folders. */
function checkedAction(action) {
  if (typeof action !== 'string' || !ACTION.test(action) || action.split('/').includes('..'))
    throw new Error(`${action} is not an action name`);
  return action;
}

/**
 * The repository an action lives in.
 * @param {string} action - `<owner>/<repo>` or `<owner>/<repo>/<folder>`.
 * @returns {string} `https://github.com/<owner>/<repo>`.
 */
export function actionRepository(action) {
  const [owner, repo] = checkedAction(action).split('/');
  return `https://github.com/${owner}/${repo}`;
}

/**
 * The actions one workflow pins, in the order of their first use.
 * @param {string} text - The workflow's text.
 * @returns {{ action: string, commit: string, version: string }[]} One entry per action and commit.
 */
export function workflowActionPins(text) {
  const pins = new Map();
  for (const [, , action, commit, , version] of text.matchAll(STEP)) {
    if (!pins.has(`${action}@${commit}`)) pins.set(`${action}@${commit}`, { action, commit, version });
  }
  return [...pins.values()];
}

/**
 * Every action the workflows pin.
 * @param {URL} root - The repository's root folder.
 * @returns {{ action: string, commit: string, version: string, files: string[] }[]} One entry per action and
 *   commit, sorted by name, with the workflows that use it.
 */
export function readActionPins(root) {
  const names = readdirSync(new URL(WORKFLOW_FOLDER, root)).filter((name) => /\.ya?ml$/.test(name));
  const pins = new Map();
  for (const name of names.sort()) {
    const file = `${WORKFLOW_FOLDER}${name}`;
    for (const pin of workflowActionPins(readFileSync(new URL(file, root), 'utf8'))) {
      const key = `${pin.action}@${pin.commit}`;
      pins.set(key, { ...pin, files: [...(pins.get(key)?.files ?? []), file] });
    }
  }
  return [...pins.values()].sort(
    (a, b) => a.action.localeCompare(b.action) || a.commit.localeCompare(b.commit),
  );
}

/**
 * A workflow's text with one action pinned at another commit and version.
 * @param {string} text - The workflow's text.
 * @param {string} action - The action's name.
 * @param {{ commit: string, version: string }} pin - The commit and the version it is.
 * @returns {string} The text, with every step that uses the action rewritten.
 * @throws {Error} When the commit or the version is not plain, or the workflow does not use the action.
 */
export function withActionPin(text, action, { commit, version }) {
  checkedAction(action);
  if (!COMMIT.test(commit ?? '')) throw new Error(`${action}: the commit must be 40 hex digits`);
  if (!VERSION.test(version ?? '')) throw new Error(`${action}: the version must be plain (1.2.3)`);
  let found = false;
  const rewritten = text.replaceAll(STEP, (line, before, name, _old, between, _version, after) => {
    if (name !== action) return line;
    found = true;
    return `${before}${name}@${commit}${between}${version}${after}`;
  });
  if (!found) throw new Error(`the workflow does not use ${action}`);
  return rewritten;
}
