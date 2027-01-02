/**
 * Integration tests through the whole app with the built web app of a session cookie whose session is over: every
 * route answers as it answers a browser without a cookie, except that a refusal under `/h5p` says that the session
 * has run out, and no answer orders the browser to delete the cookie. Requests of an old tab answered after a new
 * sign-in therefore leave the new session alone, on the H5P routes and on a web-app page.
 *
 * Spec: AUTH-003
 */
import request, { type Response } from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { newOpaqueId } from '../../src/auth/session/opaqueIds.js';
import { SESSION_COOKIE } from '../../src/auth/session/sessionCookies.js';
import { sessionRedisKey } from '../../src/auth/session/SessionStore.js';
import { SERVED_THEME_FILES, THEME_PATH } from '../../src/h5p/h5pAssets.js';
import { loadWebApp, type WebApp } from '../../src/web/nextWebApp.js';
import { openAppTestbed, type AppTestbed } from '../support/appTestbed.js';
import { BrowserCookieJar } from '../support/browserCookieJar.js';
import { describeWithServices } from '../support/services.js';
import { WEB_APP_BUILT } from './webTestServer.js';

if (!WEB_APP_BUILT) console.warn('Web app tests skipped: apps/web is not built (npm run build).');

const ACTIVITY = '0192f1a2-3b4c-7d5e-8f60-000000000001';
const [theme] = SERVED_THEME_FILES;

/** An answer without what differs between any two answers: times, and random values (nonces, states, IDs). */
const comparable = (res: Response) => {
  const { date: _date, etag: _etag, ...headers } = res.headers as Record<string, unknown>;
  return JSON.parse(
    JSON.stringify({ status: res.status, headers, text: res.text }).replace(/[\w+/-]{22,}={0,2}/g, '#'),
  ) as { status: number; headers: Record<string, unknown>; text: string };
};

(WEB_APP_BUILT ? describeWithServices : describe.skip)(
  '[AUTH-003] a session cookie whose session is over',
  () => {
    let web: WebApp;
    let tb: AppTestbed;
    let published: string;
    beforeAll(async () => {
      web = await loadWebApp('prod');
      tb = await openAppTestbed(undefined, { web });
      published = await tb.activity(await tb.staffAccount(), { published: true });
    }, 120_000);
    afterAll(async () => {
      await tb?.close();
      await web?.close();
    });

    const ask = (method: 'get' | 'head' | 'post' | 'put', path: string, cookie?: string) => {
      const call = request(tb.app)[method](path.replace(':published', published));
      return cookie === undefined ? call : call.set('Cookie', cookie);
    };
    const withBoth = async (method: 'get' | 'head' | 'post' | 'put', path: string) => ({
      none: comparable(await ask(method, path)),
      dead: comparable(await ask(method, path, `${SESSION_COOKIE}=${newOpaqueId()}`)),
    });

    it.each([
      ['get', '/', 200],
      ['get', '/hjelp', 200],
      ['get', '/laeringsdesign', 200],
      ['get', '/aktivitet/:published', 200],
      ['get', '/aktivitet/ny', 200],
      ['get', '/no-such-page', 404],
      ['get', '/auth/session', 401],
      ['get', '/auth/logged-out', 200],
      ['get', '/auth/feide/login', 302],
      ['get', '/auth/feide/callback?state=x&code=y', 400],
      ['post', '/auth/logout', 303],
      ['get', '/api/me', 401],
      ['get', '/api/content', 401],
      ['get', '/api/studio', 200],
      ['get', `/h5p${THEME_PATH}/${theme?.name}?version=${theme?.version}`, 200],
      ['get', '/h5p/boot/editorPage.js', 200],
      ['get', '/h5p/core/js/h5p.js', 200],
      ['get', '/h5p/core/no-such-file.js', 404],
      ['get', '/h5p/play/:published', 302],
      ['head', '/h5p/play/:published', 302],
      ['get', `/h5p/play/${ACTIVITY}`, 302],
      ['get', '/h5p/edit/:published', 302],
      ['get', '/h5p/new', 302],
      ['get', '/h5p/no-such-route', 404],
      ['get', '/lti/play', 401],
    ] as const)('[AUTH-003] %s %s answers as it does without a cookie (%i)', async (method, path, status) => {
      // Act
      const { none, dead } = await withBoth(method, path);
      // Assert
      expect(none.status).toBe(status);
      expect(dead).toEqual(none);
      expect(String(dead.headers['set-cookie'])).not.toContain(SESSION_COOKIE);
    });

    it.each([
      ['get', '/h5p/params/:published'],
      ['get', '/h5p/contentUserData/:published/state/0'],
      ['post', '/h5p/contentUserData/:published/state/0'],
      ['get', '/h5p/ajax?action=content-type-cache'],
      ['get', '/h5p/download/:published'],
      ['put', '/h5p/content/:published'],
      ['post', '/h5p/content/:published/copy'],
    ] as const)('[AUTH-003] %s %s refuses it as without a cookie, and says why', async (method, path) => {
      // Act
      const { none, dead } = await withBoth(method, path);
      // Assert: the same status and headers; the code and its message are the truer ones
      const { 'content-length': _none, ...headers } = none.headers;
      const { 'content-length': _dead, ...deadHeaders } = dead.headers;
      expect([none.status, dead.status]).toEqual([401, 401]);
      expect(deadHeaders).toEqual(headers);
      expect(headers['set-cookie']).toBeUndefined();
      expect(JSON.parse(none.text)).toMatchObject({ errorCode: 'error.unauthenticated' });
      expect(JSON.parse(dead.text)).toMatchObject({
        errorCode: 'hvl:session-expired',
        message: 'Økta di har gått ut. Logg inn på nytt.',
      });
    });

    it('[AUTH-003] a file kept by caches for a year keeps its cache rule and sets no cookie', async () => {
      // Arrange: a script of a page
      const script = /"(\/_next\/static\/[^"]+\.js)"/.exec((await ask('get', '/hjelp')).text)?.[1] ?? '';
      // Act
      const { none, dead } = await withBoth('get', script);
      // Assert
      expect(script).toMatch(/^\/_next\/static\//);
      expect(dead).toEqual(none);
      expect(dead).toMatchObject({
        status: 200,
        headers: { 'cache-control': 'public, max-age=31536000, immutable' },
      });
      expect(dead.headers['set-cookie']).toBeUndefined();
    });

    it.each(['replaced by the sign-in', 'run out before it'])(
      '[AUTH-003] an old tab whose session is %s: its late answers leave the new sign-in alone',
      async (ending) => {
        // Arrange: the tab asks for its data, its player frame and a page
        const browser = new BrowserCookieJar(tb.app);
        await browser.signIn(tb.mock.feide, 'author');
        const tab = [`/h5p/params/${published}`, `/h5p/play/${published}`, `/aktivitet/${published}`];
        const early = tab.map((path) => browser.send(path));
        const late = tab.map((path) => browser.send(path));
        const replaced = ending === 'replaced by the sign-in';
        if (!replaced) await tb.redis.del(sessionRedisKey(browser.value(SESSION_COOKIE) ?? ''));
        // Act
        const before = [];
        for (const sent of early) before.push(await sent.arrive());
        const callback = await browser.signIn(tb.mock.feide, 'author');
        const fresh = browser.value(SESSION_COOKIE);
        const after = [];
        for (const sent of late) after.push(await sent.arrive());
        // Assert
        expect(callback.status).toBe(303);
        expect(before.map((res) => res.status)).toEqual(replaced ? [200, 200, 200] : [401, 302, 200]);
        expect(after.map((res) => res.status)).toEqual([401, 302, 200]);
        expect(fresh).toBeDefined();
        expect(browser.value(SESSION_COOKIE)).toBe(fresh);
        expect((await browser.send(`/h5p/play/${published}`).arrive()).status).toBe(200);
        for (const res of [...before, ...after]) expect(res.headers['set-cookie']).toBeUndefined();
      },
    );
  },
);
