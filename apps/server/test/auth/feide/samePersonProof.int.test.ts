/**
 * Integration tests of the same-person proof in the session answer (D-177): a page that sends the proof it was given
 * hears whether the session behind its cookie is still its person's, after a new login of the same person too; the
 * answer gives a new proof each time and never a value that names the person.
 *
 * Spec: AUTH-003, DATA-002
 */
import { PERSON_PROOF_HEADER_NAME } from '@hvl-interaktiv/api-contract';
import request from 'supertest';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { describeWithServices } from '../../support/services.js';
import { loginWithFeide, openFeideTestbed, type FeideTestbed } from '../../support/feideTestbed.js';

describeWithServices('[AUTH-003] the same-person proof in the session answer', () => {
  let tb: FeideTestbed;
  beforeAll(async () => {
    tb = await openFeideTestbed();
  }, 60_000);
  afterAll(() => tb.close());

  /** Signs a mock Feide user in and returns the session cookie. */
  const signIn = async (user: string) => (await loginWithFeide(tb, user)).sessionCookie ?? '';
  /** The session answer for a cookie, with a proof sent along when given. */
  const session = (cookie: string, proof?: string) => {
    const call = request(tb.app).get('/auth/session').set('Cookie', cookie);
    return proof === undefined ? call : call.set(PERSON_PROOF_HEADER_NAME, proof);
  };

  it('[AUTH-003] says the same person for a new login of the one the page was opened by, and not for someone else', async () => {
    // Arrange: a page opened in the author's first session keeps its proof
    const opened = String((await session(await signIn('author'))).body.personProof);
    // Act: the author signs in again; then the student signs in
    const again = await session(await signIn('author'), opened);
    const other = await session(await signIn('student'), opened);
    // Assert
    expect(again.body.samePerson).toBe(true);
    expect(other.body.samePerson).toBe(false);
  });

  it('[DATA-002] gives a new proof in every answer and says nothing about the person without one', async () => {
    // Arrange
    const cookie = await signIn('student');
    // Act
    const [one, two] = [await session(cookie), await session(cookie)];
    // Assert
    expect(one.body.personProof).toMatch(/^[\w-]{22}\.[\w-]{43}$/);
    expect(two.body.personProof).not.toBe(one.body.personProof);
    expect(one.body).not.toHaveProperty('samePerson');
    expect(one.body).not.toHaveProperty('account');
  });
});
