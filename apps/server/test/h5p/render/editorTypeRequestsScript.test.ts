/**
 * Unit tests of how the editor page follows H5P's own requests for content types
 * (src/h5p/render/client/editorTypeRequests.js, D-249), run without a browser against a stand-in for H5P's frame: what is
 * sent again and for whom, what H5P is left waiting for, and that a save that waits for H5P's content always ends, once.
 * A save that needs scripts for a newer version: ./editorUpgradeScripts.test.ts.
 * In the real browser: ../editorNewLogin.browser.int.test.ts and ../editorNewLoginUpgrade.browser.int.test.ts.
 *
 * Spec: AUTH-003, H5P-007, UD-006, UD-013
 */
import { describe, expect, it } from 'vitest';
import { same } from './sessionPage.js';
import { NAME, openTypes, SIGNED_OUT, SOMEBODY_ELSE } from './typesPage.js';

describe('[AUTH-003] a content type that is refused after the login has ended', () => {
  it('[AUTH-003] is asked for again with the new token, once, when the same person has signed in again', async () => {
    // Arrange
    const page = openTypes([same('n/w')]);
    const request = page.h5pAsks();
    // Act
    await page.fails(request, 401);
    page.types.sendAgain();
    // Assert: H5P's own functions go with it, and its mark stays until the answer
    expect(page.sent).toEqual([{ ...request, url: request.url.replace('csrf=old', 'csrf=n%2Fw') }]);
    expect(page.ns.libraryCache).toEqual({ [NAME]: 0 });
    expect(page.told).toEqual(['fetched again']);
  });

  it('[H5P-007] is asked for again also when its refusal arrives after the page has the new token', async () => {
    // Arrange
    const page = openTypes([same('new'), same('new')]);
    const request = page.h5pAsks();
    await page.show();
    // Act
    await page.fails(request, 401);
    // Assert
    expect(page.sent.map(({ url }) => url)).toEqual([expect.stringContaining('csrf=new')]);
    expect(page.told).toEqual(['fetched again']);
  });

  it.each([
    ['nobody is signed in', SIGNED_OUT, { statusText: 'Ute', signedOut: true }],
    ['somebody else is signed in', SOMEBODY_ELSE, { statusText: 'Andre' }],
  ])(
    '[AUTH-003] is not asked for while %s, which the page says, and is when the person is back',
    async (_why, answer, text) => {
      // Arrange
      const page = openTypes([answer, same('new')]);
      // Act
      await page.fails(page.h5pAsks(), 401);
      const meanwhile = [[...page.told], [...page.sent]];
      await page.show();
      // Assert
      expect(meanwhile).toEqual([[text], []]);
      expect(page.told).toEqual([text, 'fetched again']);
      expect(page.sent).toHaveLength(1);
    },
  );

  it('[AUTH-003] is given up when the token it was refused with is the newest, so that it can be chosen again', async () => {
    const page = openTypes([same('old')]);
    await page.fails(page.h5pAsks(), 401);
    expect([page.sent, page.told, page.ns.libraryCache]).toEqual([[], [], {}]);
  });

  it('[H5P-007] is not asked for again when the author has chosen another type meanwhile', async () => {
    // Arrange
    const page = openTypes([SIGNED_OUT, same('new')]);
    await page.fails(page.h5pAsks(), 401);
    // Act: H5P starts with an empty record for the new type
    page.ns.libraryCache = {};
    await page.show();
    // Assert
    expect(page.sent).toEqual([]);
    expect(page.told).toEqual([{ statusText: 'Ute', signedOut: true }]);
  });

  it('[H5P-007] holds for the list of types a field asks for, and for no other request', async () => {
    // Arrange
    const page = openTypes([same('new'), same('newer')]);
    page.ns.LibraryListCache.librariesComingIn = { [NAME]: true };
    const url = '/h5p/ajax?csrf=old&action=';
    const list = {
      url: `${url}libraries`,
      data: `libraries%5B%5D=${NAME.replace(' ', '+')}`,
      success: () => 0,
    };
    // Act
    await page.fails({ url: `${url}libraries` }, 401);
    await page.fails({ ...list, url: `${url}translations` }, 401);
    await page.fails(list, 401);
    // Assert
    expect(page.sent).toEqual([{ ...list, url: '/h5p/ajax?csrf=new&action=libraries' }]);
  });
});

describe('[UD-006] a save that waits for H5P’s content', () => {
  it('[UD-006] gets the content once, and its failure once, and never both', async () => {
    // Arrange
    const page = openTypes([]);
    // Act
    page.save();
    page.h5pHandsOver('a');
    page.h5pHandsOver('b');
    page.save();
    await page.fails(page.h5pAsks(), 0);
    page.h5pHandsOver('late');
    page.h5pGivesUp();
    page.save();
    page.h5pGivesUp();
    // Assert
    expect(page.ends).toEqual(['a', {}, {}]);
    expect(page.urls()).toEqual([]);
  });

  it('[UD-006] is not ended by what H5P says late about an earlier save', async () => {
    // Arrange
    const page = openTypes([]);
    page.save();
    const [handsOver, givesUp] = page.callbacks();
    await page.fails(page.h5pAsks(), 0);
    // Act
    page.save();
    handsOver('old');
    givesUp();
    page.h5pHandsOver('new');
    // Assert
    expect(page.ends).toEqual([{}, 'new']);
  });

  it('[AUTH-003] goes on with the new token when the same person has signed in again', async () => {
    const page = openTypes([same('new')]);
    page.save();
    await page.fails(page.h5pAsks(), 401);
    page.h5pHandsOver('a');
    expect([page.sent.length, page.ends]).toEqual([1, ['a']]);
  });

  it.each([
    ['nobody is signed in', SIGNED_OUT, { statusText: 'Ute', signedOut: true }],
    ['somebody else is signed in', SOMEBODY_ELSE, { statusText: 'Andre' }],
    ['the token is the refused one', same('old'), {}],
    ['the server cannot answer', { status: 503, body: null }, { statusText: 'Feil' }],
  ])('[AUTH-003] ends with the reason when %s', async (_why, answer, reason) => {
    const page = openTypes([answer]);
    page.save();
    await page.fails(page.h5pAsks(), 401);
    expect([page.ends, page.told, page.sent]).toEqual([[reason], [], []]);
  });

  it('[AUTH-003] asks again when H5P only waits behind a type that was refused before', async () => {
    // Arrange
    const page = openTypes([SIGNED_OUT, SIGNED_OUT, same('new')]);
    await page.fails(page.h5pAsks(), 401);
    // Act
    page.save();
    await page.settle();
    page.save();
    await page.settle();
    page.h5pHandsOver('a');
    // Assert
    expect(page.ends).toEqual([{ statusText: 'Ute', signedOut: true }, 'a']);
    expect(page.sent).toHaveLength(1);
  });

  it('[UD-006] ends when a script H5P needs does not come, which says nothing without a save', () => {
    // Arrange
    const page = openTypes([]);
    // Act
    page.scriptFails('SCRIPT');
    page.save();
    page.scriptFails('IMG');
    const before = [...page.ends];
    page.scriptFails('SCRIPT');
    // Assert
    expect([before, page.ends, page.told]).toEqual([[], [{}], []]);
  });

  it('[LTI-003] ends with Canvas’s own text, asks nobody and lets the type be fetched again', async () => {
    // Arrange
    const page = openTypes([], { inCanvas: true });
    page.save();
    // Act
    await page.fails(page.h5pAsks(), 401, 'hvl:ltik-invalid');
    // Assert
    expect([page.ends, page.urls(), page.sent]).toEqual([[{ statusText: 'Canvas' }], [], []]);
    expect(page.ns.libraryCache).toEqual({});
  });
});
