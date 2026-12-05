/**
 * Tests of the files whose lines are pinned in the comment-only proof tool: a test may pin the line numbers of a
 * fixture it reads, and the studio content's loader reports problems by line, so a comment that moves the code of a
 * fixture or of YAML under content/ to another line fails, while a comment reworded on the same lines passes. Other
 * YAML, such as a workflow or a compose file, may gain or lose comment lines.
 *
 * Spec: DOC-016
 */
import { afterAll, describe, expect, it } from 'vitest';
import { commentOnlyProblems } from '../commentOnly.mjs';
import { commit, removeCommentOnlyRepos, repository, write } from './commentOnlyRepo.mjs';

afterAll(removeCommentOnlyRepos);

const FIXTURE = 'apps/server/test/fixtures/studio-content/repeated-key/laeringsdesign/phases.yaml';
const CONTENT = 'content/laeringsdesign/phases.yaml';
const WORKFLOW = '.github/workflows/ci.yml';
const COMPOSE = 'docker-compose.yml';
const NOTE = '# Fixture: the etterarbeid label gives nn twice. See ../../README.md.';
const YAML = [NOTE, 'phases:', '  - key: etterarbeid', '    label:', '      nn: Etterarbeid', ''].join('\n');
const WRAPPED = '# Fixture: the etterarbeid (follow-up work) label gives nn twice.\n# See ../../README.md.';
const REWORDED = '# Fixture: the etterarbeid (follow-up work) label gives nn twice; see the README.';

/** The problems of a change that writes `note` in place of the first comment of each named file; null removes it. */
function problemsAfter(note, ...paths) {
  const { root } = repository();
  [FIXTURE, CONTENT, WORKFLOW, COMPOSE].forEach((path) => write(root, path, YAML));
  const base = commit(root);
  paths.forEach((path) => write(root, path, YAML.replace(note === null ? `${NOTE}\n` : NOTE, note ?? '')));
  commit(root);
  return commentOnlyProblems({ root, base });
}

describe('[DOC-016] fixtures and content keep their line numbers', () => {
  it('[DOC-016] a comment wrapped onto a second line in a fixture fails: its code moves down a line', () => {
    expect(problemsAfter(WRAPPED, FIXTURE).problems).toEqual([
      {
        file: FIXTURE,
        problem: expect.stringMatching(
          /^the code moved from line 2 to line 3 at «.+»: a test may pin the lines of a fixture, not proven to be comments only$/,
        ),
      },
    ]);
  });

  it('[DOC-016] a comment reworded on the same line of a fixture passes', () => {
    expect(problemsAfter(REWORDED, FIXTURE)).toMatchObject({ problems: [], compared: 1 });
  });

  it('[DOC-016] a comment line added or removed above code in the studio content fails: its loader names lines', () => {
    // Act
    const added = problemsAfter(WRAPPED, CONTENT).problems;
    const removed = problemsAfter(null, CONTENT).problems;
    // Assert
    expect(added).toEqual([
      {
        file: CONTENT,
        problem:
          'the code moved from line 2 to line 3 at «phases:»: the content loader reports problems by line, ' +
          'not proven to be comments only',
      },
    ]);
    expect(removed).toHaveLength(1);
    expect(problemsAfter(REWORDED, CONTENT)).toMatchObject({ problems: [], compared: 1 });
  });

  it('[DOC-016] the same wrapped comment in a workflow or a compose file passes: nothing reads their lines', () => {
    expect(problemsAfter(WRAPPED, WORKFLOW, COMPOSE)).toMatchObject({ problems: [], compared: 2 });
  });

  it('[DOC-016] a fixture whose code changes fails on its code first', () => {
    const { problems } = problemsAfter(`${NOTE}\nextra: 1`, FIXTURE);
    expect(problems).toEqual([
      { file: FIXTURE, problem: expect.stringMatching(/^the code differs near line 2: /) },
    ]);
  });
});
