/**
 * Integration tests for a stored file that is removed or replaced while someone reads it, and for what a browser sees
 * of a file that is read in several parts, through the whole app: a reader never gets bytes of two versions, the log
 * calls it no fault and names no file, and the headers are those of every user file.
 *
 * Spec: H5P-004, NFR-006, DATA-009, SEC-004
 */
import { randomBytes } from 'node:crypto';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { openAppTestbed, type AppTestbed } from '../support/appTestbed.js';
import { filesHost, onFilesOrigin, signedPath } from '../support/filesOriginFixtures.js';
import { activityFileKey, LARGE_BYTES, putActivityFile, putUpload } from '../support/largeStoredFiles.js';
import type { LogLine } from '../support/requestLogLines.js';
import { describeWithServices } from '../support/services.js';
import { stayingReader, type StayingReader } from '../support/stayingReader.js';
import { openBehindKeepAlive, type StorageKeepAlive } from '../support/storageKeepAlive.js';

const CHANGED = 'a stored file changed while it was read';
const BOUND = { timeout: 5000 };
const TEST_TIME = 40_000;

describeWithServices('a stored file that changes while it is read', () => {
  let tb: AppTestbed;
  let storage: StorageKeepAlive;
  let ownerId: string;
  let id: string;
  let reader: StayingReader | undefined;
  const first = randomBytes(LARGE_BYTES);
  beforeAll(async () => {
    ({ bed: tb, storage } = await openBehindKeepAlive(() => openAppTestbed()));
  }, 60_000);
  beforeEach(async () => {
    ownerId = await tb.staffAccount();
    id = await tb.activity(ownerId, { published: true });
  });
  afterEach(() => reader?.leave());
  afterAll(async () => {
    await tb?.close();
    await storage?.close();
  });

  const editor = () => tb.runtime.editor;
  const pathOf = (name: string) => signedPath(tb.runtime.fileGrants, '/h5p/files', id, name);
  const putFile = (name: string, bytes: Buffer) =>
    putActivityFile({ editor: editor(), db: tb.db }, id, name, bytes);
  const removeFile = (name: string) => editor().contentStorage.deleteFile(id, name);
  const removeUpload = (name: string) => editor().temporaryStorage.deleteFile(name, ownerId);

  /** Lets a reader take the first bytes of a path, makes the change, lets them go on, and tells what came of it. */
  const readAcross = async (path: string, change: () => Promise<unknown>) => {
    reader = stayingReader(`${tb.toolUrl}${path}`, { Host: filesHost(tb) });
    await expect.poll(reader.hasBytes, BOUND).toBe(true);
    const from = tb.logs.length;
    await change();
    const { status, body, whole } = await reader.takeRest();
    const lines = () => tb.logs.slice(from).map((line) => JSON.parse(line) as LogLine);
    // WHY: the request's own line is written when the answer is over; the line about the file comes before it.
    await vi.waitFor(() => expect(lines().some(({ msg }) => msg === 'request')).toBe(true), BOUND);
    return { answer: { status, whole }, body, lines: lines(), text: tb.logs.slice(from).join('') };
  };

  it.each([
    [
      'an activity’s file that is removed',
      'content',
      (name: string) => putFile(name, first).then(() => pathOf(name)),
      removeFile,
    ],
    [
      'an activity’s file that is replaced by one of the same size',
      'content',
      (name: string) => putFile(name, first).then(() => pathOf(name)),
      (name: string) => putFile(name, randomBytes(LARGE_BYTES)),
    ],
    [
      'an upload that is removed',
      'temporary',
      (name: string) =>
        putUpload(editor(), ownerId, name, first).then(() =>
          signedPath(tb.runtime.uploadGrants, '/h5p/uploads', ownerId, name),
        ),
      removeUpload,
    ],
  ])(
    '[H5P-004] [NFR-006] [DATA-009] %s while it is read ends in a cut answer of the first version and one line that is no fault',
    async (_what, kind, store, change) => {
      // Arrange
      const name = 'videos/eit-namn.mp4';
      const path = await store(name);
      // Act
      const { answer, body, lines, text } = await readAcross(path, () => change(name));
      // Assert
      const ofFile = lines.filter(({ msg }) => msg === CHANGED);
      expect({ answer, lines: ofFile.map(({ level, storage: where }) => [level, where]) }).toEqual({
        answer: { status: 200, whole: false },
        lines: [['info', kind]],
      });
      expect(body.length).toBeLessThan(LARGE_BYTES);
      expect(body.equals(first.subarray(0, body.length))).toBe(true);
      expect(lines.filter(({ level }) => ['error', 'fatal'].includes(String(level)))).toEqual([]);
      for (const word of ['eit-namn', activityFileKey(id, name), id, ownerId])
        expect(text).not.toContain(word);
    },
    TEST_TIME,
  );

  it(
    '[H5P-004] [SEC-004] a file of several parts has the status and headers of a small file of its type, whole and in a range',
    async () => {
      // Arrange
      const small = first.subarray(0, 1000);
      await putFile('images/stor.png', first);
      await putFile('images/liten.png', small);
      const read = async (name: string, range?: string) => {
        const asked = onFilesOrigin(tb, pathOf(name));
        const { status, headers, body } = await (range ? asked.set('Range', range) : asked);
        const own = ['date', 'x-request-id', 'content-length', 'content-range', 'cache-control'];
        const shared = Object.entries(headers as Record<string, string>).filter(
          ([key]) => !own.includes(key),
        );
        return { status, headers, body: body as Buffer, shared: Object.fromEntries(shared) };
      };
      const [from, to] = [1_000_000, 5_000_000];
      // Act
      const whole = [await read('images/stor.png'), await read('images/liten.png')] as const;
      const part = [
        await read('images/stor.png', `bytes=${from}-${to}`),
        await read('images/liten.png', 'bytes=10-19'),
      ] as const;
      // Assert
      expect(whole[0].shared).toEqual(whole[1].shared);
      expect(part[0].shared).toEqual(part[1].shared);
      expect(whole[0].shared).toMatchObject({
        'content-type': 'image/png',
        'accept-ranges': 'bytes',
        'x-content-type-options': 'nosniff',
        'content-security-policy': expect.stringMatching(/^sandbox/),
      });
      for (const { headers } of [...whole, ...part])
        expect(headers['cache-control']).toMatch(/^private, max-age=\d+$/);
      expect([whole[0].status, whole[0].headers['content-length']]).toEqual([200, String(LARGE_BYTES)]);
      expect(whole[0].headers['content-range']).toBeUndefined();
      expect(whole[0].body.equals(first)).toBe(true);
      expect([part[0].status, part[0].headers['content-length']]).toEqual([206, String(to - from + 1)]);
      expect(part[0].headers['content-range']).toBe(`bytes ${from}-${to}/${LARGE_BYTES}`);
      expect(part[0].body.equals(first.subarray(from, to + 1))).toBe(true);
    },
    TEST_TIME,
  );

  it('[H5P-004] a file that is removed before it is read is still the ordinary answer of a file that is not there', async () => {
    // Arrange
    await putFile('images/borte.png', first);
    const path = pathOf('images/borte.png');
    await removeFile('images/borte.png');
    // Act
    const { status, headers } = await request(tb.app).get(path).set('Host', filesHost(tb));
    // Assert
    expect(status).toBe(404);
    expect(headers['content-type']).toMatch(/^application\/json/);
  });
});
