/**
 * Tests that the list «Ting å sjå på att» (D-200) takes the same statement for the activity's own end as the xAPI
 * bridge does (`isRoot` of src/xapiStatements.js): every statement P1 recorded, read as a finish after a wrong task,
 * opens the list exactly when the bridge calls it the activity's own.
 *
 * Spec: PROD-019, LTI-010
 */
// @vitest-environment node
import { readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CONTENT_ID, openBridgeDocument, p1Fixture, type Statement } from './support/bridgeDocument.js';
import { openReviewDocument, taskAnswer } from './support/reviewDocument.js';

describe('[PROD-019] the activity itself, as the xAPI bridge sees it (D-115, D-200)', () => {
  const FIXTURES = readdirSync(new URL('../../../apps/server/test/fixtures/xapi/', import.meta.url))
    .filter((name) => name.endsWith('.json'))
    .map((name) => name.replace(/\.json$/, ''));
  const isRoot = (statement: Statement): boolean => {
    const bridge = openBridgeDocument();
    const rules = (
      bridge.dom.window as unknown as {
        hvliXapiStatements: { isRoot: (s: Statement, id: string) => boolean };
      }
    ).hvliXapiStatements;
    return rules.isRoot(statement, CONTENT_ID);
  };

  it('[PROD-019] every recorded statement, read as a finish, opens the list exactly when the bridge calls it the root', () => {
    // Arrange
    const statements = FIXTURES.flatMap((type) => p1Fixture(type).statements.map((entry) => entry.statement));
    // Act
    const disagreements = statements.flatMap((statement) => {
      const finish = { ...statement, verb: { id: 'http://adlnet.gov/expapi/verbs/completed' } };
      const page = openReviewDocument();
      page.dispatch(taskAnswer('wrong', 0, 1, { question: '<p>Feil</p>' }));
      page.dispatch(finish);
      const opened = page.shown() !== null;
      return opened === isRoot(finish)
        ? []
        : [`${String((statement.object as { id?: unknown }).id)}: ${opened}`];
    });
    // Assert
    expect(statements.length).toBeGreaterThan(40);
    expect(disagreements).toEqual([]);
  });
});
