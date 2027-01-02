/**
 * Unit tests of the fingerprint of a stored activity (D-248): each part a save replaces changes it, and nothing else of
 * the row is in it.
 *
 * Spec: PROD-013
 */
import { describe, expect, it } from 'vitest';
import { contentFingerprint } from '../../src/content/contentFingerprint.js';

const ROW = {
  mainLibrary: 'H5P.MultiChoice',
  title: 'Q',
  params: { question: 'Kva?', answers: ['Ja', 'Nei'] },
  metadata: { title: 'Q', license: 'U' },
};

describe('[PROD-013] the fingerprint of a stored activity', () => {
  it('[PROD-013] is the same for the same content, whatever else the row holds', () => {
    const published = { ...structuredClone(ROW), status: 'published', version: 7, updatedAt: new Date() };
    expect(contentFingerprint(published)).toBe(contentFingerprint(ROW));
    expect(contentFingerprint(ROW)).toMatch(/^[0-9a-f]{64}$/);
  });

  it.each([
    ['the content type', { mainLibrary: 'H5P.Blanks' }],
    ['the title', { title: 'Ny' }],
    ['the parameters', { params: { ...ROW.params, answers: ['Nei', 'Ja'] } }],
    ['the metadata', { metadata: { ...ROW.metadata, license: 'CC BY' } }],
  ])('[PROD-013] is another one when %s is another', (_part, change) => {
    expect(contentFingerprint({ ...ROW, ...change })).not.toBe(contentFingerprint(ROW));
  });
});
