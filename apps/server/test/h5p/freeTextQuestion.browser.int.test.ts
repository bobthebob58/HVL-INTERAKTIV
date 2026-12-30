/**
 * Browser test of the writing field in Interactive Video's Free Text Question (D-078): a learner opens the
 * question, writes in the text editor (H5P.CKEditor), sends the answer and finds the text again after a reload.
 *
 * WHY: the activity fetches its text editor with a script the moment the learner enters the field, so a library
 * update that needs a script the page's content-security-policy refuses shows only when somebody writes in it. The
 * page here is the service's own player page with its own policy, and any script, policy or file error fails the test.
 *
 * Spec: H5P-002, H5P-005, SEC-006, UD-030
 */
import { randomUUID } from 'node:crypto';
import { AxeBuilder } from '@axe-core/playwright';
import type { Locator } from 'playwright-core';
import request from 'supertest';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { WCAG_TAGS, scanPage } from '../../a11y/support/axeScan.js';
import { describeWithFullChromium } from '../support/fullChromium.js';
import { collectPageProblems } from '../support/pageProblems.js';
import { describeWithRealPackages } from '../support/realPackages.js';
import { openRealTypesServer, type RealTypesServer } from '../support/realTypesPlayer.js';
import { describeWithServices } from '../support/services.js';
import { recordXapiBatches } from './support/xapiBridgeEndpoint.js';
import { openXapiPlay, type XapiPlay } from './support/xapiCapture.js';

const VIDEO = 'H5P.InteractiveVideo';
const PLAY_MS = 120_000;
/** What the learner writes: letters of the Norwegian alphabet, so a wrong encoding shows too. */
const ANSWER = 'Tilbakemelding undervegs gjer at eg får øve meir.';

/** The shape of the example video this test reads and changes. */
interface VideoParams {
  interactiveVideo: { assets: { interactions: Record<string, unknown>[] } };
}

/** Saves the example video with one Free Text Question, big enough for the text editor, in place of its question. */
async function askInFreeText(server: RealTypesServer): Promise<void> {
  const id = server.ids.get(VIDEO)!;
  const row = await server.tb.db.h5PContent.findUniqueOrThrow({ where: { id } });
  const params = row.params as unknown as VideoParams;
  const [interaction] = params.interactiveVideo.assets.interactions;
  params.interactiveVideo.assets.interactions = [
    {
      ...interaction,
      displayType: 'poster',
      width: 35,
      height: 18,
      libraryTitle: 'Free Text Question',
      action: {
        library: 'H5P.FreeTextQuestion 1.0',
        subContentId: randomUUID(),
        metadata: { title: 'Kva lærte du?', license: 'U', contentType: 'Free Text Question' },
        params: {
          question: 'Kva lærte du?',
          placeholder: 'Skriv her',
          maxScore: 1,
          isRequired: false,
          i10n: { submitButtonLabel: 'Svar og gå vidare', skipButtonLabel: 'Hopp over', language: 'nb' },
        },
      },
    },
  ];
  await request(server.tb.app)
    .put(`/h5p/content/${id}`)
    .set(...server.author.header)
    .send({ library: `${VIDEO} 1.28`, params: { params, metadata: row.metadata } })
    .expect(200);
}

/** What the server has stored of the learners' progress in the video, as JSON text. */
async function storedProgress(server: RealTypesServer): Promise<string> {
  const rows = await server.tb.db.h5PUserData.findMany({ where: { contentId: server.ids.get(VIDEO)! } });
  return JSON.stringify(rows.map((row) => row.data));
}

/** Enters the writing field and waits for the text editor that H5P then puts in its place. */
async function openField(p: XapiPlay): Promise<Locator> {
  await p.frame().locator('.h5p-free-text-question-input').click({ timeout: 30_000 });
  const field = p.frame().locator('.h5p-free-text-question [role="textbox"].ck-editor__editable');
  await field.waitFor({ timeout: 30_000 });
  return field;
}

describeWithServices('the Free Text Question in an Interactive Video', () => {
  describeWithRealPackages('[H5P-005] with the real packages', () => {
    let server: RealTypesServer;
    beforeAll(async () => {
      server = await openRealTypesServer();
      // WHY: the testbed has no route for the statements a page sends; without one every page reports an error.
      recordXapiBatches(server);
      await askInFreeText(server);
    }, 180_000);
    afterAll(() => server?.close());

    describeWithFullChromium('[H5P-005] in Chromium', (browser) => {
      it(
        '[H5P-005] [UD-030] a learner writes, sends and finds the text again, without a script or policy error',
        async () => {
          // Arrange
          const p = await openXapiPlay(browser(), server, server.ids.get(VIDEO)!);
          const seen = collectPageProblems(p.page);
          await p.frame().getByRole('button', { name: 'Spel av (k)' }).first().click();
          // Act: write, scan the open field, send, and open the activity again when H5P has saved the text
          await (await openField(p)).pressSequentially(ANSWER);
          const question = new AxeBuilder({ page: p.page })
            .withTags([...WCAG_TAGS])
            .include(['iframe', '.h5p-free-text-question']);
          const scan = await scanPage(p.page, 'the open writing field', question);
          await p.frame().locator('.h5p-free-text-question-button-submit').click();
          await expect.poll(() => storedProgress(server), { timeout: 30_000 }).toContain(ANSWER);
          await p.reload();
          // WHY: the video resumes at or after the question, as the save fell; the question's mark on the time line
          // leads to it from both, by keyboard because the time line's own handle can lie on top of the mark.
          await p.frame().locator('.h5p-seekbar-interaction.h5p-freetextquestion-interaction').press('Enter');
          const again = await openField(p);
          // Assert
          await expect.poll(() => again.innerText()).toBe(ANSWER);
          expect(scan.blocking).toEqual([]);
          // WHY: the reload cancels what is still being fetched of the video, which is no fault of the page.
          const problems = seen.problems.filter(
            (line) => !/^failed: net::ERR_ABORTED .*clip\.webm$/.test(line),
          );
          expect([...problems, ...p.errors]).toEqual([]);
          await p.close();
        },
        PLAY_MS,
      );
    });
  });
});
