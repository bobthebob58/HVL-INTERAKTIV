/**
 * Tests of Markdown that code reads (the studio content's guide and portfolio templates, and test fixtures): the
 * comment-only proof compares it like code, so only a `<!-- … -->` note that every reader drops may change, and a
 * file added, deleted or renamed fails. Other Markdown stays a document.
 *
 * Spec: DOC-016
 */
import { afterAll, describe, expect, it } from 'vitest';
import { commentOnlyProblems } from '../commentOnly.mjs';
import { commit, git, removeCommentOnlyRepos, repository, write } from './commentOnlyRepo.mjs';

afterAll(removeCommentOnlyRepos);

const TEMPLATE = 'content/mappe/template.nn.md';
const FIXTURE_TEMPLATE = 'apps/server/test/fixtures/studio-content/mappe-fixture/mappe/template.nn.md';
const GUIDE = 'content/laeringsdesign/guide.nn.md';
const TEMPLATE_TEXT = [
  '<!--',
  '  A note for editors, kept short.',
  '-->',
  '',
  '# Mappe',
  '',
  '{{forfattar}} · {{dato}}',
  '',
  '<!-- one more note -->',
  'Text.',
  '',
].join('\n');

/** A repository whose base also holds the Markdown files code reads, and a guide for people. */
function contentRepository() {
  const { root } = repository();
  write(root, TEMPLATE, TEMPLATE_TEXT);
  write(root, FIXTURE_TEMPLATE, TEMPLATE_TEXT);
  write(root, GUIDE, '# Rettleiing\n\n{{phase-matrix}}\n\n{{pattern-catalogue}}\n');
  write(root, 'content/mappe/README.md', '# The portfolio template\n');
  write(root, 'apps/server/test/fixtures/content/README.md', '# Fixtures\n\n- positive-a.json\n');
  write(root, 'apps/server/test/fixtures/README.md', '# Test fixtures\n');
  return { root, base: commit(root) };
}

describe('[DOC-016] Markdown that code reads is compared like code', () => {
  it('[DOC-016] a reworded note in a portfolio template passes when it keeps its lines', () => {
    // Arrange
    const { root, base } = contentRepository();
    const reworded = TEMPLATE_TEXT.replace('kept short.', 'kept out of the portfolio.').replace(
      'one more note',
      'a second note, reworded',
    );
    write(root, TEMPLATE, reworded);
    write(root, FIXTURE_TEMPLATE, reworded);
    commit(root);
    // Act
    const result = commentOnlyProblems({ root, base });
    // Assert
    expect(result).toMatchObject({ problems: [], documents: [], compared: 2 });
  });

  it('[DOC-016] a change outside the notes, or a note with one line more, fails', () => {
    // Arrange
    const { root, base } = contentRepository();
    write(root, TEMPLATE, TEMPLATE_TEXT.replace('{{forfattar}} · {{dato}}', '{{forfatar}}'));
    write(root, FIXTURE_TEMPLATE, TEMPLATE_TEXT.replace('kept short.', 'kept out\n  of the portfolio.'));
    commit(root);
    // Act
    const { problems } = commentOnlyProblems({ root, base });
    // Assert
    expect(problems.map(({ file }) => file)).toEqual([FIXTURE_TEMPLATE, TEMPLATE]);
    expect(problems[0].problem).toMatch(/^the text its readers use differs near line 5: /);
    expect(problems[1].problem).toMatch(/^the text its readers use differs near line 7: .*«\{\{forfatar\}\}/);
  });

  it('[DOC-016] the guide keeps no note at all, because its reader refuses HTML: any change fails', () => {
    // Arrange
    const { root, base } = contentRepository();
    write(root, GUIDE, '<!-- a note -->\n# Rettleiing\n\n{{phase-matrix}}\n\n{{pattern-catalogue}}\n');
    commit(root);
    // Act
    const { problems } = commentOnlyProblems({ root, base });
    // Assert
    expect(problems).toEqual([
      { file: GUIDE, problem: expect.stringMatching(/^the text its readers use differs near line 1: /) },
    ]);
  });

  it('[DOC-016] a fixture README a test reads is data; a guide for people is a document', () => {
    // Arrange
    const { root, base } = contentRepository();
    write(root, 'apps/server/test/fixtures/content/README.md', '# Fixtures\n\n- positive-b.json\n');
    write(root, 'apps/server/test/fixtures/README.md', '# Test fixtures, reworded\n');
    write(root, 'content/mappe/README.md', '# The portfolio template, reworded\n');
    commit(root);
    // Act
    const result = commentOnlyProblems({ root, base });
    // Assert
    expect(result.problems.map(({ file }) => file)).toEqual(['apps/server/test/fixtures/content/README.md']);
    expect(result.documents).toEqual(['apps/server/test/fixtures/README.md', 'content/mappe/README.md']);
  });

  it('[DOC-016] adding, deleting or renaming Markdown that code reads fails', () => {
    // Arrange
    const { root, base } = contentRepository();
    write(root, 'content/mappe/template.en.md', TEMPLATE_TEXT);
    git(root, 'rm', '--quiet', GUIDE);
    git(root, 'mv', FIXTURE_TEMPLATE, FIXTURE_TEMPLATE.replace('template.nn.md', 'template.nb.md'));
    commit(root);
    // Act
    const { problems } = commentOnlyProblems({ root, base });
    // Assert
    expect(problems).toEqual([
      {
        file: 'apps/server/test/fixtures/studio-content/mappe-fixture/mappe/template.nb.md',
        problem: 'added: Markdown that code reads, not proven to be comments only',
      },
      {
        file: FIXTURE_TEMPLATE,
        problem: 'deleted: Markdown that code reads, not proven to be comments only',
      },
      { file: GUIDE, problem: 'deleted: Markdown that code reads, not proven to be comments only' },
      {
        file: 'content/mappe/template.en.md',
        problem: 'added: Markdown that code reads, not proven to be comments only',
      },
    ]);
  });
});
