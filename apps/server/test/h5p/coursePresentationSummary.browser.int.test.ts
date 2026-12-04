/**
 * D-205's probe: four «Kurspresentasjon» settings played in full Chromium, to show which send the presentation's root
 * `completed` with its score from the summary slide. The picker's no-score rule rests on this.
 *
 * - «Skjul samandrag» on: no summary slide and no root score, though the learner answered a task.
 * - «Skjul samandrag» on, with a «Tekstfelt som kan eksporterast»: the summary slide comes back and sends the score.
 * - Active surface: the controls that move forward are gone, so the summary slide is never reached.
 * - Active surface with a «Gå til lysbilete» link on every slide: the summary slide is reached, yet sends no root
 *   score.
 *
 * Spec: LTI-012, H5P-009
 */
import type { Frame } from 'playwright-core';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { describeWithFullChromium } from '../support/fullChromium.js';
import { describeWithRealPackages } from '../support/realPackages.js';
import { openRealTypesServer, type RealTypesServer } from '../support/realTypesPlayer.js';
import { describeWithServices } from '../support/services.js';
import {
  coursePresentationVariant,
  CP_VARIANTS,
  type CpVariant,
} from './support/coursePresentationVariants.js';
import { openXapiPlay, type XapiPlay } from './support/xapiCapture.js';
import { CHECK, subSent } from './support/xapiLearnerQuestions.js';
import { subContentIdOf, verbOf } from './support/xapiStatementShape.js';

const PLAY_MS = 90_000;
type Cp = { H5P: { instances: { getCurrentSlideIndex(): number }[] } };

const slideIndex = (f: Frame) =>
  f.evaluate(() => (window as unknown as Cp).H5P.instances[0]?.getCurrentSlideIndex() ?? -1);

/**
 * Presses «Neste side», or the current slide's «Gå til lysbilete» link with `link`, and waits until the slide has
 * arrived and stopped moving (see xapiLearnerContainers.ts).
 */
async function nextSlide(f: Frame, index: number, link = false): Promise<void> {
  if (link) await f.locator('.h5p-current .h5p-press-to-go').click();
  else await f.getByRole('button', { name: 'Neste side' }).click();
  await f.waitForFunction(
    (i) =>
      (window as unknown as Cp).H5P.instances[0]?.getCurrentSlideIndex() === i &&
      !document.querySelector('.h5p-slide.h5p-animate'),
    index,
  );
}

/**
 * Waits until the presentation has drawn two frames since the last key or click and no slide is moving.
 * WHY: a key or click that would move starts the move at once (H5P marks the slide `.h5p-animate`), so a settled
 *      presentation shows where the input left it; a fixed pause would only guess how long a slow runner needs.
 */
async function settled(f: Frame): Promise<void> {
  await f.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  await f.waitForFunction(() => !document.querySelector('.h5p-slide.h5p-animate'), undefined, {
    polling: 'raf',
  });
}

/** Goes to the MultiChoice on the second slide, answers it right and checks it. */
async function answerTask(p: XapiPlay): Promise<void> {
  const f = p.frame();
  p.step('task');
  await nextSlide(f, 1);
  await f.locator('.h5p-current .h5p-answer').nth(0).click();
  await f.locator('.h5p-current').locator(CHECK).first().click();
  await p.until('the MultiChoice answered', subSent('answered'));
}

/** The presentation's own statements that carry a score, as `verb raw/max`. */
const rootScores = (p: XapiPlay) =>
  p.statements
    .filter((s) => s.statement.object.id === p.contentId && !subContentIdOf(s.statement))
    .filter((s) => s.statement.result?.score)
    .map((s) => `${verbOf(s.statement)} ${s.statement.result?.score?.raw}/${s.statement.result?.score?.max}`);

describeWithServices('[LTI-012] which «Kurspresentasjon» sends a score (D-205 probe)', () => {
  describeWithRealPackages('[LTI-012] the real Course Presentation', () => {
    let server: RealTypesServer;
    const ids = new Map<CpVariant, string>();
    beforeAll(async () => {
      server = await openRealTypesServer();
      for (const variant of CP_VARIANTS) ids.set(variant, await coursePresentationVariant(server, variant));
    }, 180_000);
    afterAll(() => server?.close());

    describeWithFullChromium('[LTI-012] played in full Chromium', (browser) => {
      const play = async (variant: CpVariant, run: (p: XapiPlay) => Promise<object>) => {
        const p = await openXapiPlay(browser(), server, ids.get(variant) ?? '');
        try {
          await p.quiet();
          const seen = await run(p);
          p.step('end');
          await p.quiet(1_500);
          return { ...seen, rootScores: rootScores(p), errors: p.errors };
        } finally {
          await p.close();
        }
      };

      it(
        '[LTI-012] «Skjul samandrag» on: no summary slide, and no score though a task was answered',
        async () => {
          // Act: answer the task, go to the last slide, then press «Neste side» once more
          const seen = await play('summaryHidden', async (p) => {
            const f = p.frame();
            await answerTask(p);
            await nextSlide(f, 2);
            await f
              .getByRole('button', { name: 'Neste side' })
              .click({ force: true, timeout: 2_000 })
              .catch(() => {});
            await settled(f);
            return {
              summarySlides: await f.locator('.h5p-summary-slide').count(),
              lastIndex: await slideIndex(f),
            };
          });
          // Assert
          expect(seen).toEqual({ summarySlides: 0, lastIndex: 2, rootScores: [], errors: [] });
        },
        PLAY_MS,
      );

      it(
        '[LTI-012] «Skjul samandrag» on with a «Tekstfelt som kan eksporterast»: the summary slide sends the score',
        async () => {
          // Act
          const seen = await play('summaryHiddenWithTextArea', async (p) => {
            const f = p.frame();
            await answerTask(p);
            await nextSlide(f, 2);
            p.step('summary');
            await nextSlide(f, 3);
            return {
              summarySlides: await f.locator('.h5p-summary-slide').count(),
              lastIndex: await slideIndex(f),
            };
          });
          // Assert
          expect(seen).toEqual({ summarySlides: 1, lastIndex: 3, rootScores: ['completed 1/1'], errors: [] });
        },
        PLAY_MS,
      );

      it(
        '[LTI-012] active surface: no control moves forward, so the summary slide is never reached',
        async () => {
          // Act: look for the footer and «Neste side», then try the arrow keys on the presentation
          const seen = await play('activeSurface', async (p) => {
            const f = p.frame();
            const controls = {
              footer: await f.locator('.h5p-footer').count(),
              next: await f.getByRole('button', { name: 'Neste side' }).count(),
            };
            await f.locator('.h5p-wrapper').first().focus();
            for (const key of ['ArrowRight', 'PageDown', 'ArrowRight']) await p.page.keyboard.press(key);
            await settled(f);
            return { controls, lastIndex: await slideIndex(f) };
          });
          // Assert
          expect(seen).toEqual({
            controls: { footer: 0, next: 0 },
            lastIndex: 0,
            rootScores: [],
            errors: [],
          });
        },
        PLAY_MS,
      );

      it(
        '[LTI-012] active surface with a «Gå til lysbilete» link on every slide: the summary slide is reached, yet sends no score',
        async () => {
          // Act: follow the links, answering the task on the way, to the slide after the last
          const seen = await play('activeSurfaceWithLinks', async (p) => {
            const f = p.frame();
            p.step('task');
            await nextSlide(f, 1, true);
            await f.locator('.h5p-current .h5p-answer').nth(0).click();
            await f.locator('.h5p-current').locator(CHECK).first().click();
            await p.until('the MultiChoice answered', subSent('answered'));
            p.step('summary');
            await nextSlide(f, 2, true);
            await nextSlide(f, 3, true);
            return {
              summarySlides: await f.locator('.h5p-summary-slide').count(),
              lastIndex: await slideIndex(f),
            };
          });
          // Assert: the summary slide shows, and the presentation sends no score from it
          expect(seen).toEqual({ summarySlides: 1, lastIndex: 3, rootScores: [], errors: [] });
        },
        PLAY_MS,
      );
    });
  });
});
