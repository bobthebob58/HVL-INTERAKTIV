/**
 * Integration tests of the session answer's `account` (D-177): one person's sessions give the same value and two
 * people's differ, so a page can tell whether the session behind its cookie is still its own person's; the value is
 * no user ID and not the identity hash the database keeps.
 *
 * Spec: AUTH-003, DATA-002
 */
import request from 'supertest';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { SESSION_COOKIE } from '../../../src/auth/session/sessionCookies.js';
import { describeWithServices } from '../../support/services.js';
import { loginWithFeide, openFeideTestbed, type FeideTestbed } from '../../support/feideTestbed.js';

describeWithServices('[AUTH-003] the account in the session answer', () => {
  let tb: FeideTestbed;
  beforeAll(async () => {
    tb = await openFeideTestbed();
  }, 60_000);
  afterAll(() => tb.close());

  /** Signs a mock Feide user in and reads the session answer. */
  const signIn = async (user: string) => {
    const { sessionCookie = '' } = await loginWithFeide(tb, user);
    const answer = await request(tb.app).get('/auth/session').set('Cookie', sessionCookie);
    const sid = sessionCookie.slice(`${SESSION_COOKIE}=`.length);
    return { sid, account: String(answer.body.account) };
  };

  it('[AUTH-003] is the same for two sessions of one person and differs for two people', async () => {
    // Act
    const first = await signIn('author');
    const again = await signIn('author');
    const other = await signIn('student');
    // Assert
    expect(again.sid).not.toBe(first.sid);
    expect(again.account).toBe(first.account);
    expect(other.account).not.toBe(first.account);
    expect(first.account).toMatch(/^[\w-]{43}$/);
  });

  it('[DATA-002] is neither the user ID nor the identity hash the database keeps', async () => {
    // Arrange
    const { sid, account } = await signIn('student');
    const userId = (await tb.sessions.get(sid))?.userId ?? '';
    const identities = await tb.db.identity.findMany({ where: { userId }, select: { subjectHash: true } });
    // Assert
    expect(userId).not.toBe('');
    expect(account).not.toContain(userId);
    expect(account).not.toContain(userId.replaceAll('-', ''));
    expect(identities.length).toBeGreaterThan(0);
    expect(identities.map((identity) => identity.subjectHash)).not.toContain(account);
  });
});
