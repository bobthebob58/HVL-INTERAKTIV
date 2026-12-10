/**
 * Tests the list «Ting å sjå på att» (D-200) on a real «Kolonne» that holds a Single Choice Set of two questions,
 * in full Chromium: one question answered wrong and one right, and the list names only the wrong one. The set
 * shuffles a question's alternatives and its statement scores the place on screen; the shuffle is fixed here so that
 * the right alternative is always shown second, so a list that took the statement's score as written would name
 * the right question and leave out the wrong one (D-151, D-209). A learner and an author previewing the activity
 * see the same list.
 *
 * Spec: PROD-019, H5P-009
 */
import { randomUUID } from 'node:crypto';
import type { Frame } from 'playwright-core';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { withSemanticDefaults } from '../../src/learningDesign/patterns/semanticDefaults.js';
import { describeWithFullChromium } from '../support/fullChromium.js';
import { describeWithRealPackages, packageExamples } from '../support/realPackages.js';
import { openRealTypesServer, type RealTypesServer } from '../support/realTypesPlayer.js';
import { describeWithServices } from '../support/services.js';
import { shownList } from './support/taskReviewPlay.js';
import { openXapiPlay } from './support/xapiCapture.js';
import { rootSent } from './support/xapiLearnerQuestions.js';

const PLAY_MS = 90_000;
/** The set's two questions; the first stored alternative is the right one (the set's rule). */
const FIRST = { question: 'Kva er formativ vurdering?', answers: ['Undervegs', 'Til slutt'] };
const SECOND = { question: 'Kven gjev framovermelding?', answers: ['Alle', 'Berre læraren'] };

/**
 * Fixes H5P's shuffle in every frame: an array comes back as a reversed copy, so the set shows its right alternative
 * last. WHY: a copy, as reversing in place would turn the order back each time the same list is shuffled again.
 * H5P.SingleChoiceSet 1.11 shuffles each question's alternatives with `H5P.shuffleArray` (scripts/single-choice.js),
 * which Core defines on `window.H5P` after this script has run. Runs after the capture's script
 * (./support/xapiCapture.ts), which also traps `window.H5P`.
 */
const REVERSED_SHUFFLE = `(() => {
  const reversed = (array) => (Array.isArray(array) ? array.slice().reverse() : array);
  const fix = (value) => {
    if (value && typeof value === 'object')
      Object.defineProperty(value, 'shuffleArray', { configurable: true, get: () => reversed, set: () => {} });
  };
  // WHY: the capture's script has made window.H5P an accessor already; this one passes every value on to it.
  const capture = Object.getOwnPropertyDescriptor(window, 'H5P');
  let h5p;
  Object.defineProperty(window, 'H5P', {
    configurable: true,
    enumerable: true,
    get: () => (capture?.get ? capture.get() : h5p),
    set: (value) => {
      if (capture?.set) capture.set(value);
      else h5p = value;
      fix(value);
    },
  });
  fix(window.H5P);
})();`;

/** Saves and publishes a «Kolonne» that holds the set, with the editor's defaults filled in. */
async function createSetColumn(server: RealTypesServer): Promise<string> {
  const library = (await packageExamples()).find((e) => e.library.startsWith('H5P.Column '))?.library;
  if (!library) throw new Error('no Column among the real packages');
  const set = {
    library: 'H5P.SingleChoiceSet 1.11',
    subContentId: randomUUID(),
    metadata: { title: 'Vurdering', license: 'U', contentType: 'Single Choice Set' },
    params: {
      choices: [FIRST, SECOND].map(({ question, answers }) => ({
        subContentId: randomUUID(),
        question: `<p>${question}</p>`,
        answers: answers.map((answer) => `<p>${answer}</p>`),
      })),
      // WHY: the set moves on by itself after an answer; short waits keep the play quick. No sound in a test.
      behaviour: { autoContinue: true, timeoutCorrect: 500, timeoutWrong: 500, soundEffectsEnabled: false },
    },
  };
  const { libraryManager } = server.tb.runtime.editor;
  const params = await withSemanticDefaults(
    { content: [{ useSeparator: 'auto', content: set }] },
    library,
    libraryManager,
    'nn',
  );
  return server.tb.activity(server.author, {
    published: true,
    library,
    params,
    metadata: { title: 'Kolonne med sett', license: 'U', defaultLanguage: 'nn' },
  });
}

/**
 * Picks the alternative with this text in the question the set shows now, and waits until the set has moved on.
 * @returns The alternatives in the order the question showed them.
 */
async function choose(player: Frame, question: string, answer: string): Promise<string[]> {
  // WHY: the result slide repeats every question's text, so the question is looked for as a question, not as text.
  const asked = player.locator('.h5p-sc-current-slide .h5p-sc-question', { hasText: question });
  await asked.waitFor();
  const alternatives = player.locator('.h5p-sc-current-slide .h5p-sc-alternative');
  const shown = (await alternatives.allInnerTexts()).map((text) => text.trim());
  await alternatives.filter({ hasText: answer }).click();
  await expect.poll(() => asked.count(), { timeout: 15_000 }).toBe(0);
  return shown;
}

describeWithServices('[PROD-019] «Ting å sjå på att» on a Single Choice Set in a «Kolonne» (D-209)', () => {
  describeWithRealPackages('[PROD-019] on the real content types', () => {
    let server: RealTypesServer;
    let column: string;
    beforeAll(async () => {
      server = await openRealTypesServer();
      column = await createSetColumn(server);
    }, 180_000);
    afterAll(() => server?.close());

    describeWithFullChromium('[PROD-019] played in full Chromium, with the shuffle fixed', (browser) => {
      it.each(['learner', 'author'] as const)(
        '[PROD-019] a %s who answers the first question wrong and the second right finds only the first listed',
        async (who) => {
          // Arrange
          const p = await openXapiPlay(browser(), server, column, server[who], REVERSED_SHUFFLE);
          try {
            // Act
            p.step('answers');
            const shownFirst = await choose(p.frame(), FIRST.question, 'Til slutt');
            const shownSecond = await choose(p.frame(), SECOND.question, 'Alle');
            await p.until('the activity’s end after the second answer', rootSent(p, 'completed'));
            const shown = await shownList(p);
            // Assert: the right alternative was not shown first, so the statements' scores follow the screen
            expect([shownFirst, shownSecond]).toEqual([
              ['Til slutt', 'Undervegs'],
              ['Berre læraren', 'Alle'],
            ]);
            expect(shown.tasks).toEqual([FIRST.question]);
            expect(p.errors).toEqual([]);
          } finally {
            await p.close();
          }
        },
        PLAY_MS,
      );
    });
  });
});
