/**
 * axe and the keyboard on the editor after a save that was refused because the person is signed out (D-249), as an author
 * meets it on the **Rediger** tab of the activity page: the status region says that nothing is saved, and the link to sign
 * in is the next thing Tab reaches after «Lagre». The whole page is scanned with every frame, in the light theme and with
 * forced colours emulated; only the recorded H5P upstream problems of the MultiChoice editor may remain.
 *
 * Spec: UD-030, AUTH-003, UD-004, UD-006
 */
import { expect, it } from 'vitest';
import { t } from '../src/i18n/translate.js';
import { endSession, signInInNewTab } from '../test/support/newLogin.js';
import { AUTHOR_KEY } from '../test/support/runFeideAuthor.js';
import { describeA11y } from './support/a11ySuite.js';
import { scanPage } from './support/axeScan.js';
import { COLOUR_MODES } from './support/catalogue.js';
import { editorFrame, openActivityTab } from './support/pages.js';
import { expectOnlyRecorded, recordedFor } from './support/upstreamFindings.js';

describeA11y('[UD-030] axe on a save refused because the person is signed out', (env) => {
  it.each(COLOUR_MODES)('[UD-030] has only recorded upstream problems (%s)', async (mode, forcedColors) => {
    // Arrange: a session of this test's own, so that ending it signs out no other suite
    const { app, browser } = env();
    const context = await browser.newContext({ forcedColors });
    await signInInNewTab(app.tb, context, AUTHOR_KEY);
    const page = await openActivityTab(context, app.base, app.draftId, 'edit');
    const tool = (await editorFrame(page)).parentFrame();
    if (!tool) throw new Error('the editor page has no frame of its own');
    await endSession(app.tb, context);
    // Act
    await tool.locator('#hvl-editor-save:enabled').press('Enter');
    const status = tool.getByRole('status').filter({ hasText: t('page.editor.signedOut') });
    await status.waitFor({ timeout: 30_000 });
    const link = tool.getByRole('link', { name: t('page.editor.signIn'), exact: true });
    await link.waitFor();
    const report = await scanPage(page, `${mode}, the editor after a save refused for a missing login`);
    await tool.locator('#hvl-editor-save:enabled').focus();
    await page.keyboard.press('Tab');
    // Assert
    expect(await status.getAttribute('aria-live')).toBe('polite');
    expect(await link.evaluate((element) => element === document.activeElement)).toBe(true);
    expect(await link.evaluate((a) => [a.getAttribute('target'), a.getAttribute('rel')])).toEqual([
      '_blank',
      'noopener',
    ]);
    expectOnlyRecorded(
      report,
      recordedFor('editor', 'H5P.MultiChoice', { forced: forcedColors === 'active' }),
    );
    await context.close();
  });
});
