/**
 * Tests of the owner form of the buildHistory check (D-206): the repository owner credited with a decision or a
 * request counts in any tense and shape (the perfect tense, «at the request of the owner», a bullet or table cell
 * that opens with it, the owner with a date in brackets, a phrase that wraps onto a comment or quote line, words that
 * stand between the possessive and the noun, «the owner's merge» and «the owner merged»), a decision or request even
 * with a present-tense verb after it, while the owner named in a present-tense rule
 * («the owner's merge approves it»), the owner of an activity, and a verb such as «try» or «merge» after another
 * noun, pass.
 *
 * Spec: DOC-015, DOC-016
 */
import { describe, expect, it } from 'vitest';
import { historyIn } from '../lib/buildHistoryForms.mjs';

const owners = (text, kind) =>
  historyIn(text, kind)
    .filter((match) => match.form === 'owner')
    .map((match) => match.text.replace(/\s+/g, ' '));

describe('[DOC-015] the owner credited with a decision or a request', () => {
  it.each([
    [
      'The owner has decided that the pilot starts with ten teachers; at the request of the owner the brief lists them.',
      'document',
      ['The owner has decided', 'request of the owner'],
    ],
    ['// the owner has asked for plain dates', 'comment', ['the owner has asked']],
    ['- Owner decided: the README keeps no status.', 'document', ['Owner decided']],
    ['| Owner decision | the README keeps no status |', 'document', ['Owner decision']],
    ["> Kept for testers (at the owner's\n> request).", 'document', ["the owner's request"]],
    ["/**\n * Kept for testers (at the owner's\n * request).\n */", 'comment', ["the owner's request"]],
    [
      "/**\n * kept (D-123, the owner's\n *      decision of the same day)\n */",
      'comment',
      ["the owner's decision"],
    ],
    ['# Grouped by ecosystem (SEC-007; owner, 2026-10-28)', 'comment', ['owner']],
    ['// the help page keeps both names (the owner, 2026-12-03)', 'comment', ['the owner']],
    ["/** Why: the owner's mock-ups give each activity card an icon */", 'comment', ["the owner's mock-ups"]],
    [
      "/* WHY: white on blue and outlined, as the owner's mock-up draws them. */",
      'comment',
      ["the owner's mock-up"],
    ],
    ["# then refuses (owner's first try).", 'comment', ["owner's first try"]],
    [
      '| R4 | Shown only over k learners | D-106; kept by the owner on 2026-11-22 (D-138) |',
      'document',
      ['by the owner'],
    ],
    ["// kept by the owner's own later decision", 'comment', ["the owner's own later decision"]],
    [
      "As the owner's two colour mock-ups show, the cards are round.",
      'document',
      ["the owner's two colour mock-ups"],
    ],
    ["# then refuses (the owner's second quick try)", 'comment', ["the owner's second quick try"]],
    ["The owner's merge of the branch ended the review.", 'document', ["The owner's merge"]],
    ['The owner merged pull request #70 into main.', 'document', ['The owner merged']],
    ['// the repository owner merged both', 'comment', ['the repository owner merged']],
    ["The owner's decision settles which colour the cards take.", 'document', ["The owner's decision"]],
    ["// the owner's request decides the order", 'comment', ["the owner's request"]],
    ["The owner's later merge closed it.", 'document', ["The owner's later merge"]],
  ])('[DOC-015] finds %j', (text, kind, expected) => {
    expect(owners(text, kind)).toEqual(expected);
  });

  it.each([
    "A new dependency needs the owner's approval in its pull request.",
    "The repository is mirrored from an account of the owner's choice.",
    "The owner can archive the activity; only the activity's owner may restore it.",
    'The repository owner approves every plan and merges every pull request.',
    '| Who | Repository owner, until a maintainer is named |',
    "Changes wait for the owner's go-ahead, and nothing is merged without the owner's approval.",
    '| Core changes | None of these is tagged. | Owner decision: pin 1.28.0 exactly (spec wording) or wait for 1.28.1. |',
    "A release needs the owner's written approval before it is tagged.",
    'The owner merges a pull request once its checks are green.',
    "A small fix goes straight to a pull request, and the owner's merge approves it.",
    "Anything else is planned first; the owner's merge is the approval.",
    "If the owner's save will try again, the lock is renewed.",
    "The owner's script tries twice; the owner's job may try a third time.",
    "When the owner's branches merge, the job runs.",
  ])('[DOC-015] lets %j pass', (text) => {
    expect(owners(text, 'document')).toEqual([]);
  });
});
