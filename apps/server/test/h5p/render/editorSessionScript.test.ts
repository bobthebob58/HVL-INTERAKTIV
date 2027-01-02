/**
 * Unit tests of saving after a new login (src/h5p/render/client/editorSession.js with editorSaveRequests.js, D-249), run
 * without a browser against a `fetch` that answers as the test says: what the page asks and when, when it takes the new
 * token and where, that a refused request is sent again at most once and only for the same person, and what the page then
 * says. In the real browser: ../editorNewLogin*.browser.int.test.ts.
 *
 * Spec: AUTH-003, H5P-007, UD-013
 */
import { describe, expect, it } from 'vitest';
import { CONTENT, CSRF, openPage, refused, same, STORED, type Answer } from './sessionPage.js';

const PUT = '/h5p/content/c1';
const ASK = '/auth/session';

describe('[AUTH-003] a save that is refused for the page’s token', () => {
  it('[AUTH-003] asks whose session it is, takes the new token for the same person and sends the same save once more', async () => {
    // Arrange
    const page = openPage([CSRF, same('new'), STORED]);
    // Act
    const outcome = await page.why(page.save());
    // Assert
    expect(outcome).toBe('stored');
    expect(page.urls()).toEqual([PUT, ASK, PUT]);
    const [first, asked, second] = page.sent.map(({ init }) => init);
    expect(asked?.headers).toEqual({ Accept: 'application/json', 'x-hvli-person-proof': 'p1' });
    expect(asked).toMatchObject({ credentials: 'same-origin', cache: 'no-store' });
    expect([first?.headers['X-CSRF-Token'], second?.headers['X-CSRF-Token']]).toEqual(['old', 'new']);
    expect([second?.method, second?.body]).toEqual([first?.method, first?.body]);
    expect(JSON.parse(second?.body ?? '')).toMatchObject({ basedOn: 'f1', confirmLearnerStateReset: true });
  });

  it('[H5P-007] gives H5P the new token in the address it already has, and in no other part of it', async () => {
    // Arrange
    const page = openPage([CSRF, same('n/w'), STORED]);
    const { editor } = page;
    // Act
    await page.save();
    // Assert: the editor’s own frame holds the same object
    expect(page.integration.editor).toBe(editor);
    expect(page.addresses().filter((address) => address.includes('csrf=n%2Fw'))).toHaveLength(4);
    expect(editor.filesPath).toBe('/h5p/uploads/old');
    expect(page.renewed()).toBe(1);
  });

  it('[AUTH-003] is sent again once and never twice, and asks once', async () => {
    const page = openPage([CSRF, same('new'), CSRF]);
    expect(await page.why(page.save())).toEqual(['Feil', false]);
    expect(page.urls()).toEqual([PUT, ASK, PUT]);
  });

  it.each([
    [
      'somebody else is signed in',
      { status: 200, body: { samePerson: false, csrfToken: 'new' } },
      'Andre',
      false,
    ],
    ['nobody is signed in any more', refused('hvl:unauthenticated'), 'Ute', true],
    ['the answer does not say whose it is', { status: 200, body: { csrfToken: 'new' } }, 'Feil', false],
    ['the answer has no token', same(undefined), 'Feil', false],
    ['the token is the refused one', same('old'), 'Feil', false],
    ['the server cannot answer', { status: 503, body: null }, 'Feil', false],
    ['the answer cannot be read', { status: 200, body: null }, 'Feil', false],
    ['there is no answer', 'no answer', 'Feil', false],
  ] as const)('[AUTH-003] is not sent again when %s', async (_why, answer, text, signedOut) => {
    // Arrange
    const page = openPage([CSRF, answer]);
    // Act
    const outcome = await page.why(page.save());
    // Assert
    expect(outcome).toEqual([text, signedOut]);
    expect(page.urls()).toEqual([PUT, ASK]);
    expect(page.config.token.value).toBe('old');
    expect(page.addresses().every((address) => address.includes('csrf=old'))).toBe(true);
    expect(page.renewed()).toBe(0);
  });

  it('[AUTH-003] asks nothing and sends nothing again when the page has no proof', async () => {
    const page = openPage([CSRF], { personProof: undefined });
    await page.show();
    expect(await page.why(page.save())).toEqual(['Feil', false]);
    expect(page.urls()).toEqual([PUT]);
  });
});

describe('[AUTH-003] what a refused save, copy and load say', () => {
  it.each(['hvl:session-expired', 'hvl:unauthenticated'])(
    '[UD-013] a save and a copy say that the person is signed out (%s)',
    async (code) => {
      // Arrange
      const page = openPage([refused(code), refused(code), refused(code)]);
      // Act
      const copied = await page.why(page.run.hvliSaveAsCopy(CONTENT, 'c1', page.config));
      const first = await page.why(page.run.hvliSaveContent(CONTENT, null, page.config));
      const loaded = await page.why(page.run.hvliLoadContent('c1', page.config));
      // Assert: nothing is written yet when a load is refused, so it keeps the server’s words
      expect([copied, first, loaded]).toEqual([
        ['Ute', true],
        ['Ute', true],
        ['Tenaren', false],
      ]);
      expect(page.urls()).not.toContain(ASK);
    },
  );

  it('[UD-013] another refusal keeps the server’s words, also after the save was sent again', async () => {
    const page = openPage([CSRF, same('new'), refused('hvl:edit-not-allowed', 403)]);
    expect(await page.why(page.save())).toEqual(['Tenaren', false]);
  });

  it('[LTI-003] Canvas has its own text, and never asks about a session', async () => {
    // Arrange
    const canvas = { token: { name: 'ltik', value: 'l' }, personProof: 'p1', inCanvas: true };
    const page = openPage([refused('hvl:ltik-invalid'), refused('hvl:csrf-invalid')], canvas);
    // Act
    await page.show();
    const ended = await page.why(page.save());
    const other = await page.why(page.save());
    // Assert
    expect([ended, other]).toEqual([
      ['Canvas', false],
      ['Tenaren', false],
    ]);
    expect(page.urls()).toEqual([PUT, PUT]);
  });
});

describe('[AUTH-003] a tab that is shown again', () => {
  it('[H5P-007] takes the new token of the same person, so the next save is not refused', async () => {
    // Arrange
    const page = openPage([same('new'), STORED]);
    // Act
    await page.show();
    await page.save();
    // Assert
    expect(page.urls()).toEqual([ASK, PUT]);
    expect(page.sent[1]?.init.headers['X-CSRF-Token']).toBe('new');
    expect(page.addresses().every((address) => address.includes('csrf=new'))).toBe(true);
  });

  it('[AUTH-003] asks nothing when it is hidden, and takes nothing from somebody else', async () => {
    // Arrange
    const page = openPage([{ status: 200, body: { samePerson: false, csrfToken: 'new' } }]);
    // Act
    page.document.visibilityState = 'hidden';
    await page.show();
    const whileHidden = page.urls();
    page.document.visibilityState = 'visible';
    await page.show();
    // Assert
    expect([whileHidden, page.urls()]).toEqual([[], [ASK]]);
    expect(page.config.token.value).toBe('old');
  });

  it('[AUTH-003] does not hold up a save, and its late answer changes nothing', async () => {
    // Arrange: the tab's question has no answer yet when «Lagre» is pressed
    let arrive: (answer: Answer) => void = () => undefined;
    const late = new Promise<Answer>((resolve) => (arrive = resolve));
    const page = openPage([late, CSRF, same('new'), STORED]);
    // Act
    await page.show();
    const outcome = await page.why(page.save());
    arrive(same('older'));
    await new Promise((resolve) => setImmediate(resolve));
    // Assert
    expect(outcome).toBe('stored');
    expect(page.urls()).toEqual([ASK, PUT, ASK, PUT]);
    expect(page.config.token.value).toBe('new');
    expect(page.addresses().every((address) => address.includes('csrf=new'))).toBe(true);
  });

  it('[AUTH-003] changes nothing, and tells H5P nothing, when the session is the one the page has', async () => {
    const page = openPage([same('old')]);
    await page.show();
    expect([page.config.token.value, page.renewed()]).toEqual(['old', 0]);
  });
});
