/**
 * Integration tests of requests that older tabs sent before the same browser signed in again: whenever their answers
 * arrive, before the login starts, while the person is at Feide or after the callback, none of them deletes the new
 * session's cookie. The answer to a logout is the exception D-249 names. Through the real session middleware and login
 * routes on Redis, with the mock Feide and a cookie jar that obeys answers as they arrive.
 *
 * Spec: AUTH-003
 */
import type { Response as ExpressResponse } from 'express';
import type { Response } from 'supertest';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { SESSION_COOKIE } from '../../../src/auth/session/sessionCookies.js';
import { sessionRedisKey } from '../../../src/auth/session/SessionStore.js';
import { BrowserCookieJar } from '../../support/browserCookieJar.js';
import { openFeideTestbed, type FeideTestbed } from '../../support/feideTestbed.js';
import { describeWithServices } from '../../support/services.js';

const WHO = '/auth/session';
/** A route of this test whose answer waits until the test gives it. */
const SLOW = '/slow-answer';

describeWithServices('[AUTH-003] late answers to older tabs', () => {
  let tb: FeideTestbed;
  /** The requests that have passed the session middleware and wait for their answer. */
  const waiting: ExpressResponse[] = [];
  beforeAll(async () => {
    tb = await openFeideTestbed();
    tb.app.get(SLOW, (_req, res) => void waiting.push(res));
  }, 60_000);
  afterAll(() => tb.close());

  /** A browser signed in as the author, and the session ID it got. */
  const signedIn = async () => {
    const browser = new BrowserCookieJar(tb.app);
    await browser.signIn(tb.feide, 'author');
    return { browser, sid: browser.value(SESSION_COOKIE) ?? '' };
  };
  /** What happens to a session nobody ended: Redis drops its key after 2 hours without a request. */
  const runOut = async (sid: string) => expect(await tb.redis.del(sessionRedisKey(sid))).toBe(1);
  const seen = (answers: readonly Response[]) =>
    answers.map((res) => [res.status, res.headers['set-cookie']]);
  /** The browser holds exactly this session, and it is alive. */
  const expectSignedIn = async (browser: BrowserCookieJar, fresh: string | undefined) => {
    expect(fresh).toMatch(/^[\w-]{43}$/);
    expect(browser.value(SESSION_COOKIE)).toBe(fresh);
    expect((await browser.send(WHO).arrive()).status).toBe(200);
  };
  /**
   * Signs in while four requests of older tabs are on their way: one is answered before the login starts, one while
   * the person is at Feide, and two after the callback.
   */
  const signInAmongOlder = async (
    browser: BrowserCookieJar,
    person: string,
    happens: { beforeLogin?: () => Promise<unknown>; atFeide?: () => Promise<unknown> } = {},
  ) => {
    const [first, second, ...rest] = [1, 2, 3, 4].map(() => browser.send(WHO));
    await happens.beforeLogin?.();
    const answers = [await first!.arrive()];
    await browser.signIn(tb.feide, person, async () => {
      await happens.atFeide?.();
      answers.push(await second!.arrive());
    });
    const fresh = browser.value(SESSION_COOKIE);
    for (const sent of rest) answers.push(await sent.arrive());
    return { fresh, answers };
  };

  it.each(['author', 'student'])(
    '[AUTH-003] a sign-in (as %s) that replaces a live session stays, whenever older requests are answered',
    async (person) => {
      // Arrange
      const { browser, sid } = await signedIn();
      // Act
      const { fresh, answers } = await signInAmongOlder(browser, person);
      // Assert: the old session answers until the callback ends it, and no answer touches a cookie
      expect(fresh).not.toBe(sid);
      await expectSignedIn(browser, fresh);
      expect(seen(answers)).toEqual([200, 200, 401, 401].map((status) => [status, undefined]));
    },
  );

  it('[AUTH-003] a sign-in after the session ran out by itself stays, whenever older requests are answered', async () => {
    // Arrange
    const { browser, sid } = await signedIn();
    // Act
    const { fresh, answers } = await signInAmongOlder(browser, 'author', { beforeLogin: () => runOut(sid) });
    // Assert
    await expectSignedIn(browser, fresh);
    expect(seen(answers)).toEqual([401, 401, 401, 401].map((status) => [status, undefined]));
  });

  it('[AUTH-003] a sign-in stays when the old session runs out while the person is at Feide', async () => {
    // Arrange
    const { browser, sid } = await signedIn();
    // Act
    const { fresh, answers } = await signInAmongOlder(browser, 'author', { atFeide: () => runOut(sid) });
    // Assert
    await expectSignedIn(browser, fresh);
    expect(seen(answers)).toEqual([200, 401, 401, 401].map((status) => [status, undefined]));
  });

  it('[AUTH-003] a sign-in after a logout stays, whenever older requests are answered', async () => {
    // Arrange
    const { browser } = await signedIn();
    const csrf = (await browser.send(WHO).arrive()).body.csrfToken as string;
    let afterLogout: string | undefined = 'not asked';
    const logOut = async () => {
      expect((await browser.send('/auth/logout', { csrf }).arrive()).status).toBe(303);
      afterLogout = browser.value(SESSION_COOKIE);
    };
    // Act
    const { fresh, answers } = await signInAmongOlder(browser, 'author', { beforeLogin: logOut });
    // Assert: the logout itself deletes the cookie of the session it ended
    expect(afterLogout).toBeUndefined();
    await expectSignedIn(browser, fresh);
    expect(seen(answers)).toEqual([401, 401, 401, 401].map((status) => [status, undefined]));
  });

  it('[AUTH-003] a sign-in stays when requests reached the server before it and are answered after it', async () => {
    // Arrange: two slow requests of a tab whose session has run out
    const { browser, sid } = await signedIn();
    await runOut(sid);
    const slow = [browser.send(SLOW).arrive(), browser.send(SLOW).arrive()];
    await expect.poll(() => waiting.length, { timeout: 15_000 }).toBe(2);
    // Act
    await browser.signIn(tb.feide, 'author');
    const fresh = browser.value(SESSION_COOKIE);
    for (const res of waiting) res.json({});
    const answers = await Promise.all(slow);
    // Assert
    await expectSignedIn(browser, fresh);
    expect(seen(answers)).toEqual([200, 200].map((status) => [status, undefined]));
  });

  it('[AUTH-003] a logout with a cookie whose session has run out changes no cookie', async () => {
    // Arrange
    const { browser, sid } = await signedIn();
    await runOut(sid);
    // Act
    const res = await browser.send('/auth/logout', { csrf: 'x' }).arrive();
    // Assert: the browser keeps the dead ID, which opens nothing, until it signs in or closes
    expect([res.status, res.headers.location, res.headers['set-cookie']]).toEqual([303, '/', undefined]);
    expect(browser.value(SESSION_COOKIE)).toBe(sid);
    expect((await browser.send(WHO).arrive()).status).toBe(401);
  });
});
