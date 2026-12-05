/**
 * Tests of the steps of a described procedure (D-206): in a block that numbers its steps «(1)», «(2)», «(3)», or in a
 * Markdown list numbered «1.», «2.» or «1)», «2)», a step of those numbers, hyphenated or not, is the procedure's own
 * and passes, unless the words around it say it is a build step («Fixed in», «since», a session label, «review» or a
 * verb of building after it). The sample is the key-rotation procedure of the server's settings, copied into a tree
 * as a shell script's comments; a build step beside it still counts.
 *
 * Spec: DOC-016
 */
import { afterAll, describe, expect, it } from 'vitest';
import { historyIn } from '../lib/buildHistoryForms.mjs';
import { checkHistory, makeHistoryRepo } from './buildHistoryRepo.mjs';
import { ROTATIONS } from './buildHistoryRotations.mjs';
import { removeTempRepos } from './tempRepo.mjs';

afterAll(removeTempRepos);

const steps = (text, kind = 'comment') =>
  historyIn(text, kind)
    .filter((match) => match.form === 'step')
    .map((match) => match.text);
// WHY: the check reads this file too, so a list of twelve numbered items is put together here.
const TWELVE = Array.from({ length: 12 }, (_, i) => `(${i + 1}) item`).join(', ');

describe('[DOC-016] the steps of a described procedure', () => {
  it.each(ROTATIONS.map((block) => [block.split('\n')[0], block]))(
    '[DOC-016] no step of the procedure under %j counts',
    (_first, block) => {
      expect(steps(block)).toEqual([]);
    },
  );

  it('[DOC-016] in a tree, the rotation procedures pass the check', () => {
    const root = makeHistoryRepo({
      'deploy/keys.sh': `#!/bin/sh\n${ROTATIONS.join('\nexit 0\n')}\nexit 0\n`,
    });
    expect(checkHistory(root)).toEqual([]);
  });

  it('[DOC-016] a build step beside a procedure, or a hyphenated step without one, still counts', () => {
    // Arrange
    const beside = '# Rotate: (1) add the key; (2) move it first; (3) remove the old one. Added in step 7.';
    const alone = '# the step-2 review found it';
    const larger = '# (1) add the key; (2) restart; the step-3 review added this';
    // Act
    const found = [beside, alone, larger].map((text) => steps(text));
    // Assert
    expect(found).toEqual([['step 7'], ['step-2'], ['step-3']]);
  });

  it('[DOC-016] a block without a numbered procedure is not one: «(1)» alone does not make one', () => {
    expect(steps('# see (1) below; the step-2 restart came later')).toEqual(['step-2']);
  });
});

describe('[DOC-016] a build cue beside a numbered procedure', () => {
  it.each([
    ['// Two things matter: (1) the cookie, (2) the header. Fixed in step 2.', 'comment', ['step 2']],
    [`The list: ${TWELVE}. Built in step 11.`, 'document', ['step 11']],
    [
      '# (1) add the key; (2) move it; (3) remove it. Since step 2 the ring is read twice.',
      'comment',
      ['step 2'],
    ],
    ['# (1) add the key; (2) move it; (3) remove it; the step 2 review found it.', 'comment', ['step 2']],
    ['1. add the key;\n2. move it first;\n3. remove it, as S6 step 2 builds it.', 'document', ['step 2']],
  ])('[DOC-016] makes the step a build step in %j', (text, kind, expected) => {
    expect(steps(text, kind)).toEqual(expected);
  });
});

describe('[DOC-016] a procedure numbered as a Markdown list', () => {
  it.each([
    [
      'Rotate the key in three steps:\n\n1. add;\n2. move;\n3. remove the old key 13 months after the last step-2 restart.',
      'document',
    ],
    [
      'Rotate:\n\n1) add the key;\n2) move it;\n3) remove the old key after the last step-2 restart.',
      'document',
    ],
    [
      '1. add the key and restart;\n\n2. move it first and restart;\n\n3. remove it a month\n   after the step-2 restart.',
      'document',
    ],
    ['# Rotate:\n# 1. add the key;\n# 2. move it;\n# 3. remove it after the last step-2 restart.', 'comment'],
  ])('[DOC-016] lets the procedure step in %j pass', (text, kind) => {
    expect(steps(text, kind)).toEqual([]);
  });

  it.each([
    ['1. add the key;\n2. move it.\n\nThe step-2 restart came later.', ['step-2']],
    ['1. add the key;\n2. move it;\n3. remove it after the step-4 restart.', ['step-4']],
    ['- add the key;\n- move it after the step-2 restart.', ['step-2']],
  ])('[DOC-016] still counts the step outside the list, or beyond it, in %j', (text, expected) => {
    expect(steps(text, 'document')).toEqual(expected);
  });
});
