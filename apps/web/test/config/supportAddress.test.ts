/**
 * Tests for reading the support address Express passes in its request header (D-156): a plain address is kept, and
 * anything else is no address, so the link is hidden; the rule is the server's, letter for letter.
 *
 * Spec: PROD-015
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  SUPPORT_ADDRESS_PATTERN,
  SUPPORT_HEADER,
  supportAddressFromHeader,
} from '../../src/config/supportAddress';

/** The server's settings parsers, where the start-up check keeps the same rule. */
const serverParsers = readFileSync(
  fileURLToPath(new URL('../../../server/src/config/envParsers.ts', import.meta.url)),
  'utf8',
);

describe('[PROD-015] the support address header', () => {
  it('[PROD-015] keeps a plain address, under the header name Express uses', () => {
    expect(SUPPORT_HEADER).toBe('x-hvli-support');
    expect(supportAddressFromHeader('interaktiv-hjelp@hvl.no')).toBe('interaktiv-hjelp@hvl.no');
  });

  it.each([null, '', 'hjelp@hvl', 'a@hvl.no?bcc=b@example.com', 'a@hvl.no,b@hvl.no', 'Hjelp <a@hvl.no>'])(
    '[PROD-015] reads %j as no address',
    (value) => {
      expect(supportAddressFromHeader(value)).toBeUndefined();
    },
  );

  it('[PROD-015] checks by the same rule as the server’s start-up check', () => {
    // Act
    const serverRule = /export const SUPPORT_ADDRESS_PATTERN =\s*\/(.+)\/;/.exec(serverParsers)?.[1];
    // Assert
    expect(serverRule).toBe(SUPPORT_ADDRESS_PATTERN.source);
  });
});
