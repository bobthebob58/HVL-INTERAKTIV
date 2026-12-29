/**
 * Integration tests of an upload that more than one save asks for: H5P's copy and paste keeps a fresh upload's address
 * `<file>#tmp`, so two activities, or two versions of one, can name the same upload. Each of them must get the file,
 * whichever is saved first, for as long as an upload is kept; after that the clean-up removes it, and the activities
 * keep their own copies. An upload stays its author's own.
 *
 * Spec: H5P-004, H5P-006, PROD-007, SEC-005
 */
import type { ReadStream } from 'node:fs';
import { Readable } from 'node:stream';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { UPLOAD_LIFETIME_MS } from '../../src/h5p/H5pConfigFactory.js';
import { asAccountUser } from '../../src/h5p/HvlH5pUser.js';
import { sha256Of } from '../support/largeStoredFiles.js';
import { requestAs } from '../support/requestAs.js';
import { openSaveFaultBench, type SaveFaultBench } from '../support/saveFaultBench.js';
import { describeWithServices } from '../support/services.js';

const MINUTE = 60_000;
const WITHOUT_PICTURE = { question: 'Kva?', answers: ['Ja'] };

describeWithServices('[H5P-006] an upload that more than one save asks for', () => {
  let bench: SaveFaultBench;
  beforeAll(async () => {
    bench = await openSaveFaultBench();
  }, 60_000);
  afterEach(() => void vi.restoreAllMocks());
  afterAll(() => bench?.close());

  /** An upload made as the editor makes it, with the lifetime the service gives it; its name and its hash. */
  const uploadOnce = async () => {
    const bytes = Buffer.from(`bilete ${Math.random()}`);
    const stream = Readable.from([bytes]) as ReadStream;
    const { temporaryFileManager } = bench.tb.runtime.editor;
    const owner = asAccountUser(bench.owner.actor);
    return {
      name: await temporaryFileManager.addFile('images/eige.png', stream, owner),
      hash: sha256Of(bytes),
    };
  };
  /** The hash of the picture the stored version shows; undefined when it shows none, or one that is not there. */
  const pictureOf = async (id: string): Promise<string | undefined> => {
    const { activity, objects } = (await bench.everythingOf(id)) as {
      activity: { params: { media?: { path: string } } };
      objects: { whole: { key: string; sha256: string }[] };
    };
    const key = `content/${id}/${activity.params.media?.path}`;
    return objects.whole.find((object) => object.key === key)?.sha256;
  };
  const storedActivity = async (): Promise<string> => (await bench.save(WITHOUT_PICTURE)).contentId!;

  it.each([
    ['the one it was uploaded in', [0, 1]],
    ['the one it was pasted into', [1, 0]],
  ])('[H5P-006] both activities get the picture when %s is saved first', async (_first, order) => {
    // Arrange
    const [{ name, hash }, ids] = [await uploadOnce(), [await storedActivity(), await storedActivity()]];
    // Act: each open form is saved, and then once more
    const answers = [];
    for (const at of [...order, ...order])
      answers.push((await bench.save(bench.paramsWith([name]), ids[at])).status);
    // Assert
    expect(answers).toEqual([200, 200, 200, 200]);
    expect([await pictureOf(ids[0]!), await pictureOf(ids[1]!)]).toEqual([hash, hash]);
  });

  it('[H5P-006] a piece with a fresh upload that is cut, saved without and pasted back has its picture', async () => {
    // Arrange
    const [{ name, hash }, id] = [await uploadOnce(), await storedActivity()];
    const withPicture = bench.paramsWith([name]);
    await bench.save(withPicture, id);
    await bench.save(WITHOUT_PICTURE, id);
    const between = await bench.everythingOf(id);
    // Act
    const { status } = await bench.save(withPicture, id);
    // Assert
    expect(between).toMatchObject({ files: [], objects: { whole: [] } });
    expect([status, await pictureOf(id)]).toEqual([200, hash]);
  });

  it('[H5P-004] the clean-up removes the upload after its twelve hours, and the activities keep their copies', async () => {
    // Arrange
    const [{ name, hash }, ids] = [await uploadOnce(), [await storedActivity(), await storedActivity()]];
    for (const id of ids) await bench.save(bench.paramsWith([name]), id);
    const uploaded = Date.now();
    const leftAfter = async (elapsed: number): Promise<string[]> => {
      vi.spyOn(Date, 'now').mockReturnValue(uploaded + elapsed);
      await bench.tb.runtime.editor.temporaryFileManager.cleanUp();
      return bench.uploadsLeft([name]);
    };
    // Act
    const left = [await leftAfter(UPLOAD_LIFETIME_MS - MINUTE), await leftAfter(UPLOAD_LIFETIME_MS + MINUTE)];
    // Assert
    expect(left).toEqual([[name], []]);
    expect([await pictureOf(ids[0]!), await pictureOf(ids[1]!)]).toEqual([hash, hash]);
  });

  it('[SEC-005] another author who names the upload gets nothing of it, also while its own author’s saves can', async () => {
    // Arrange: the upload has been saved once, and is still there
    const [{ name }, id] = [await uploadOnce(), await storedActivity()];
    await bench.save(bench.paramsWith([name]), id);
    const stranger = await bench.tb.actor('author');
    const params = { params: bench.paramsWith([name]), metadata: { title: 'Q', license: 'U' } };
    // Act
    const { status, body } = await requestAs(bench.tb.app, stranger, 'post', '/h5p/content').send({
      library: 'H5P.MultiChoice 1.16',
      params,
    });
    // Assert
    const { contentId } = body as { contentId: string };
    expect([status, await bench.uploadsLeft([name])]).toEqual([201, [name]]);
    expect(await bench.everythingOf(contentId)).toMatchObject({
      activity: { params: { media: { path: '' } } },
      files: [],
      objects: { whole: [] },
    });
  });
});
