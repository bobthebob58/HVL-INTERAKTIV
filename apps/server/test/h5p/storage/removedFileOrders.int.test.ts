/**
 * Test of removed files in random orders of plain use: two activities, up to four open forms, and uploads, removals,
 * copies, pastes, saves, storage faults, hours that pass and the clean-up between them. After each step the rows, the
 * bytes and the stored parameters are compared.
 *
 * What must hold: a save that fails changes nothing; every file has a row and its bytes; the activity has in use exactly
 * the files its parameters name, and no more removed ones than the limit, which is small here; a file
 * the activity has is used and not copied, also when a pasted piece names it. And each picture in a form
 * is stored by its save. A form, which is open for 24 hours at most, may lose a picture only when
 * - the form names an upload that is over twelve hours old, or
 * - the form names a pasted piece's file that was removed from the activity it was copied from 24 hours before or more, or
 * - after the file was removed, or by the same save, the activity that had it removed as many other files as the limit
 *   allows.
 *
 * The orders come from a fixed list of seeds. A failure names the seed and the steps, so that the order can be repeated.
 *
 * Spec: H5P-004, H5P-006
 */
import { afterAll, beforeAll, expect, it } from 'vitest';
import { openRemovedFileOrders, type RemovedFileOrders } from '../../support/removedFileOrders.js';
import { describeWithServices } from '../../support/services.js';

const SEEDS = [1, 3, 9, 10, 13, 14, 17, 18];
const STEPS = 30;

describeWithServices('[H5P-006] removed files in random orders of use', () => {
  let orders: RemovedFileOrders;
  beforeAll(async () => {
    orders = await openRemovedFileOrders();
  }, 60_000);
  afterAll(() => orders?.close());

  it.each(SEEDS)(
    '[H5P-006] seed %i',
    async (seed) => {
      const { problems, steps } = await orders.run(seed, STEPS);
      expect(problems, `seed ${String(seed)}: ${steps.join(' | ')}`).toEqual([]);
    },
    60_000,
  );

  it('[H5P-006] the orders reach what they are to show', () => {
    expect(orders.reached()).toMatchObject({
      'a failed save': expect.any(Number),
      'a removed file used again': expect.any(Number),
      'a removed file deleted': expect.any(Number),
      'a removed file past the limit': expect.any(Number),
      'an own file pasted back': expect.any(Number),
    });
  });
});
