/**
 * Tests of the proof a page keeps of whose session it was opened in (D-177): new for every answer and naming no one,
 * checked by the server alone, under every key of the identity ring, with its own purpose key.
 *
 * Spec: AUTH-003, DATA-002
 */
import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { isSamePerson, personProof } from '../../../src/auth/session/samePersonProof.js';
import { IdentityHasher } from '../../../src/security/keys/IdentityHasher.js';
import { parseKeyring, purposeKey } from '../../../src/security/keys/keyring.js';

const key = (fill: number) => Buffer.alloc(32, fill).toString('base64');
const ring = (spec: string) => new IdentityHasher(parseKeyring(spec));
const USER = '0192f0c4-0000-7000-8000-00000000a11c';
const OTHER = '0192f0c4-0000-7000-8000-0000000000b0';

describe('[AUTH-003] the same-person proof', () => {
  it('[DATA-002] is new in every answer, shares nothing between two of one person, and holds no user ID', () => {
    // Arrange
    const hasher = ring(`k1=${key(1)}`);
    // Act
    const [one, two] = [personProof(hasher, USER), personProof(hasher, USER)];
    // Assert
    expect(one).toMatch(/^[\w-]{22}\.[\w-]{43}$/);
    expect(one.split('.')[0]).not.toBe(two.split('.')[0]);
    expect(one.split('.')[1]).not.toBe(two.split('.')[1]);
    expect(one).not.toContain(USER);
    expect(one).not.toContain(USER.replaceAll('-', ''));
  });

  it('[AUTH-003] is the same person’s for the user it was made for and nobody else’s; a changed or malformed proof is nobody’s', () => {
    // Arrange
    const hasher = ring(`k1=${key(1)}`);
    const proof = personProof(hasher, USER);
    const [nonce = '', mac = ''] = proof.split('.');
    const flipped = `${nonce}.${mac.slice(0, -1)}${mac.endsWith('A') ? 'B' : 'A'}`;
    // Act and assert
    expect(isSamePerson(hasher, USER, proof)).toBe(true);
    expect(isSamePerson(hasher, OTHER, proof)).toBe(false);
    for (const bad of [flipped, `${nonce}.`, '', 'x.y', `${proof}.`, ` ${proof}`]) {
      expect(isSamePerson(hasher, USER, bad), bad).toBe(false);
    }
  });

  it('[AUTH-003] survives a rotation of the identity ring while the old key is in it, and not after it is removed', () => {
    // Arrange
    const proof = personProof(ring(`k1=${key(1)}`), USER);
    // Act and assert
    expect(isSamePerson(ring(`k2=${key(2)},k1=${key(1)}`), USER, proof)).toBe(true);
    expect(isSamePerson(ring(`k2=${key(2)}`), USER, proof)).toBe(false);
  });

  it('[DATA-002] is made with a purpose key of its own, not with the identity hashes’ keys', () => {
    // Arrange
    const keys = parseKeyring(`k1=${key(1)}`);
    // Act
    const proof = personProof(new IdentityHasher(keys), USER);
    const [nonce = '', mac = ''] = proof.split('.');
    const macWith = (purpose: Parameters<typeof purposeKey>[1]) =>
      createHmac('sha256', purposeKey(keys.keys[0]!, purpose))
        .update(`${nonce}|${USER}`, 'utf8')
        .digest('base64url');
    // Assert
    expect(mac).toBe(macWith('session-person'));
    expect(mac).not.toBe(macWith('identity-subject'));
    expect(mac).not.toBe(macWith('auth-audit-ip'));
  });
});
