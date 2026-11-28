/**
 * Unit tests for `SUPPORT_EMAIL`, the address problem reports go to (D-156): unset or empty means no address, one
 * plain address is kept as written, and anything that could add a recipient, a header or a name part to a
 * `mailto:` link stops the start with a message that names the variable and never its value.
 *
 * Spec: PROD-015
 */
import { describe, expect, it } from 'vitest';
import { loadEnv } from '../../src/config/env.js';
import { SUPPORT_ADDRESS_PATTERN } from '../../src/config/envParsers.js';
import { envProblems, VALID_ENV } from '../support/authEnv.js';

describe('[PROD-015] SUPPORT_EMAIL', () => {
  it('[PROD-015] is not set by default, and an empty value means not set', () => {
    // Act
    const unset = loadEnv(VALID_ENV).SUPPORT_EMAIL;
    const empty = loadEnv({ ...VALID_ENV, SUPPORT_EMAIL: '' }).SUPPORT_EMAIL;
    // Assert
    expect(unset).toBeUndefined();
    expect(empty).toBeUndefined();
  });

  it.each(['interaktiv-hjelp@hvl.no', 'Hjelp.Interaktiv@HVL.no', 'alu_support@stud.hvl.no', 'a@b.no'])(
    '[PROD-015] keeps the plain address %s as written',
    (address) => {
      expect(loadEnv({ ...VALID_ENV, SUPPORT_EMAIL: address }).SUPPORT_EMAIL).toBe(address);
    },
  );

  it.each([
    ['a domain without a dot', 'hjelp@hvl'],
    ['no local part', '@hvl.no'],
    ['an empty domain label', 'hjelp@hvl..no'],
    ['a name part', 'Hjelp <hjelp@hvl.no>'],
    ['two addresses', 'a@hvl.no,b@hvl.no'],
    ['an added recipient', 'a@hvl.no?bcc=b@example.com'],
    ['an added header', 'a@hvl.no&cc=b@example.com'],
    ['a percent sign', 'a%40b@hvl.no'],
    ['a plus sign', 'a+b@hvl.no'],
    ['a space', 'a b@hvl.no'],
    ['a line break', 'a@hvl.no\nBcc: b@example.com'],
    ['more than 254 characters', `${'a'.repeat(250)}@hvl.no`],
    ['a dot first in the name', '.hjelp@hvl.no'],
    ['two dots in a row', 'interaktiv..hjelp@hvl.no'],
    ['a dot last in the name', 'hjelp.@hvl.no'],
    ['a label that starts with a hyphen', 'hjelp@-hvl.no'],
    ['a label that ends with a hyphen', 'hjelp@hvl-.no'],
    ['a last label of digits', 'hjelp@hvl.1'],
    ['a last label of one letter', 'hjelp@hvl.n'],
  ])('[PROD-015] refuses %s at start-up, naming the variable and not the value', (_what, address) => {
    // Act
    const problems = envProblems({ ...VALID_ENV, SUPPORT_EMAIL: address });
    // Assert
    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatch(/^SUPPORT_EMAIL:/);
    expect(problems[0]).not.toContain(address);
    expect(SUPPORT_ADDRESS_PATTERN.test(address)).toBe(false);
  });
});
