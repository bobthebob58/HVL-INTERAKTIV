/**
 * Tests of Lumi's check of a file's first bytes, as ../../../src/h5p/libraries/lumiContentCheck.ts fits it: it
 * refuses no file our own check accepts, its other refusals stand, and Lumi calls it where the wrapper reaches.
 *
 * Spec: SEC-002, SEC-001
 */
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { useFittedContentCheck } from '../../../src/h5p/libraries/lumiContentCheck.js';
import { contentFileValidation } from '../../../src/h5p/lumiInternals.js';
import { FileTypeSniffer } from '../../../src/security/FileTypeSniffer.js';
import * as bytes from '../../support/sniffFixtures.js';

const dir = mkdtempSync(join(tmpdir(), 'lumi-check-'));
afterAll(() => rmSync(dir, { recursive: true, force: true }));
let counter = 0;
const place = (name: string, data: Buffer | string): string => {
  const folder = join(dir, String((counter += 1)));
  mkdirSync(folder);
  writeFileSync(join(folder, name), data);
  return join(folder, name);
};

// Lumi's own functions, before the wrapper takes their place.
const lumi = { ...contentFileValidation };
useFittedContentCheck();

const marked = (text: string): Buffer => Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), Buffer.from(text)]);
const CUES = 'WEBVTT\n\n00:00.000 --> 00:01.000\nHei\n';
/** Ordinary text files that Lumi's detection takes for another type. */
const TEXT_LUMI_REFUSES: [string, Buffer | string][] = [
  ['teksting.webvtt', CUES],
  ['merke.webvtt', marked(CUES)],
  ['klasse.csv', marked('namn;poeng\nÅse;3\n')],
  ['data.json', marked('[1]')],
  ['plan.txt', 'PLAN for veke 40\n'],
  ['plass.csv', 'PLASS;NAMN\n1;Kari\n'],
  ['notat.txt', '[notat] Hugs samtykke\n'],
];
const MISMATCH = { errorId: 'upload-validation-error', clientErrorId: 'file-type-mismatch' };

describe('[SEC-002] Lumi’s check of a file’s first bytes', () => {
  it('[SEC-002] refuses no file of an allowed type that our own check accepts, on either upload path', async () => {
    // Arrange
    const media: [string, Buffer][] = [
      ['telefon.mp4', bytes.ftyp('mp42')],
      ['film.mp4', bytes.ftyp('M4V ')],
      ['lyd.m4a', bytes.ftyp('mp42')],
      ['tale.ogg', bytes.ogg('opus')],
      ['tom.txt', Buffer.alloc(0)],
    ];
    const samples = await Promise.all(
      Object.entries(bytes.SAMPLES).map(async ([ext, make]) => [`file.${ext}`, await make()] as const),
    );
    // Act and assert
    for (const [name, data] of [...samples, ...media, ...TEXT_LUMI_REFUSES]) {
      const path = place(name, data);
      await expect(new FileTypeSniffer().sanitize(path), name).resolves.toBeDefined();
      await expect(contentFileValidation.validateFileContent(path), name).resolves.toBeUndefined();
      const upload = { name, tempFilePath: path, mimetype: '', size: data.length };
      await expect(contentFileValidation.validateContent(upload), name).resolves.toBeUndefined();
    }
  });

  it('[SEC-002] upstream pin: Lumi alone refuses these text files, so the wrapper is needed', async () => {
    // UPSTREAM: https://github.com/Lumieducation/H5P-Nodejs-library/blob/v11.0.40/packages/h5p-server/src/contentFileValidation.ts
    // Take the wrapper's text rule away when a release accepts them all; the file name of a refusal still needs it.
    for (const [name, data] of TEXT_LUMI_REFUSES)
      await expect(lumi.validateFileContent(place(name, data)), name).rejects.toMatchObject(MISMATCH);
  });

  it('[SEC-002] Lumi’s refusal of a binary file of another type, and of markup, stands', async () => {
    // Arrange
    const html = '<!DOCTYPE html><html><script>alert(1)</script></html>';
    // Act and assert
    for (const [name, data] of [
      ['bilete.jpg', bytes.png()],
      ['film.mp4', bytes.webm()],
      ['bilete.png', bytes.pdf()],
    ] as const)
      await expect(contentFileValidation.validateFileContent(place(name, data)), name).rejects.toMatchObject(
        MISMATCH,
      );
    for (const name of ['notat.txt', 'bilete.png'])
      await expect(contentFileValidation.validateFileContent(place(name, html)), name).rejects.toMatchObject({
        errorId: 'upload-validation-error',
      });
  });

  it('[SEC-002] Lumi calls both checks through the module object, and our file check runs after them', () => {
    const root = dirname(createRequire(import.meta.url).resolve('@lumieducation/h5p-server'));
    const [storer = '', editor = ''] = ['ContentStorer.js', 'H5PEditor.js'].map((file) =>
      readFileSync(join(root, file), 'utf8'),
    );
    expect(storer).toMatch(
      /contentFileValidation_1\.validateFileContent\)\(file[^;]*;[\s\S]*?\.sanitizeFile\(/,
    );
    expect(editor).toMatch(/contentFileValidation_1\.validateContent\)\(file\);[\s\S]*?this\.sanitizeFile\(/);
  });
});
