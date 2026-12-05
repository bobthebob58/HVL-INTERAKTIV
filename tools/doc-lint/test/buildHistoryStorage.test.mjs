/**
 * Tests of a verb of keeping before «in S3» (D-206): it names the storage service only with a stored thing in its
 * clause (a file, a package, an attachment, a thumbnail, a PDF, an export, a dump, an object, content or media), even
 * one at the start of a long clause, which the five words before «in» alone would miss; without one, «kept in S3»
 * names the third build session. «content» counts as a stored thing only there, so a clause about the content studio
 * or content routes that came «in S3» still names the session.
 *
 * Spec: DOC-016
 */
import { describe, expect, it } from 'vitest';
import { historyIn } from '../lib/buildHistoryForms.mjs';

const sessions = (text) =>
  historyIn(text, 'document')
    .filter((match) => match.form === 'session')
    .map((match) => match.text);

describe('[DOC-016] a verb of keeping before «in S3»', () => {
  it.each([
    'The bridge was kept in S3.',
    'The wording was saved in S3, and the review read it.',
    'This rule lives in S3; the next session moved it.',
  ])('[DOC-016] without a stored thing, counts the session in %j', (text) => {
    expect(sessions(text)).toEqual(['S3']);
  });

  it.each([
    'Every package that a teacher adds through the editor is stored in S3.',
    'Every attachment a learner sends with the form is held in S3.',
    'The content that the authors write is kept in S3.',
    'Each PDF a teacher makes from the planner is saved in S3.',
    'Every thumbnail the player shows for a video lives in S3.',
  ])('[DOC-016] with a stored thing early in its clause, lets the storage service in %j pass', (text) => {
    expect(sessions(text)).toEqual([]);
  });
});

describe('[DOC-016] «content» names a stored thing only for a verb of keeping', () => {
  it.each([
    'The content studio was added in S3.',
    'The H5P content view was built in S3.',
    'The content routes came in S3.',
  ])('[DOC-016] counts the session after «in» in %j', (text) => {
    expect(sessions(text)).toEqual(['S3']);
  });
});
