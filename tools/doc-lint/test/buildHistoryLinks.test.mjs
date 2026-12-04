/**
 * Tests of the links and references the buildHistory check counts (D-206): every claude.ai artifact, session, chat,
 * share or project page, in any letter case, while the public product page passes; and a pull request of this project
 * while another project's pull request, named with that project or bracketed with an upstream date, passes.
 *
 * Spec: DOC-015, DOC-016
 */
import { describe, expect, it } from 'vitest';
import { FORMS, historyIn, privateLinksIn } from '../lib/buildHistoryForms.mjs';

// WHY: the check counts a private link anywhere in this file, so each sample link is put together at run time.
const AI = 'claude' + '.ai';
const LOUD_AI = 'Claude' + '.AI';
const links = (text) => privateLinksIn(text).map((link) => link.text);
const pullRequests = (text, kind) =>
  historyIn(text, kind)
    .filter((match) => match.form === 'pull-request')
    .map((match) => match.text);

describe('[DOC-015] claude.ai artifact, session, chat, share and project links', () => {
  it.each([
    [`The plan is in https://${AI}/code/session_01AbCdEf.`, [`https://${AI}/code/session_01AbCdEf`]],
    [
      `See https://${AI}/chat/9b1c-44 and https://${AI}/project/0198.`,
      [`https://${AI}/chat/9b1c-44`, `https://${AI}/project/0198`],
    ],
    [
      `HTTPS://${LOUD_AI}/artifact/abc and https://${AI}/artifacts/abc`,
      [`HTTPS://${LOUD_AI}/artifact/abc`, `https://${AI}/artifacts/abc`],
    ],
    [`A shared copy: ${AI}/share/5f0e-11.`, [`${AI}/share/5f0e-11`]],
  ])('[DOC-015] finds the links in %j', (text, expected) => {
    expect(links(text)).toEqual(expected);
  });

  it.each([`https://${AI}/code is the product page`, `https://${AI}/new`, `https://${AI}/code/`])(
    '[DOC-015] lets the public page %j pass',
    (text) => {
      expect(links(text)).toEqual([]);
    },
  );

  it('[DOC-015] the label names every kind of page it counts', () => {
    expect(FORMS.find((form) => form.id === 'private-link').label).toBe(
      'links to a claude.ai artifact, session, chat, share or project',
    );
  });
});

describe('[DOC-016] another project’s pull request', () => {
  it.each([
    ['| Editor | an untagged `master` merge commit (2026-03-11, dependabot PR #343) |', 'document'],
    ['// Lumi PR #4123 adds the hook; h5p-php-library pull request #12 fixed the same', 'comment'],
    ["// H5P's pull request #77 changed the editor", 'comment'],
    ['// lumieducation/h5p-nodejs-library PR #4200 and the ltijs PR #212', 'comment'],
    [
      '- Lumi PR #4011 and h5p-php-library PR #200 changed the same, as did ltijs pull request #12',
      'document',
    ],
  ])('[DOC-016] lets %j pass', (text, kind) => {
    expect(pullRequests(text, kind)).toEqual([]);
  });

  it.each([
    ['// see PR #67; The last PR, #66, came first', ['PR #67', 'PR, #66']],
    ['Merged PR #67 and our pull request #68.', ['PR #67', 'pull request #68']],
    ['The S6 PR #18 carried it.', ['PR #18']],
    ['the follow-up PR #21 and the docs-only PR #64', ['PR #21', 'PR #64']],
    ['Security PR #21, Dependabot PR #33 and Draft PR #12', ['PR #21', 'PR #33', 'PR #12']],
    ['the Canvas PR #70 and the WCAG PR #40', ['PR #70', 'PR #40']],
  ])('[DOC-016] still counts this project’s pull request in %j', (text, expected) => {
    expect(pullRequests(text, 'comment')).toEqual(expected);
  });
});
