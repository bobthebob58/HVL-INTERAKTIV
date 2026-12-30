/**
 * Integration tests of an editor save whose last write has to wait for the database: for the activity's row, or for a
 * free connection. The save waits and is stored; it is not refused after the few seconds Prisma allows by itself. When
 * the wait passes the write's own limit, the author gets an error, nothing has changed, the files the save had copied are
 * gone again, and its connection is free. The limit is thirty seconds; the tests of its end shorten it on its way into
 * the database client, so that the client's own end of a transaction is what they meet.
 *
 * Spec: H5P-004, H5P-006, NFR-002
 */
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { withRemovedPicture } from '../support/removedFiles.js';
import { openSaveFaultBench, type SaveFaultBench } from '../support/saveFaultBench.js';
import { describeWithServices } from '../support/services.js';
import { pictureAt, savedWithPicture, WITHOUT_PICTURE } from '../support/shownPictures.js';

/** The limits the write asks the database client for. */
const LIMITS = { maxWait: 30_000, timeout: 30_000 };
/** The connections of the server's pool (node-postgres opens ten). */
const POOL = 10;

describeWithServices('[H5P-006] a save whose last write has to wait', () => {
  let bench: SaveFaultBench;
  beforeAll(async () => {
    bench = await openSaveFaultBench();
  }, 60_000);
  afterEach(() => {
    vi.restoreAllMocks();
  });
  afterAll(() => bench?.close());

  /** When the last write begins, lets others hold the activity's row, and `limits` replace the write's own. */
  const holdAtLastWrite = (id: string, connections: number, seconds: number, limits?: object) => {
    const { db } = bench.tb;
    const write = db.$transaction.bind(db);
    const [holders, asked]: [Promise<unknown>[], unknown[]] = [[], []];
    vi.spyOn(db, '$transaction').mockImplementationOnce((async (...args: Parameters<typeof write>) => {
      asked.push(args[1]);
      for (let at = 0; at < connections; at += 1)
        holders.push(
          db.$queryRaw`SELECT 1 FROM (SELECT id FROM "H5PContent" WHERE id = ${id}::uuid FOR SHARE) held, pg_sleep(${seconds})`.then(
            () => undefined,
          ),
        );
      await new Promise((resolve) => setTimeout(resolve, 300));
      return write(args[0], (limits ?? args[1]) as never);
    }) as never);
    return { holders, asked };
  };
  /** Whether as many transactions as the pool has connections can be open at the same time. */
  const allConnectionsFree = async (): Promise<boolean> => {
    let open = 0;
    let release = (): void => undefined;
    const all = new Promise<void>((resolve) => (release = resolve));
    const one = async (): Promise<void> => {
      if ((open += 1) === POOL) release();
      await all;
    };
    const { db } = bench.tb;
    const limits = { maxWait: 5000, timeout: 10_000 };
    await Promise.all(Array.from({ length: POOL }, () => db.$transaction(one, limits)));
    return open === POOL;
  };

  it.each([
    ['six seconds for the activity’s row', 1, 6],
    ['three seconds for a free connection', POOL, 3],
  ])(
    '[H5P-006] %s is stored',
    async (_what, connections, seconds) => {
      // Arrange: when the last write begins, the row is held, as a learner's stored progress holds it, and with ten
      // holders no connection is free either
      const { id } = await savedWithPicture(bench);
      const { holders, asked } = holdAtLastWrite(id, connections, seconds);
      // Act
      const { status, errors } = await bench.save({ ...WITHOUT_PICTURE, question: 'Ny?' }, id);
      await Promise.all(holders);
      // Assert
      expect([holders.length, status, errors, asked]).toEqual([connections, 200, [], [LIMITS]]);
      expect(await bench.everythingOf(id)).toMatchObject({ activity: { params: { question: 'Ny?' } } });
    },
    30_000,
  );

  it.each([
    ['the activity’s row is held for longer than the write may take', 1, { maxWait: 2000, timeout: 400 }],
    ['no connection becomes free in time', POOL, { maxWait: 400, timeout: 2000 }],
  ])(
    '[H5P-006] that is given up is an error, and nothing has changed: %s',
    async (_why, connections, limits) => {
      // Arrange: a removed picture, another in use, and an upload the save copies before its last write
      const { id } = await withRemovedPicture(bench);
      const [shown = '', next = ''] = await bench.upload(2);
      await bench.save(pictureAt(`${shown}#tmp`), id);
      const before = await bench.everythingOf(id);
      const { holders } = holdAtLastWrite(id, connections, 2, limits);
      const begun = Date.now();
      // Act
      const { status, code, errors } = await bench.save(pictureAt(`${next}#tmp`, 'Ny?'), id);
      const took = Date.now() - begun;
      await Promise.all(holders);
      // Assert: the row, or a connection to take the copied file away with, is free after two seconds; so is the answer
      expect([holders.length, status, code, errors.length]).toEqual([connections, 500, 'internal', 1]);
      expect(took).toBeGreaterThan(2000);
      expect(await bench.everythingOf(id)).toEqual(before);
      expect(await allConnectionsFree()).toBe(true);
      expect((await bench.save(pictureAt(`${next}#tmp`, 'Ny?'), id)).status).toBe(200);
    },
    30_000,
  );
});
