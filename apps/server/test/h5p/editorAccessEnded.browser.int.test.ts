/**
 * Browser test of saving in Canvas when the day of access is over (D-249): `/lti/edit` framed by the mock Canvas's page
 * carries no proof of a person, never asks the portal about its session, also when its tab is shown again, and a refused
 * save says that nothing is saved and what to do, with the work still in the form. That holds also for an activity whose
 * content type has a newer version, where H5P's own request for that version is the first one refused.
 *
 * Spec: LTI-003, AUTH-003, UD-013
 */
import { afterAll, beforeAll, expect, it } from 'vitest';
import { t } from '../../src/i18n/translate.js';
import {
  openSafeEditingBench,
  type SafeEditingBench,
} from '../learningDesign/safeEditing/safeEditingBench.js';
import { openFramedEditor, pressSave } from '../learningDesign/safeEditing/saveChoiceBench.js';
import { describeWithBrowser } from '../support/browser.js';
import { recordTypes, showTab } from '../support/newLogin.js';
import { describeWithRealPackages } from '../support/realPackages.js';
import { describeWithServices } from '../support/services.js';

describeWithServices('[LTI-003] the editor in Canvas when access is over', () => {
  describeWithRealPackages('[LTI-003] in the teacher’s own activity', () => {
    let bench: SafeEditingBench;
    beforeAll(async () => {
      bench = await openSafeEditingBench();
    }, 240_000);
    afterAll(() => bench?.close());

    describeWithBrowser('[LTI-003] in Canvas’s frame', (browser) => {
      /** The teacher's own activity in Canvas's frame, whose page's requests come after the ltik's day. */
      const openEnded = async (machineName: string) => {
        // WHY: the teacher's launch creates their account; the activity is then made theirs.
        const activity = await bench.importExample(machineName, { published: true });
        const ltik = await bench.launch(activity, 'teacher');
        const ownerUserId = (await bench.tb.lti.resolveLtik(ltik)).principal.userId;
        await bench.tb.db.h5PContent.update({
          where: { id: activity.id },
          data: { ownerUserId, status: 'draft' },
        });
        const editor = await openFramedEditor(browser(), {
          url: bench.tb.mock.canvas.origin,
          editorUrl: `${bench.tb.toolUrl}/lti/edit?ltik=${encodeURIComponent(ltik)}`,
        });
        const asked: string[] = [];
        editor.page.on('request', (r) => r.url().includes('/auth/session') && asked.push(r.url()));
        const types = recordTypes(editor.page);
        const title = editor.form.locator('.field-name-extraTitle input').first();
        await title.fill('Skrive i Canvas');
        // WHY: the server answers like this once the ltik's day has passed; the real clock is not the test's to move.
        await editor.page.route(/\/h5p\/(content\/|ajax)/, async (route) => {
          const url = route
            .request()
            .url()
            .replace(/ltik=[^&]+/, 'ltik=ended.ended.ended');
          const headers = { ...route.request().headers(), authorization: 'Bearer ended.ended.ended' };
          await route.continue({ url, headers: url.includes('/ajax') ? route.request().headers() : headers });
        });
        const saysEnded = () =>
          expect
            .poll(() => editor.tool.textContent('#hvl-editor-status'), { timeout: 30_000 })
            .toBe(t('page.editor.accessEnded'));
        return { editor, asked, types, title, saysEnded };
      };

      it('[LTI-003] a refused save has Canvas’s own text, and the page never asks about a session', async () => {
        // Arrange
        const { editor, asked, title, saysEnded } = await openEnded('H5P.MultiChoice');
        const config = JSON.parse((await editor.tool.textContent('#hvl-editor-config')) ?? '{}') as object;
        // Act
        await showTab(editor.page);
        await pressSave(editor);
        // Assert
        await saysEnded();
        expect(editor.requests.map(({ status }) => status)).toEqual([401]);
        expect(await title.inputValue()).toBe('Skrive i Canvas');
        expect(config).not.toHaveProperty('personProof');
        expect(await editor.tool.locator('a[href*="/auth/"]').count()).toBe(0);
        expect(asked).toEqual([]);
        await editor.close();
      }, 400_000);

      it('[LTI-003] says so too when H5P cannot fetch the newer version of the content type', async () => {
        // Arrange
        const { editor, asked, types, title, saysEnded } = await openEnded('H5P.Column');
        // Act
        await editor.tool.locator('#hvl-editor-save:enabled').press('Enter');
        // Assert
        await saysEnded();
        await editor.tool.locator('#hvl-editor-save:enabled').waitFor();
        expect(types).toEqual([expect.stringMatching(/^H5P\.Column \S+ 401$/)]);
        expect([editor.requests, asked]).toEqual([[], []]);
        expect(await title.inputValue()).toBe('Skrive i Canvas');
        await editor.close();
      }, 400_000);
    });
  });
});
