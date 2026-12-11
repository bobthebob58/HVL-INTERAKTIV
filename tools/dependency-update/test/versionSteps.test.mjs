/**
 * Tests how the monthly update reads and compares versions (D-215): only a plain version counts, the parts are
 * compared as numbers, and a step is taken only inside one major version (for `0.x`, inside one minor version).
 *
 * Spec: NFR-009, SEC-007
 */
import { describe, expect, it } from 'vitest';
import { isNewer, mayStep, sameLine, tagVersion, versionParts } from '../versionSteps.mjs';

describe('[NFR-009] the versions the monthly update compares', () => {
  it('[SEC-007] only three whole numbers without leading zeros are a plain version', () => {
    expect(versionParts('16.5.0')).toEqual([16, 5, 0]);
    for (const version of ['v1.2.3', '1.2.3-beta.1', '1.2.3.4', '1.02.3', '1.2', '1.2.x', '', undefined, 123])
      expect(versionParts(version)).toBeUndefined();
  });

  it('[NFR-009] a tag may carry one leading v, and names no version with anything else around it', () => {
    expect(tagVersion('v7.2.0')).toBe('7.2.0');
    expect(tagVersion('7.2.0')).toBe('7.2.0');
    for (const tag of ['vv7.2.0', 'v7.2.0.1', 'v7', 'v7.2.0-rc.1', 'release-7.2.0', undefined])
      expect(tagVersion(tag)).toBeUndefined();
  });

  it('[SEC-007] the parts are compared as numbers, so 3.2.10 is newer than 3.2.9', () => {
    expect(isNewer('3.2.10', '3.2.9')).toBe(true);
    expect(isNewer('3.10.0', '3.9.9')).toBe(true);
    expect(isNewer('10.0.0', '9.9.9')).toBe(true);
    expect(isNewer('3.2.9', '3.2.10')).toBe(false);
    expect(isNewer('3.2.9', '3.2.9')).toBe(false);
    expect(isNewer('3.2.10-beta.1', '3.2.9')).toBe(false);
  });

  it('[SEC-007] a step is taken inside one major version, and never from 9 to 10', () => {
    expect(mayStep('9.1.0', '9.0.5')).toBe(true);
    expect(mayStep('10.0.0', '9.9.9')).toBe(false);
    expect(mayStep('9.9.9', '10.0.0')).toBe(false);
    expect(mayStep('9.0.5', '9.0.5')).toBe(false);
  });

  it('[SEC-007] before version 1 a minor version counts as a major one and is not taken', () => {
    expect(sameLine('0.28.21', '0.28.20')).toBe(true);
    expect(mayStep('0.28.21', '0.28.20')).toBe(true);
    expect(sameLine('0.29.0', '0.28.20')).toBe(false);
    expect(mayStep('0.29.0', '0.28.20')).toBe(false);
    expect(mayStep('1.0.0', '0.28.20')).toBe(false);
  });
});
