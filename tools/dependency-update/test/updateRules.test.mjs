/**
 * Tests the rules of the monthly update (D-215): the committed rule file is well formed, its minimum age is the wait
 * Dependabot keeps, the libraries the weekly facts watch by name are all held, Dependabot leaves the held packages
 * alone, and a release's age is counted in whole days.
 *
 * Spec: NFR-009, SEC-007
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { readPins } from '../../factory/upstreamPins.mjs';
import { ageInDays, heldItem, isDay, oldEnough, readUpdateRules, ruleProblems } from '../updateRules.mjs';

const ROOT = new URL('../../../', import.meta.url);

describe('[NFR-009] the rules of the monthly update', () => {
  it('[SEC-007] the minimum age of a release is the wait Dependabot keeps for packages and actions (D-163)', () => {
    // Act
    const rules = readUpdateRules(ROOT);
    const { updates } = parse(readFileSync(new URL('.github/dependabot.yml', ROOT), 'utf8'));
    const waits = updates
      .filter((entry) => ['npm', 'github-actions'].includes(entry['package-ecosystem']))
      .map((entry) => entry.cooldown?.['default-days']);
    // Assert: SECURITY: the command a person or the scheduled run uses is never laxer than Dependabot
    expect(waits.length).toBeGreaterThan(1);
    expect(new Set(waits)).toEqual(new Set([rules.minimumAgeDays]));
  });

  it('[NFR-009] the committed rule file has no problems, and every library the weekly facts watch is held', () => {
    // Act
    const rules = readUpdateRules(ROOT);
    const watched = readPins(ROOT).npm.map((pin) => pin.name);
    // Assert
    expect(ruleProblems(rules)).toEqual([]);
    expect(watched.length).toBeGreaterThan(0);
    for (const name of watched) expect(heldItem(rules, name)?.kind, name).toBe('npm');
    expect(rules.held.map((item) => item.name)).toEqual([
      '@lumieducation/h5p-server',
      '@lumieducation/h5p-clamav-scanner',
      'ltijs',
      'H5P Core',
      'H5P editor',
      'ubuntu',
    ]);
  });

  it('[NFR-009] the H5P engine’s scanner is held with the engine, because it asks for an engine of its own version', () => {
    // Arrange
    const lock = JSON.parse(readFileSync(new URL('package-lock.json', ROOT), 'utf8')).packages;
    const scanner = lock['node_modules/@lumieducation/h5p-clamav-scanner'];
    const engine = lock['node_modules/@lumieducation/h5p-server'];
    // Act
    const held = heldItem(readUpdateRules(ROOT), '@lumieducation/h5p-clamav-scanner');
    // Assert
    expect(held).toMatchObject({ kind: 'npm', decision: 'D-232' });
    expect(scanner.dependencies['@lumieducation/h5p-server']).toBe(`^${scanner.version}`);
    expect(engine.version).toBe(scanner.version);
  });

  it('[NFR-009] Dependabot opens no version pull request for a held npm package, and may still open a security one', () => {
    // Act
    const held = readUpdateRules(ROOT).held.filter((item) => item.kind === 'npm');
    const { updates } = parse(readFileSync(new URL('.github/dependabot.yml', ROOT), 'utf8'));
    const ignored = updates
      .filter((entry) => entry['package-ecosystem'] === 'npm')
      .flatMap((entry) => entry.ignore)
      .filter((rule) => rule['dependency-name'] !== '*');
    // Assert
    // SECURITY: `update-types` stops version updates only. An entry that names `versions`, or nothing but the
    // package, would stop its security updates too, so the whole entry is compared.
    const allSteps = ['major', 'minor', 'patch'].map((step) => `version-update:semver-${step}`);
    expect(held.length).toBeGreaterThan(0);
    expect(ignored).toEqual(held.map((item) => ({ 'dependency-name': item.name, 'update-types': allSteps })));
  });

  it('[NFR-009] a package that is not on the list is not held, whatever its spelling resembles', () => {
    const rules = readUpdateRules(ROOT);
    expect(heldItem(rules, 'ltijs-sequelize')).toBeUndefined();
    expect(heldItem(rules, 'LTIJS')).toBeUndefined();
    expect(heldItem(rules, 'next')).toBeUndefined();
  });

  it('[NFR-009] a rule file without a whole positive age, or with a held item that gives no reason, is refused', () => {
    const held = [{ name: 'ltijs', kind: 'npm', decision: 'D-005', why: 'The LTI library.' }];
    expect(ruleProblems({ minimumAgeDays: 7, held })).toEqual([]);
    expect(ruleProblems({ minimumAgeDays: 0, held })).toHaveLength(1);
    expect(ruleProblems({ minimumAgeDays: 6.5, held })).toHaveLength(1);
    expect(ruleProblems({ minimumAgeDays: '7', held })).toHaveLength(1);
    expect(ruleProblems({ minimumAgeDays: 7 })).toHaveLength(1);
    expect(ruleProblems({ minimumAgeDays: 7, held: [{ ...held[0], why: '' }] })).toHaveLength(1);
    expect(ruleProblems({ minimumAgeDays: 7, held: [{ ...held[0], kind: 'other' }] })).toHaveLength(1);
    expect(ruleProblems({ minimumAgeDays: 7, held: [{ ...held[0], decision: 'none' }] })).toHaveLength(1);
    expect(ruleProblems({ minimumAgeDays: 7, held: [held[0], held[0]] })).toHaveLength(1);
  });

  it('[SEC-007] a release’s age is counted in whole days from when it came out to the start of today', () => {
    // Assert: SECURITY: the count rounds down, so «7 days» is never reached early
    expect(ageInDays('2026-12-04T00:00:00.000Z', '2026-12-11')).toBe(7);
    expect(ageInDays('2026-12-04T00:00:00.001Z', '2026-12-11')).toBe(6);
    expect(ageInDays('2026-12-11T09:00:00.000Z', '2026-12-11')).toBe(-1);
    expect(oldEnough('2026-12-04T00:00:00.000Z', '2026-12-11', { minimumAgeDays: 7 })).toBe(true);
    expect(oldEnough('2026-12-04T12:00:00.000Z', '2026-12-11', { minimumAgeDays: 7 })).toBe(false);
  });

  it('[SEC-007] a date that cannot be read is never old enough', () => {
    expect(ageInDays('soon', '2026-12-11')).toBeNaN();
    expect(oldEnough('soon', '2026-12-11', { minimumAgeDays: 7 })).toBe(false);
    expect(oldEnough(undefined, '2026-12-11', { minimumAgeDays: 7 })).toBe(false);
    expect(oldEnough('2026-12-01T00:00:00.000Z', 'today', { minimumAgeDays: 7 })).toBe(false);
  });

  it('[SEC-007] a day the calendar does not have is not «today», so no age is counted from it', () => {
    expect(isDay('2026-12-11')).toBe(true);
    expect(isDay('2028-02-29')).toBe(true);
    for (const day of ['2026-02-30', '2026-13-01', '2026-12-32', '11.12.2026', '2026-12-11T00:00', undefined])
      expect(isDay(day)).toBe(false);
    expect(ageInDays('2026-02-01T00:00:00.000Z', '2026-02-30')).toBeNaN();
  });
});
