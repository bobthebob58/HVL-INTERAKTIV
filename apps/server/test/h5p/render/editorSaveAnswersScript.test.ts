/**
 * Unit tests of how a refused save goes on (src/h5p/render/client/editorSaveAnswers.js) in a simulated document: each
 * choice at the question about a newer stored version, and two questions in turn with every answer kept until the save
 * is stored or the author cancels (D-248, D-093). The question about learners' progress alone:
 * ./editorSaveChoiceScript.test.ts.
 *
 * Spec: PROD-013, UD-006, UD-013
 */
import { describe, expect, it } from 'vitest';
import { saveChoiceMessages } from '../../../src/learningDesign/safeEditing/saveChoiceMessages.js';
import { saveOutdatedMessages } from '../../../src/learningDesign/safeEditing/saveOutdatedMessages.js';
import { answerRefusal, CONTENT, outdated, RESET_NEEDED } from './saveQuestions.js';

const RESET = saveChoiceMessages('nn', false);
const TEXTS = saveOutdatedMessages('nn', false);
const [NEWER, PROGRESS] = ['hvl-save-outdated', 'hvl-save-choice'];
/** The requests, each with what it was sent with. */
const sentWith = (requests: unknown[]) =>
  requests.map((r) => {
    const { basedOn, confirmLearnerStateReset } = (r as { answers: Record<string, unknown> }).answers;
    return [basedOn, confirmLearnerStateReset];
  });

describe('[PROD-013] the answers to a refused save', () => {
  it('[PROD-013] «Lagre likevel» resends the same content for the version asked about, and says what it replaced', async () => {
    // Act
    const { asked, requests, settled, saved, announced } = await answerRefusal(outdated('f2'), {
      choices: ['anyway'],
    });
    // Assert
    expect(asked).toEqual([NEWER]);
    expect(requests).toEqual([{ content: CONTENT, answers: { basedOn: 'f2', savedAnyway: true } }]);
    expect(announced).toEqual([
      ['', 0],
      ['held', 0],
      [TEXTS.saving, 0],
    ]);
    expect(saved).toEqual([{ contentId: 'copy-1', stored: 'f9' }]);
    expect(settled).toEqual([[TEXTS.savedAnyway]]);
  });

  it('[PROD-013] «Lagre som ny versjon» saves a copy and has it opened; «Avbryt» sends nothing', async () => {
    // Act
    const copied = await answerRefusal(outdated('f2'), { choices: ['copy'] });
    const cancelled = await answerRefusal(outdated('f2'), { choices: ['cancel'] });
    const inCanvas = await answerRefusal(outdated('f2'), { choices: ['copy'], inCanvas: true });
    // Assert
    expect(copied.saved).toEqual(['as a new version']);
    expect([copied.requests, copied.settled]).toEqual([['copy'], [[TEXTS.savedAsCopy]]]);
    expect(copied.posted).toEqual([{ type: 'hvli:content-copied', contentId: 'copy-1' }]);
    for (const nothing of [cancelled, inCanvas])
      expect([nothing.requests, nothing.settled]).toEqual([[], [[TEXTS.cancelled, {}]]]);
  });

  it('[PROD-013] a third save in between asks again, about the version it stored', async () => {
    const { asked, requests } = await answerRefusal(outdated('f2'), {
      choices: ['anyway', 'anyway'],
      refusals: [outdated('f3')],
    });
    expect(asked).toEqual([NEWER, NEWER]);
    expect(sentWith(requests)).toEqual([
      ['f2', undefined],
      ['f3', undefined],
    ]);
  });

  it.each([
    ['a newer version first', outdated('f2'), ['anyway', 'reset'], RESET_NEEDED, [NEWER, PROGRESS], 'f2'],
    ['the progress first', RESET_NEEDED, ['reset', 'anyway'], outdated('f2'), [PROGRESS, NEWER], 'f1'],
  ] as const)(
    '[PROD-013] asks both questions in turn and keeps the first answer (%s)',
    async (_order, refusal, choices, next, questions, firstBasedOn) => {
      // Act
      const { asked, requests, settled, announced } = await answerRefusal(refusal, {
        choices,
        refusals: [next],
      });
      // Assert
      expect(asked).toEqual(questions);
      expect(sentWith(requests)[0]?.[0]).toBe(firstBasedOn);
      expect(sentWith(requests)[1]).toEqual(['f2', true]);
      expect(settled).toEqual([[`${TEXTS.savedAnyway} ${RESET.resetAndSaved}`]]);
      // WHY: the status region is empty while the second question stands, and not still «Lagrar …».
      expect(announced.filter(([text]) => text === '')).toEqual([
        ['', 0],
        ['', 1],
      ]);
    },
  );

  it('[PROD-013] «Avbryt» at the second question ends it, and only the outcome is told', async () => {
    const { requests, settled, saved } = await answerRefusal(outdated('f2'), {
      choices: ['anyway', 'cancel'],
      refusals: [RESET_NEEDED],
    });
    expect([requests.length, saved, settled]).toEqual([1, [], [[RESET.cancelled, {}]]]);
  });

  it('[UD-013] a retry that is refused for another reason, or fails, settles with the reason or the plain failure', async () => {
    // Arrange
    const busy = { statusText: 'Ikkje lagra enno.', openErrors: [] };
    // Act
    const refused = await answerRefusal(outdated('f2'), { choices: ['anyway'], refusals: [busy] });
    const offline = new Error('net');
    const copy = await answerRefusal(outdated('f2'), { choices: ['copy'], refusals: [offline] });
    const out = { statusText: 'Ikkje lagra: du er logga ut.', openErrors: [], signedOut: true };
    const signedOut = await answerRefusal(outdated('f2'), { choices: ['copy'], refusals: [out] });
    // Assert
    expect(refused.settled).toEqual([[busy.statusText, busy]]);
    expect(copy.settled).toEqual([['Feil.', offline]]);
    expect(signedOut.settled).toEqual([[out.statusText, out]]);
  });
});
