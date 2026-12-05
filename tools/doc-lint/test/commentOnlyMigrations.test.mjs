/**
 * Tests of database migrations in the comment-only proof tool: a migration that has run must never change, so any
 * change to one fails, its comments included, and `--allow` cannot let it through; the history check does not read
 * them. The role scripts beside them are read by the SQL reader like any other source file.
 *
 * Spec: DOC-016
 */
import { afterAll, describe, expect, it } from 'vitest';
import { commentOnlyProblems } from '../commentOnly.mjs';
import { commentsOf } from '../lib/sourceComments.mjs';
import { commit, removeCommentOnlyRepos, repository, write } from './commentOnlyRepo.mjs';

afterAll(removeCommentOnlyRepos);

const MIGRATION = 'apps/server/prisma/migrations/20261201120000_content_archive/migration.sql';
const LOCK = 'apps/server/prisma/migrations/migration_lock.toml';
const ROLES = 'apps/server/prisma/roles/01-roles.sql';
const SQL = '-- The archive column.\nALTER TABLE "Content" ADD COLUMN "archivedAt" TIMESTAMP(3);\n';
const REFUSED = 'a database migration that has run must never change, not even in its comments';

/** The result of a change that rewords the first comment of each named file. */
function rewordedIn(paths, allowedData = []) {
  const { root } = repository();
  [MIGRATION, ROLES].forEach((path) => write(root, path, SQL));
  write(root, LOCK, '# Do not edit.\nprovider = "postgresql"\n');
  const base = commit(root);
  paths.forEach((path) =>
    write(
      root,
      path,
      path === LOCK ? '# Never edit.\nprovider = "postgresql"\n' : SQL.replace('The archive', 'The archived'),
    ),
  );
  commit(root);
  return commentOnlyProblems({ root, base, allowedData });
}

describe('[DOC-016] database migrations never change', () => {
  it('[DOC-016] a reworded comment in a migration fails, and so does any other file in the folder', () => {
    expect(rewordedIn([MIGRATION, LOCK]).problems).toEqual([
      { file: MIGRATION, problem: `modified: ${REFUSED}` },
      { file: LOCK, problem: `modified: ${REFUSED}` },
    ]);
  });

  it('[DOC-016] --allow cannot let a migration through', () => {
    const { problems } = rewordedIn([MIGRATION], ['apps/server/prisma/migrations/']);
    expect(problems).toEqual([{ file: MIGRATION, problem: `modified: ${REFUSED}` }]);
  });

  it('[DOC-016] a reworded comment in a role script passes: the SQL reader compares its code', () => {
    expect(rewordedIn([ROLES])).toMatchObject({ problems: [], compared: 1 });
  });

  it('[DOC-016] the history check does not read a migration, and reads a role script', () => {
    expect(commentsOf(MIGRATION, SQL)).toBeNull();
    expect(commentsOf(ROLES, SQL)).toEqual([
      { line: 1, text: '-- The archive column.', directive: false, code: false },
    ]);
  });
});
