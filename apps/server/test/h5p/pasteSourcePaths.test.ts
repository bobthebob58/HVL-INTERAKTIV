/**
 * Unit tests of the paste-source path form `../<id>/<file>` that Lumi copies files from (D-092), held to the pattern
 * in the installed Lumi, and of the paths where Lumi and this service would read different activities.
 *
 * Spec: PROD-007, SEC-008
 */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { LibraryManager } from '@lumieducation/h5p-server';
import { asAccountUser } from '../../src/h5p/HvlH5pUser.js';
import {
  fitsLumiFilePattern,
  parsePasteSourcePath,
  pasteSourcePath,
  type PasteSource,
} from '../../src/h5p/pasteSourcePaths.js';
import type { ContentAccessRepository } from '../../src/h5p/permissions/ContentAccessRepository.js';
import {
  nameInnermostSources,
  PASTE_SOURCE_NOT_ALLOWED,
  SavedFilePathGuard,
  UNSAFE_FILE_NAME,
  type FileReference,
} from '../../src/h5p/savedFilePathGuard.js';
import { testActor } from '../support/testActors.js';

const ID = '0192f0c4-0000-7000-8000-00000000c001';
const INNER = '0192f0c4-0000-7000-8000-00000000c002';
const lumiDir = dirname(createRequire(import.meta.url).resolve('@lumieducation/h5p-server'));

/** The activity and the file Lumi's own save looks for when it meets a pasted path; undefined when it looks for none. */
async function sourceLumiReads(path: string): Promise<PasteSource | undefined> {
  // UPSTREAM: https://github.com/Lumieducation/H5P-Nodejs-library/blob/v11.0.40/packages/h5p-server/src/ContentStorer.ts
  // (copyFilesFromPasteSource) is private; the class is loaded from the installed file, and the save goes no further
  // than its first question, which is answered with «not there».
  const { default: ContentStorer } = createRequire(import.meta.url)(join(lumiDir, 'ContentStorer.js')) as {
    default: { prototype: { copyFilesFromPasteSource(...args: unknown[]): Promise<boolean> } };
  };
  let asked: PasteSource | undefined;
  const contentManager = {
    contentFileExists: async (sourceId: string, file: string) => ((asked = { sourceId, file }), false),
  };
  const storer = Object.assign(Object.create(ContentStorer.prototype) as typeof ContentStorer.prototype, {
    contentManager,
    isUrl: () => false,
  });
  const refs = [{ filePath: path, context: { params: { path } } }];
  await storer.copyFilesFromPasteSource(refs, {}, 'the saved activity', []);
  return asked;
}

/**
 * The activity whose right to copy the editor's guard asks about, and the path it leaves for Lumi; undefined when it
 * refuses the path itself (400).
 */
async function sourceWeAsk(path: string): Promise<{ sourceId: string; left: string } | undefined> {
  let asked: string | undefined;
  const facts = { factsFor: async (id: string) => void (asked = id) };
  const guard = new SavedFilePathGuard({} as LibraryManager, facts as unknown as ContentAccessRepository);
  // WHY: the scan needs installed libraries; here the one reference of the save is given.
  const params = { path };
  const reference = { filePath: path, temporary: false, context: { params } };
  Object.assign(guard, { scanner: { scanForFiles: async () => [reference] } });
  const refusal: unknown = await guard
    .enforce(
      {},
      { machineName: 'H5P.Column', majorVersion: 1, minorVersion: 22 },
      asAccountUser(testActor('author')),
    )
    .catch((error: unknown) => error);
  expect(refusal).toMatchObject({ errorId: asked ? PASTE_SOURCE_NOT_ALLOWED : UNSAFE_FILE_NAME });
  return asked === undefined ? undefined : { sourceId: asked, left: params.path };
}

describe('[PROD-007] paste-source paths', () => {
  it.each([
    [`../${ID}/images/diagram.png`, { sourceId: ID, file: 'images/diagram.png' }],
    [`../content/${ID}/videos/clip.webm`, { sourceId: ID, file: 'videos/clip.webm' }],
    [`../${ID}/images/foto(1)!@2x.png`, { sourceId: ID, file: 'images/foto(1)!@2x.png' }],
    // WHY: Lumi's pattern lets `..` through in both parts; the guard refuses these, the parser only reports them.
    ['../../etc/passwd', { sourceId: '..', file: 'etc/passwd' }],
    [`../${ID}/a/../b.png`, { sourceId: ID, file: 'a/../b.png' }],
  ])('[PROD-007] %s is a paste source', (path, expected) => {
    expect(parsePasteSourcePath(path)).toEqual(expected);
  });

  it.each([
    'images/diagram.png',
    `../${ID}/videos/klipp av hav æ.webm`,
    `../${ID}`,
    `/${ID}/images/diagram.png`,
    `https://example.org/${ID}/x.png`,
  ])('[PROD-007] %s is not one Lumi would copy', (path) => {
    expect(parsePasteSourcePath(path)).toBeUndefined();
  });

  it('[PROD-007] a written paste-source path reads back as the same source and file', () => {
    expect(parsePasteSourcePath(pasteSourcePath(ID, 'images/x-1a2B3c4D.png'))).toEqual({
      sourceId: ID,
      file: 'images/x-1a2B3c4D.png',
    });
  });

  it.each([
    ['images/diagram-1a2B3c4D.png', true],
    ['videos/clip.nn.vtt', true],
    ['images/foto(1)!@2x.png', true],
    ['videos/klipp av hav.webm', false],
    ['images/kjøkken.png', false],
    ['images/a+b.png', false],
  ])('[PROD-007] %s fits Lumi’s file-name pattern: %s', (name, fits) => {
    expect(fitsLumiFilePattern(name)).toBe(fits);
  });

  it('[PROD-007] every character of a file name and of an activity’s ID is judged as Lumi’s own pattern judges it', () => {
    // Arrange: Lumi does not export its pattern, so it is read from the installed file
    const storer = readFileSync(join(lumiDir, 'ContentStorer.js'), 'utf8');
    const lumi = new RegExp(/const pastedFilePattern = \/(.+)\/;/.exec(storer)?.[1] ?? 'not found');
    const signs = [...Array.from({ length: 256 }, (_, code) => String.fromCharCode(code)), '’', '日'];
    const paths = signs.flatMap((sign) => [`../${ID}/a${sign}b`, `../a${sign}b/c.png`]);
    // Act
    const ours = paths.filter((path) => parsePasteSourcePath(path) !== undefined);
    const names = signs.filter((sign) => fitsLumiFilePattern(`a${sign}b`));
    // Assert
    expect(ours).toEqual(paths.filter((path) => lumi.test(path)));
    expect(names).toEqual(signs.filter((sign) => lumi.test(`../${ID}/a${sign}b`)));
    expect(names).toContain('(');
  });

  it.each([
    [`../${ID}/../${INNER}/images/a.png`, `../${INNER}/images/a.png`],
    [`../${ID}/../content/${INNER}/images/a.png`, `../content/${INNER}/images/a.png`],
    [`../content/${ID}/../${ID}/../${INNER}/images/a.png`, `../${INNER}/images/a.png`],
    [`../${ID}/images/a.png`, `../${ID}/images/a.png`],
  ])('[SEC-008] %s is left to Lumi as %s, and both read the same activity', async (path, left) => {
    // Act
    const [lumis, ours] = [await sourceLumiReads(path), await sourceWeAsk(path)];
    // Assert
    expect(ours).toEqual({ sourceId: lumis?.sourceId, left });
    expect(await sourceLumiReads(left)).toEqual(lumis);
  });

  it('[SEC-008] an upload is never rewritten, because Lumi takes it from the temporary storage', () => {
    const filePath = `../${ID}/../${INNER}/images/a.png`;
    const params = { path: `${filePath}#tmp` };
    const upload = { filePath, temporary: true, context: { params } } as unknown as FileReference;
    expect(nameInnermostSources([upload])).toEqual([upload]);
    expect(params).toEqual({ path: `${filePath}#tmp` });
  });

  it('[SEC-008] a path that is not refused is asked about for the very activity Lumi copies from', async () => {
    // Arrange: every path of up to five parts after `../<id>/`, which holds a paste of a paste of a paste
    const parts = ['..', '.', 'content', INNER, 'a.png'];
    const grown = (tails: string[]) => tails.flatMap((tail) => parts.map((part) => `${tail}/${part}`));
    const lengths = [parts, grown(parts)];
    while (lengths.length < 5) lengths.push(grown(lengths.at(-1) ?? []));
    const paths = lengths.flat().flatMap((tail) => [`../${ID}/${tail}`, `../content/${ID}/${tail}`]);
    // Act
    const asked = (
      await Promise.all(paths.map(async (path) => ({ path, ours: await sourceWeAsk(path) })))
    ).filter(({ ours }) => ours !== undefined);
    // Assert
    const read = async (path: string) => ({ path, source: await sourceLumiReads(path) });
    const lumis = await Promise.all(asked.map(({ path }) => read(path)));
    expect(asked.map(({ ours }) => ours?.sourceId)).toEqual(lumis.map(({ source }) => source?.sourceId));
    expect(await Promise.all(asked.map(({ ours }) => sourceLumiReads(ours?.left ?? '')))).toEqual(
      lumis.map(({ source }) => source),
    );
    expect(asked.map(({ path }) => path)).toContain(`../${ID}/../content/${INNER}/a.png`);
  });
});
