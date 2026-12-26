/**
 * Integration test for the exporter the editor gets: it shortens a long file name as the editor's setting says, like
 * Lumi's own exporter with the same options.
 *
 * Spec: H5P-006
 */
import { PassThrough, Readable } from 'node:stream';
import { buffer } from 'node:stream/consumers';
import { PackageExporter } from '@lumieducation/h5p-server';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { asAccountUser } from '../../src/h5p/HvlH5pUser.js';
import { usePermissionCheckedExporter } from '../../src/h5p/permissionCheckedExporter.js';
import { openHttpTestbed, type HttpTestbed } from '../support/httpTestbed.js';
import { packageEntriesOf } from '../support/packageEntries.js';
import { describeWithServices } from '../support/services.js';

const LIMIT = 40;
const LONG_PATH = `images/${'a'.repeat(LIMIT)}.png`;
/** The ID Lumi puts at the end of a shortened name; it differs from package to package. */
const RANDOM_ID = /-[0-9A-Za-z]{8}(?=\.png$)/;

describeWithServices('the package exporter of the editor', () => {
  let tb: HttpTestbed;
  beforeAll(async () => {
    tb = await openHttpTestbed();
  }, 60_000);
  afterAll(() => tb?.close());

  it('[H5P-006] a file path longer than the editor’s limit is shortened as Lumi’s own exporter does', async () => {
    // Arrange: an activity whose parameters name a file with a long path
    const { editor, permissions } = tb.runtime;
    const owner = await tb.actor('author');
    const user = asAccountUser(owner.actor);
    const id = await tb.activity(owner);
    await editor.contentStorage.addFile(id, LONG_PATH, Readable.from([Buffer.from('bilete')]), user);
    const params = { question: 'Kva?', answers: ['Ja'], media: { path: LONG_PATH, mime: 'image/png' } };
    await tb.db.h5PContent.update({ where: { id }, data: { params } });
    const namesFrom = async (exporter: Pick<PackageExporter, 'createPackage'>): Promise<string[]> => {
      const output = new PassThrough();
      const archive = buffer(output);
      await exporter.createPackage(id, output, user);
      return (await packageEntriesOf(await archive)).map(({ name }) => name.replace(RANDOM_ID, '-ID'));
    };
    const lumis = (exportMaxContentPathLength: number): PackageExporter =>
      new PackageExporter(editor.libraryManager, editor.contentStorage, {
        exportMaxContentPathLength,
        permissionSystem: permissions,
      });
    const unshortened = await namesFrom(lumis(editor.config.exportMaxContentPathLength));
    const shortened = await namesFrom(lumis(LIMIT));
    // Act
    editor.config.exportMaxContentPathLength = LIMIT;
    usePermissionCheckedExporter(editor, permissions);
    const ours = await namesFrom({
      createPackage: (contentId, output, who) => editor.exportContent(contentId, output, who),
    });
    // Assert
    expect(ours).toEqual(shortened);
    expect(unshortened).toContain(`content/${LONG_PATH}`);
    expect(ours).not.toEqual(unshortened);
  });
});
