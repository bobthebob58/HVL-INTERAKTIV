/**
 * Unit tests for when the picker offers «Lag ny aktivitet» (D-201): only where the launch's platform links Feide
 * accounts and the web app (with the making route) runs, and whether the launch's account is joined to a Feide
 * account yet.
 *
 * Spec: LTI-005, AUTH-005
 */
import { describe, expect, it } from 'vitest';
import { createOfferFor } from '../../../src/lti/deepLinking/deepLinkCreateOffer.js';

const ISSUER = 'https://canvas.example';
const CLIENT = '10000000000001';
const launch = { principal: { userId: 'u1' }, facts: { issuer: ISSUER, clientId: CLIENT } };

/** A database that counts Feide identities and records what it was asked. */
function countingDb(feideIdentities: number) {
  const asked: unknown[] = [];
  return {
    asked,
    identity: {
      count: async (args: unknown) => {
        asked.push(args);
        return feideIdentities;
      },
    },
  };
}

const linking = (issuer: string, clientId: string) => issuer === ISSUER && clientId === CLIENT;

describe('[LTI-005] when the picker offers «Lag ny aktivitet»', () => {
  it('[LTI-005] offers it, joined, to an account with a Feide identity on a linking platform', async () => {
    // Arrange
    const db = countingDb(1);
    // Act
    const offer = await createOfferFor({ db, linksFeide: linking, webAppRuns: true }, launch);
    // Assert
    expect(offer).toEqual({ joined: true });
    expect(db.asked).toEqual([{ where: { userId: 'u1', provider: 'feide' } }]);
  });

  it('[AUTH-005] offers it, not yet joined, to an account with no Feide identity', async () => {
    const offer = await createOfferFor({ db: countingDb(0), linksFeide: linking, webAppRuns: true }, launch);
    expect(offer).toEqual({ joined: false });
  });

  it('[AUTH-005] offers nothing where the platform does not link Feide accounts', async () => {
    // Arrange
    const db = countingDb(1);
    const other = { ...launch, facts: { issuer: ISSUER, clientId: 'another-client' } };
    // Act
    const offer = await createOfferFor({ db, linksFeide: linking, webAppRuns: true }, other);
    // Assert
    expect(offer).toBeUndefined();
    expect(db.asked).toEqual([]);
  });

  it('[LTI-005] offers nothing when the web app, and so the making route, does not run', async () => {
    // Arrange
    const db = countingDb(1);
    // Act
    const offer = await createOfferFor({ db, linksFeide: linking, webAppRuns: false }, launch);
    // Assert
    expect(offer).toBeUndefined();
    expect(db.asked).toEqual([]);
  });
});
