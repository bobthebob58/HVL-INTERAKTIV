/**
 * updateRules — the rules of the monthly update (D-215), read from `updateRules.json`: how old a release must be
 * before it is taken, and which libraries and images are held and change only in a planned step.
 *
 * Why: the sorter (`npm run deps:sort`) and the apply command (`npm run deps:apply`) are run by a person or by the
 *      AI's scheduled run without a plan approved first. What they must never take therefore lives in one committed
 *      file that a code owner reviews, not in a prompt.
 * Spec: NFR-009, SEC-007
 * Invariants:
 *   - SECURITY: the minimum age is a whole number of days, at least 1; a test holds it equal to the wait in
 *     `.github/dependabot.yml` (D-163), so a release withdrawn within those days is not taken by either route.
 *   - SECURITY: a release's age is counted in whole days, rounded down, up to the start of today (UTC); a date that
 *     cannot be read is never old enough, and «today» must be a day the calendar has (`isDay`).
 *   - A held item is matched by its exact name: `@lumieducation/h5p-server` (D-003), its malware scanner
 *     `@lumieducation/h5p-clamav-scanner` (D-232), `ltijs` (D-005), H5P Core and the editor (D-022) and the Ubuntu
 *     image (D-148). Each gives its decision and its reason.
 *   - A rule file with a problem stops the command; it is never read as «no rules».
 * Collaborators: ./updateCandidates.mjs, ./applyPins.mjs, ./sortCli.mjs, ./applyCli.mjs,
 *                tools/factory/updateFacts.mjs.
 * Tests: tools/dependency-update/test/updateRules.test.mjs
 */
import { readFileSync } from 'node:fs';

/** The rule file, from the repository's root. */
export const RULES_FILE = 'tools/dependency-update/updateRules.json';

const DAY_MS = 86_400_000;
const KINDS = new Set(['npm', 'upstream', 'image']);
const DECISION = /^D-\d{3}$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const filled = (value) => typeof value === 'string' && value.trim() !== '';

/**
 * What is wrong with a set of rules.
 * @param {unknown} rules - The parsed rule file.
 * @returns {string[]} Problems; none when the rules can be used.
 */
export function ruleProblems(rules) {
  const problems = [];
  const days = rules?.minimumAgeDays;
  if (!Number.isInteger(days) || days < 1)
    problems.push('minimumAgeDays must be a whole number of days, 1 or more');
  if (!Array.isArray(rules?.held)) return [...problems, 'held must be a list'];
  const seen = new Set();
  for (const item of rules.held) {
    const name = filled(item?.name) ? item.name : '(no name)';
    if (
      !filled(item?.name) ||
      !KINDS.has(item?.kind) ||
      !DECISION.test(item?.decision ?? '') ||
      !filled(item?.why)
    )
      problems.push(
        `held item ${name} needs a name, a kind (npm, upstream or image), a decision (D-nnn) and a reason`,
      );
    else if (seen.has(`${item.kind} ${item.name}`)) problems.push(`held item ${name} is listed twice`);
    seen.add(`${item?.kind} ${item?.name}`);
  }
  return problems;
}

/**
 * Reads the committed rules.
 * @param {URL} root - The repository's root folder.
 * @returns {{ minimumAgeDays: number, held: { name: string, kind: string, decision: string, why: string }[] }} The
 *   rules.
 * @throws {Error} When the file cannot be read or has a problem.
 */
export function readUpdateRules(root) {
  const rules = JSON.parse(readFileSync(new URL(RULES_FILE, root), 'utf8'));
  const problems = ruleProblems(rules);
  if (problems.length > 0) throw new Error(`${RULES_FILE}: ${problems.join('; ')}`);
  return rules;
}

/**
 * The held item with exactly this name, if there is one.
 * @param {{ held: { name: string, kind: string, decision: string, why: string }[] }} rules - The rules.
 * @param {string} name - A package's, a library's or an image's name.
 * @returns {{ name: string, kind: string, decision: string, why: string } | undefined} The held item.
 */
export const heldItem = (rules, name) => rules.held.find((item) => item.name === name);

/**
 * Whether a text names a day the calendar has.
 * @param {unknown} day - A day, `YYYY-MM-DD`.
 * @returns {boolean} False for another form and for a day that does not exist, such as `2026-02-30`.
 */
export function isDay(day) {
  if (typeof day !== 'string' || !DAY.test(day)) return false;
  const time = Date.parse(`${day}T00:00:00.000Z`);
  // WHY: Date.parse reads 30 February as 2 March instead of refusing it; the day read back shows the difference.
  return !Number.isNaN(time) && new Date(time).toISOString().slice(0, 10) === day;
}

/**
 * How many whole days a release has been out at the start of today.
 * @param {string} published - When the release came out, as the registry gives it (an ISO time).
 * @param {string} today - Today, `YYYY-MM-DD`.
 * @returns {number} Whole days, rounded down; `NaN` when either date cannot be read.
 */
export function ageInDays(published, today) {
  if (typeof published !== 'string' || !isDay(today)) return Number.NaN;
  return Math.floor((Date.parse(`${today}T00:00:00.000Z`) - Date.parse(published)) / DAY_MS);
}

/**
 * Whether a release is old enough to be taken.
 * @param {string | undefined} published - When the release came out.
 * @param {string} today - Today, `YYYY-MM-DD`.
 * @param {{ minimumAgeDays: number }} rules - The rules.
 * @returns {boolean} True only when the age can be counted and is at least the minimum.
 */
export const oldEnough = (published, today, rules) => ageInDays(published, today) >= rules.minimumAgeDays;
