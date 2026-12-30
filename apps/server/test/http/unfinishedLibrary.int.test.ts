/**
 * Integration tests with one library folder that holds no `library.json`, as an install that was cut off leaves it, on
 * the HTTP test bed: every activity that does not use the library is saved and opens, the editor lists the other
 * content types, the log names the folder once, and an editor or a reader of an activity that uses it learns nothing
 * they may not know.
 *
 * Spec: H5P-004, H5P-006, NFR-006
 */
import { mkdirSync, rmdirSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import { openHttpTestbed, type HttpTestbed, type TestActor } from '../support/httpTestbed.js';
import { requestAs } from '../support/requestAs.js';
import { describeWithServices } from '../support/services.js';
import { forgetLibraries, libraryFolderOf, unfinish } from '../support/unfinishedLibraries.js';

describeWithServices('[H5P-004] while one library folder holds no library.json', () => {
  let tb: HttpTestbed;
  let author: TestActor;
  let folder: string;
  beforeAll(async () => {
    tb = await openHttpTestbed();
    author = await tb.actor('author');
    folder = join(libraryFolderOf(tb.runtime), 'H5P.CutOff-1.0');
    mkdirSync(folder);
  }, 60_000);
  afterAll(() => tb.close());

  const opened = async (id: string, who: TestActor = author) =>
    (await requestAs(tb.app, who, 'get', `/h5p/play/${id}`)).status;

  it('[H5P-004] an activity that does not use it is saved and opens', async () => {
    const id = await tb.activity(author);
    const res = await requestAs(tb.app, author, 'get', `/h5p/play/${id}`);
    expect(res.status, res.text).toBe(200);
  });

  it('[H5P-004] the editor lists the content types that are installed', async () => {
    const res = await requestAs(tb.app, author, 'get', '/h5p/ajax?action=content-type-cache');
    expect(res.status, res.text).toBe(200);
    const names = (res.body as { libraries: { machineName: string }[] }).libraries.map((l) => l.machineName);
    expect(names).toContain('H5P.MultiChoice');
    expect(names).not.toContain('H5P.CutOff');
  });

  it('[NFR-006] the log names the folder in one warning, and again only when it was gone in between', async () => {
    // Arrange
    const warn = vi.spyOn(tb.runtime.logger, 'warn');
    const id = await tb.activity(author);
    /** The library cache runs out, and two pages are opened. */
    const twoPages = async () => {
      await forgetLibraries(tb.runtime);
      await opened(id);
      await opened(id);
      return warn.mock.calls.length;
    };
    // Act
    rmdirSync(folder);
    const without = await twoPages();
    mkdirSync(folder);
    const counts = [await twoPages(), await twoPages()];
    // Assert
    expect([without, ...counts]).toEqual([0, 1, 1]);
    expect(warn).toHaveBeenCalledWith(
      { folder: 'H5P.CutOff-1.0' },
      'a library folder without library.json is left out',
    );
    warn.mockRestore();
  });

  it('[H5P-006] someone who may not see or download an activity that uses it gets the answer they always get', async () => {
    // Arrange
    const id = await tb.activity(author);
    const stranger = await tb.actor('author');
    const answers = async () => [
      await opened(id, stranger),
      (await requestAs(tb.app, stranger, 'get', `/h5p/download/${id}`)).status,
    ];
    const before = await answers();
    const restore = await unfinish(tb.runtime, 'H5P.MultiChoice-1.16');
    // Act
    const during = await answers();
    const owner = await opened(id);
    restore();
    // Assert
    expect(during).toEqual(before);
    expect(owner).toBe(409);
    expect(await opened(id)).toBe(200);
  });
});
