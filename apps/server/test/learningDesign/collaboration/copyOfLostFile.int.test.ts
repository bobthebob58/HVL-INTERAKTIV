/**
 * Integration tests of «Lagre som ny versjon» (Save as a new version) from a form of a «Kolonne» that names files that
 * no longer exist anywhere: no new version is made, and the refusal lists the pieces. A fault of the storage or the
 * database, and a file the original has that did not reach the copy, stay a 500 that names no file, a paste the
 * person may not make stays a 403, and a path the editor refuses at an ordinary save is refused with the same 400.
 *
 * Spec: PROD-007, PROD-013, H5P-006, UD-013
 */
import { randomUUID } from 'node:crypto';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { t } from '../../../src/i18n/translate.js';
import { describeWithRealPackages } from '../../support/realPackages.js';
import { describeWithServices } from '../../support/services.js';
import {
  openSafeEditingBench,
  type BenchActivity,
  type SafeEditingBench,
} from '../safeEditing/safeEditingBench.js';

describeWithServices('[PROD-007] a new version from a form whose file is gone', () => {
  describeWithRealPackages('[PROD-007] on a real activity', () => {
    let bench: SafeEditingBench;
    let column: BenchActivity;
    let other: BenchActivity;
    beforeAll(async () => {
      bench = await openSafeEditingBench();
      column = await bench.importExample('H5P.Column');
      other = await bench.importExample('H5P.Column');
    }, 240_000);
    afterEach(() => void vi.restoreAllMocks());
    afterAll(() => bench?.close());

    /** The column's form, whose picture has another path. */
    const formWith = (path: string) =>
      JSON.parse(JSON.stringify(column.params).replace(/"images\/[^"]+"/, JSON.stringify(path))) as object;
    const pictureOf = ({ params }: BenchActivity) => /images\/[^"]+/.exec(JSON.stringify(params))?.[0] ?? '';
    const goneName = () => `images/Kari-${randomUUID()}.png`;
    /** Asks for the copy; gives the answer, and how many activities and files there are more than before. */
    const copyOf = async (form: object) => {
      const { h5PContent, h5PContentFile } = bench.tb.db;
      const { ownerUserId } = await h5PContent.findUniqueOrThrow({ where: { id: column.id } });
      const count = async () => [
        await h5PContent.count({ where: { ownerUserId } }),
        await h5PContentFile.count({ where: { content: { ownerUserId } } }),
      ];
      const before = await count();
      const { status, body } = await bench.copy(column, form);
      expect(await count()).toEqual(before);
      return { status, body: body as { errorCode: string; message: string; lostFiles?: unknown[] } };
    };

    it.each([
      ['an upload', (name: string) => `${name}#tmp`],
      ['its own file', (name: string) => name],
      ['a file pasted inside it', (name: string) => `../${column.id}/${name}`],
      ['a file pasted from another activity', (name: string) => `../${other.id}/${name}`],
    ])('[PROD-007] is refused with the piece, and nothing is stored: %s', async (_kind, pathOf) => {
      // Act
      const { status, body } = await copyOf(formWith(pathOf(goneName())));
      // Assert
      expect(status).toBe(409);
      expect(body).toMatchObject({
        errorCode: 'hvl:copy-files-gone',
        message: t('learningDesign.error.copyFilesGone', {}, 'nn'),
      });
      expect(body.lostFiles).toEqual([
        {
          message: expect.stringMatching(/^Biletfil i Bilete.* \(del 2\) finst ikkje lenger$/),
          path: 'content[1].content.params.file',
        },
      ]);
      expect(JSON.stringify(body)).not.toContain('Kari');
    });

    it('[PROD-007] has a file pasted from another activity that is there', async () => {
      const { status, body } = await bench.copy(column, formWith(`../${other.id}/${pictureOf(other)}`));
      expect([status, Object.keys(body as object)]).toEqual([201, ['contentId']]);
    });

    it('[PROD-007] is made without the unedited original of a cropped picture, which nobody sees', async () => {
      // Arrange
      const form = structuredClone(column.params) as {
        content: { content: { params: { file?: { originalImage?: object } } } }[];
      };
      const file = form.content[1]?.content.params.file ?? {};
      file.originalImage = { path: goneName(), mime: 'image/png' };
      // Act
      const { status, body } = await bench.copy(column, form);
      // Assert
      expect(status).toBe(201);
      const { params } = await bench.stored((body as { contentId: string }).contentId);
      expect(JSON.stringify(params)).not.toContain('Kari');
    });

    it('[PROD-007] is refused with 403 and no list when the person may not copy the activity pasted from', async () => {
      const { status, body } = await copyOf(formWith(`../${randomUUID()}/${goneName()}`));
      expect([status, body.errorCode, body.lostFiles]).toEqual([
        403,
        'hvl:paste-source-not-allowed',
        undefined,
      ]);
    });

    it.each([
      ['a paste of a paste from no activity', () => `../${column.id}/../no-activity/${goneName()}`],
      ['a paste of a paste through no activity', () => `../no-activity/../${other.id}/${pictureOf(other)}`],
      ['a paste from something that is no activity', () => `../no-activity/${goneName()}`],
      ['a name with «..»', () => `images/../${goneName()}`],
      ['an upload with «..»', () => `images/../${goneName()}#tmp`],
      ['a name with another host', () => `//example.org/${goneName()}`],
    ])('[PROD-007] is refused with 400 as an ordinary save is, with no list: %s', async (_kind, pathOf) => {
      // Arrange
      const form = formWith(pathOf());
      // Act
      const { status, body } = await copyOf(form);
      const saved = await bench.save(column, form);
      // Assert
      expect([status, body.errorCode, body.lostFiles]).toEqual([400, 'hvl:unsafe-file-name', undefined]);
      expect([saved.status, saved.body]).toEqual([status, body]);
    });

    it('[PROD-007] is refused with the same 400 when another file of the form is gone', async () => {
      // Arrange
      const form = formWith(goneName()) as { content: unknown[] };
      form.content.push((formWith(`../${column.id}/../no-activity/${goneName()}`) as typeof form).content[1]);
      // Act
      const { status, body } = await copyOf(form);
      // Assert
      expect([status, body.errorCode, body.lostFiles]).toEqual([400, 'hvl:unsafe-file-name', undefined]);
    });

    it.each([
      [
        'the storage of the uploads does not answer',
        () => `${goneName()}#tmp`,
        () => {
          const { temporaryStorage } = bench.tb.runtime.editor;
          const down = () => Promise.reject(new Error('no answer'));
          vi.spyOn(temporaryStorage, 'fileExists').mockImplementation(down);
          vi.spyOn(temporaryStorage, 'getFileStats').mockImplementation(down);
          vi.spyOn(temporaryStorage, 'getFileStream').mockImplementation(down);
        },
      ],
      [
        'the look for another activity’s file fails',
        () => `../${other.id}/${goneName()}`,
        () => {
          const { contentManager } = bench.tb.runtime.editor;
          vi.spyOn(contentManager, 'contentFileExists').mockRejectedValue(new Error('no answer'));
        },
      ],
      [
        'a file the original has does not reach the copy',
        () => pictureOf(column),
        () => {
          const { contentManager } = bench.tb.runtime.editor;
          vi.spyOn(contentManager, 'contentFileExists').mockResolvedValue(false);
        },
      ],
    ])('[PROD-007] [NFR-006] is a fault and names no missing file when %s', async (_why, pathOf, break_) => {
      // Arrange
      const form = formWith(pathOf());
      break_();
      // Act
      const { status, body } = await copyOf(form);
      // Assert
      expect([status, body.errorCode, body.lostFiles]).toEqual([500, 'hvl:duplicate-failed', undefined]);
    });
  });
});
