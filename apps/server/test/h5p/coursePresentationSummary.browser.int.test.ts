/**
 * D-205's probe: three «Kurspresentasjon» settings played in full Chromium, to show which reach the summary slide,
 * where H5P sends the presentation's root `completed` with its score. The picker's no-score rule rests on this.
 *
 * - «Skjul samandrag» on: no summary slide and no root score, though the learner answered a task.
 * - «Skjul samandrag» on, with a «Tekstfelt som kan eksporterast»: the summary slide comes back and sends the score.
 * - Active surface: the controls that move forward are gone, so the summary slide is never reached.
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

/** Presses «Neste side» and waits until the slide has arrived and stopped moving (see xapiLearnerContainers.ts). */
async function nextSlide(f: Frame, index: number): Promise<void> {
  await f.getByRole('button', { name: 'Neste side' }).click();
  await f.waitForFunction(
    (i) =>
      (window as unknown as Cp).H5P.instances[0]?.getCurrentSlideIndex() === i &&
      !document.querySelector('.h5p-slide.h5p-animate'),
    index,
  );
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
            await p.page.waitForTimeout(1_000);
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
            await p.page.waitForTimeout(1_000);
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
    });
  });
});
