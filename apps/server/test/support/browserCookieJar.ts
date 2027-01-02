/**
 * browserCookieJar — the cookies of one browser, shared by its tabs: a request takes the cookies of the moment it is
 * sent, and an answer changes them at the moment it arrives.
 *
 * Why: what an answer does to a cookie depends on when it arrives, not on when its request left. A test that says
 *      «this request was sent before that one and answered after it» needs both moments apart, without waiting for a
 *      time.
 * Spec: AUTH-003
 * Invariants:
 *   - `send` copies the cookies and does not reach the app; `arrive` on what it returns does, with those cookies.
 *   - `Set-Cookie` is obeyed in the order the answers arrive, by name alone; `Max-Age=0` deletes the cookie whatever
 *     its value, as a browser does.
 * Collaborators: ../../src/auth/session/sessionCookies.ts, ./feideTestbed.ts.
 * Tests: used by apps/server/test/auth/session/lateAnswer.int.test.ts and
 *   apps/server/test/web/webAppDeadCookie.int.test.ts
 */
import type { Express } from 'express';
import request, { type Response } from 'supertest';
import type { MockFeide } from '../../../../tools/mock-platform/mockPlatform.mjs';

/** A request on its way: `arrive` lets it reach the app and its answer reach the browser. */
export interface RequestOnItsWay {
  arrive(): Promise<Response>;
}

/** One browser with its cookies. */
export class BrowserCookieJar {
  private readonly cookies = new Map<string, string>();

  /** @param app - The app every request goes to. */
  constructor(private readonly app: Express) {}

  /**
   * The value of a cookie.
   * @param name - The cookie's name.
   * @returns The value, or undefined when the browser has no such cookie.
   */
  value(name: string): string | undefined {
    return this.cookies.get(name);
  }

  /**
   * Sends a request with the cookies of this moment; it reaches the app when `arrive` is called.
   * @param path - Path and query.
   * @param form - Form fields; with them the request is a POST.
   * @returns The request on its way.
   */
  send(path: string, form?: Record<string, string>): RequestOnItsWay {
    const cookie = [...this.cookies].map(([name, value]) => `${name}=${value}`).join('; ');
    return {
      arrive: async () => {
        const call = form
          ? request(this.app).post(path).type('form').send(form)
          : request(this.app).get(path);
        const res = await (cookie === '' ? call : call.set('Cookie', cookie));
        this.obey(res);
        return res;
      },
    };
  }

  /**
   * Signs a mock Feide user in, following the redirects as a tab does.
   * @param feide - The mock Feide.
   * @param userKey - The user, e.g. `author`.
   * @param atFeide - What happens while the person is at Feide.
   * @returns The callback's answer.
   */
  async signIn(feide: MockFeide, userKey: string, atFeide?: () => Promise<unknown>): Promise<Response> {
    feide.nextLogin(userKey);
    const start = await this.send('/auth/feide/login').arrive();
    const authorize = await fetch(String(start.headers.location), { redirect: 'manual' });
    await atFeide?.();
    const callback = new URL(authorize.headers.get('location') ?? '');
    return this.send(`${callback.pathname}${callback.search}`).arrive();
  }

  private obey(res: Response): void {
    for (const line of (res.headers['set-cookie'] ?? []) as unknown as string[]) {
      const [pair = '', ...attributes] = line.split('; ');
      const equals = pair.indexOf('=');
      const name = pair.slice(0, equals);
      if (attributes.includes('Max-Age=0')) this.cookies.delete(name);
      else this.cookies.set(name, pair.slice(equals + 1));
    }
  }
}
