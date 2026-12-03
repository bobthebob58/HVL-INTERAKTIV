/**
 * Tests the list «Ting å sjå på att» (D-200) when a task goes wrong in the three types whose recorded runs had every
 * task right: P1's recorded statements of a Kurspresentasjon, an Interaktiv bok (its task inside a chapter) and an
 * Interaktiv video, with each task's score set below full. The video's recording ends before the video does, so its
 * end is the activity's own `completed` taken from the Kurspresentasjon's recording, with its score set to 0 of its
 * own maximum.
 *
 * Spec: PROD-019, H5P-009
 */
// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { p1Fixture, type Statement } from './support/bridgeDocument.js';
import { openReviewDocument } from './support/reviewDocument.js';

const INTRO = 'Desse oppgåvene var ikkje heilt rette. Sjå på dei ein gong til:';
const LISTED = 'Under aktiviteten står no ei liste over oppgåver å sjå på att.';

/** The verb of a statement, without its address. */
const verbOf = (statement: Statement) =>
  String((statement.verb as { id?: string })?.id)
    .split('/')
    .pop();

/** A copy of `statement` whose score is `raw` of its maximum. */
function scored(statement: Statement, raw: number): Statement {
  const copy = structuredClone(statement) as {
    result?: { score?: { raw: number; max: number; scaled?: number } };
  };
  const score = copy.result?.score;
  if (score) Object.assign(score, { raw, scaled: raw / score.max });
  return copy as Statement;
}

/** Plays the first view of a type's recording with every task wrong, ended by `end` when the recording has none. */
async function playWrong(type: string, end?: Statement) {
  const fixture = p1Fixture(type);
  const page = openReviewDocument({ mainLibrary: fixture.library });
  for (const { view, statement } of fixture.statements) {
    if (view !== 1) continue;
    const id = String((statement.object as { id?: unknown } | undefined)?.id);
    const isRootEnd = verbOf(statement) === 'completed' && !id.includes('?');
    page.dispatch(verbOf(statement) === 'answered' || isRootEnd ? scored(statement, 0) : statement);
  }
  if (end) page.dispatch(end);
  await page.settle();
  return page;
}

describe('[PROD-019] a wrong task in a Kurspresentasjon, an Interaktiv bok and an Interaktiv video (D-200)', () => {
  it.each([
    [
      'H5P.CoursePresentation',
      'Studentane tek ein kort quiz før samlinga. Kva bør læraren gjere med resultata?',
    ],
    [
      'H5P.InteractiveBook',
      'Ein student har skrive ein refleksjon etter samlinga. Kva for ei tilbakemelding hjelper studenten best vidare?',
    ],
  ])('[PROD-019] a %s lists its wrong task by its question at its own end', async (type, question) => {
    // Act
    const page = await playWrong(type);
    // Assert
    expect([page.shown()?.lines, page.shown()?.tasks.map((task) => task.text), page.announced()]).toEqual([
      [INTRO],
      [question],
      LISTED,
    ]);
  });

  it('[PROD-019] an Interaktiv video lists its wrong task when the video reports its end', async () => {
    // Arrange
    const ending = p1Fixture('H5P.CoursePresentation').statements.find(
      ({ view, statement }) => view === 1 && verbOf(statement) === 'completed',
    );
    // Act
    const page = await playWrong('H5P.InteractiveVideo', scored(ending?.statement ?? {}, 0));
    // Assert
    expect(page.shown()?.tasks.map((task) => task.text)).toEqual([
      'Videoen seier at undervegsvurdering er tilbakemelding medan læringa held på. Kvifor er det nyttig at ' +
        'tilbakemeldinga kjem undervegs?',
    ]);
  });
});
