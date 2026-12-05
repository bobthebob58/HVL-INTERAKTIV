/**
 * Tests of how the owner form reads the words around the repository owner's possessive (D-206): a verb between the
 * possessive and the noun ends the phrase, so the noun after it is not the owner's; a modal or helping verb, a verb
 * of need or a present-tense verb ending in a single «s» («lists», «holds», «lacks») is such a verb, and a word of
 * acting on a file ends it only before «request», so «the owner's upload request» passes while
 * «the owner's archive decision» counts; and only a merge or an approval followed by what it does today is a rule
 * of the present. The owner as the subject of a verb is tested in ./buildHistoryOwnerActed.test.mjs.
 *
 * Spec: DOC-015, DOC-016
 */
import { describe, expect, it } from 'vitest';
import { historyIn } from '../lib/buildHistoryForms.mjs';

const owners = (text, kind = 'document') =>
  historyIn(text, kind)
    .filter((match) => match.form === 'owner')
    .map((match) => match.text.replace(/\s+/g, ' '));

describe("[DOC-015] the words between the owner's possessive and the noun", () => {
  it.each([
    "The owner's account needs approval before it can publish.",
    "If the owner's save will try again, the lock is renewed.",
    "The owner's upload request is refused when the file is too large.",
    "The owner's pull request is reviewed by a second person.",
    "The owner's request-id header is logged.",
    "The owner's try-out copy is kept for a day.",
    "The owner's account must request a new key; the owner's job is approval-free.",
  ])('[DOC-015] lets %j pass', (text) => {
    expect(owners(text)).toEqual([]);
  });

  it.each([
    "The owner's page lists requests from co-authors.",
    "The owner's inbox holds every request.",
    "The owner's account lacks approval.",
    "The owner's account receives approval by mail.",
    "The owner's form shows request details.",
  ])('[DOC-015] lets a present-tense verb end the phrase in %j', (text) => {
    expect(owners(text)).toEqual([]);
  });

  it.each([
    ["// kept by the owner's own later decision", ["the owner's own later decision"]],
    ["// as the owner's phone mock-up draws them", ["the owner's phone mock-up"]],
    ["// the owner's two colour mock-ups", ["the owner's two colour mock-ups"]],
    [
      "// the owner's access request and the owner's status decision",
      ["the owner's access request", "the owner's status decision"],
    ],
    [
      "// the owner's analytics request and the owner's canvas decision",
      ["the owner's analytics request", "the owner's canvas decision"],
    ],
  ])('[DOC-015] still finds %j', (text, expected) => {
    expect(owners(text, 'comment')).toEqual(expected);
  });

  it.each([
    ["// the archive rule follows the owner's archive decision", ["the owner's archive decision"]],
    ["// the owner's export decision", ["the owner's export decision"]],
    [
      "// the owner's launch choice and the owner's publish wish",
      ["the owner's launch choice", "the owner's publish wish"],
    ],
  ])(
    '[DOC-015] finds a word of acting on a file before a noun other than request in %j',
    (text, expected) => {
      expect(owners(text, 'comment')).toEqual(expected);
    },
  );
});

describe('[DOC-015] a rule of the present after a merge or an approval only', () => {
  it.each([
    ["The owner's go-ahead settles it.", ["The owner's go-ahead"]],
    ["The owner's decision settles which colour the cards take.", ["The owner's decision"]],
    ["The owner's choice decides the order.", ["The owner's choice"]],
    ["The owner's request is the answer.", ["The owner's request"]],
  ])('[DOC-015] finds %j', (text, expected) => {
    expect(owners(text)).toEqual(expected);
  });

  it.each([
    "A small fix goes straight to a pull request, and the owner's merge approves it.",
    "Anything else is planned first; the owner's merge is the approval.",
    "The owner's approval decides whether the step starts.",
  ])('[DOC-015] lets %j pass', (text) => {
    expect(owners(text)).toEqual([]);
  });
});
