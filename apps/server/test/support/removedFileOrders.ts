/**
 * removedFileOrders — uses two activities in a random order that a seed decides, and says after each step what is wrong.
 *
 * Why: a removed file is lost or left behind by an order of steps nobody thought of; the seed makes it repeatable.
 * Spec: H5P-004, H5P-006
 * Invariants:
 *   - The forms hold the paths H5P's form sends: a stored name, `…#tmp` for an upload, `../<id>/…` for a pasted piece.
 *   - An activity keeps `KEPT` removed files here, so that an order of a few steps passes the limit.
 *   - Which loss is allowed is counted step by step (./removedFileExpectation.ts), and not read from the service, so a
 *     file that the service deletes too early is a problem and no excuse.
 *   - Time passes by moving the marks and removing uploads older than twelve hours; a form ends after 24 hours.
 * Collaborators: ./saveFaultBench.ts, ./storedPictureSet.ts, ./removedFiles.ts, ./storageFaults.ts,
 *   ./removedFileExpectation.ts.
 * Tests: used by apps/server/test/h5p/storage/removedFileOrders.int.test.ts
 */
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { RemovedFileExpectation } from './removedFileExpectation.js';
import { putUpload } from './largeStoredFiles.js';
import { ACTIVITY_FILE_LIMITS } from '../../src/h5p/activityFileBudget.js';
import { deletionOf, HOUR, keepAtMost, runCleanUp } from './removedFiles.js';
import { openSaveFaultBench } from './saveFaultBench.js';
import { refused } from './storageFaults.js';
import { inUseOf, saveSet, storedSet, wrongIn } from './storedPictureSet.js';

const PLACES = 2;
/** How many removed files an activity keeps. */
const KEPT = 2;

/** A picture in a form or on the clipboard: what the form names, and the hash of what it shows. */
interface Picture {
  readonly path: string;
  readonly sha256: string;
}
interface Form {
  readonly activity: string;
  readonly places: (Picture | undefined)[];
  age: number;
}
/** What one order did and what was wrong in it. */
export interface OrderResult {
  readonly problems: string[];
  readonly steps: string[];
}

/** Runs orders on one server. */
export interface RemovedFileOrders {
  run(seed: number, steps: number): Promise<OrderResult>;
  /** How often the orders so far reached each event worth reaching. */
  reached(): Record<string, number>;
  close(): Promise<void>;
}

/** Numbers from 0 to 1 that are the same for the same seed. */
const numbersFrom = (seed: number) => () =>
  ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) >>> 8) / 0x800000;

/** Starts the server's save routes; call `close` in `afterAll`. */
export async function openRemovedFileOrders(): Promise<RemovedFileOrders> {
  const bench = await openSaveFaultBench();
  const limits = { ...ACTIVITY_FILE_LIMITS, files: KEPT };
  keepAtMost(bench, limits);
  const { db, runtime } = bench.tb;
  const { accountId } = bench.owner.actor;
  const events: Record<string, number> = {};
  const reach = (event: string): void => void (events[event] = (events[event] ?? 0) + 1);
  const run = async (seed: number, count: number): Promise<OrderResult> => {
    const random = numbersFrom(seed * 7919);
    const pick = <T>(list: readonly T[]): T => list[Math.floor(random() * list.length)] as T;
    const [problems, steps]: [string[], string[]] = [[], []];
    const expected = new RemovedFileExpectation(KEPT);
    const upload = async (): Promise<Picture> => {
      const [name, bytes] = [`images/Kari-${randomUUID()}.png`, randomBytes(2000)];
      await putUpload(runtime.editor, accountId, name, bytes);
      expected.uploaded(name);
      return { path: `${name}#tmp`, sha256: createHash('sha256').update(bytes).digest('hex') };
    };
    const newActivity = async () =>
      (await saveSet(bench, [(await upload()).path, undefined])).contentId ?? '';
    const activities = [await newActivity(), await newActivity()];
    const forms: Form[] = [];
    let clipboard: Picture | undefined;
    let last: Form | undefined;

    const open = async (activity: string): Promise<void> => {
      const { paths, files } = await storedSet(bench, activity);
      const shown = (path: string): Picture | undefined => {
        const file = files.find(({ filename }) => filename === path);
        return file && { path, sha256: file.sha256 };
      };
      forms.push({ activity, places: paths.map(shown), age: 0 });
    };
    const hoursPass = async (hours: number): Promise<void> => {
      for (const file of await db.h5PContentFile.findMany({ where: { contentId: { in: activities } } }))
        if (file.removedAt) {
          const removedAt = new Date(file.removedAt.getTime() - hours * HOUR);
          await db.h5PContentFile.update({ where: { id: file.id }, data: { removedAt } });
        }
      for (const name of expected.hoursPass(hours))
        await runtime.editor.temporaryStorage.deleteFile(name, accountId);
      for (const form of [...forms]) if ((form.age += hours) > 24) forms.splice(forms.indexOf(form), 1);
    };
    const pressSave = async (form: Form): Promise<void> => {
      const { activity, places } = form;
      const before = await storedSet(bench, activity);
      const request = pick(['GetObject', 'PutObject']);
      if (random() < 0.4)
        bench.faults.at(({ name, key }) => name === request && key.includes('Kari'), refused);
      const { status } = await saveSet(
        bench,
        places.map((picture) => picture?.path),
        activity,
      );
      bench.faults.heal();
      steps.push(`  answered ${String(status)}`);
      const after = await storedSet(bench, activity);
      problems.push(...wrongIn(after, KEPT));
      if (status !== 200) {
        reach('a failed save');
        if (after.all !== before.all) problems.push('a failed save changed something');
        return;
      }
      const { back, past } = expected.saved(activity, inUseOf(before), inUseOf(after));
      if (back) reach('a removed file used again');
      if (past) reach('a removed file past the limit');
      places.forEach((picture, at) => {
        if (!picture) return;
        const isOwn = picture.path.startsWith(`../${activity}/`);
        const file = after.files.find((f) => f.filename === after.paths[at] && !f.removedAt);
        if (file?.sha256 === picture.sha256) {
          if (isOwn) reach('an own file pasted back');
          // WHY: a copy at each save would fill the limit with files nobody has removed.
          if (isOwn && !picture.path.endsWith(`/${file.filename}`)) problems.push('a copy of an own file');
          return;
        }
        if (!expected.mayBeGone(picture.path, activity))
          problems.push(`place ${String(at)} lost ${picture.path}`);
        places[at] = undefined;
      });
    };
    for (let step = 0; step < count && problems.length === 0; step += 1) {
      const chance = random();
      if (forms.length === 0 || (forms.length < 4 && random() < 0.1)) await open(pick(activities));
      // WHY: an author stays in one form for a while; cut, save, paste and save there is what the limit is about.
      const form = random() < 0.7 && forms.includes(last as Form) ? (last as Form) : pick(forms);
      last = form;
      const at = Math.floor(random() * PLACES);
      const where = `form ${String(forms.indexOf(form))} of ${String(activities.indexOf(form.activity))}, place ${String(at)}`;
      const picture = form.places[at];
      if (chance < 0.12) {
        form.places[at] = await upload();
        steps.push(`upload to ${where}`);
      } else if (chance < 0.35 && picture) {
        const isWhole = picture.path.startsWith('../') || picture.path.endsWith('#tmp');
        clipboard = isWhole ? picture : { ...picture, path: `../${form.activity}/${picture.path}` };
        if (random() < 0.7) form.places[at] = undefined;
        steps.push(`${form.places[at] ? 'copy' : 'cut'} from ${where}`);
      } else if (chance < 0.55 && clipboard) {
        form.places[at] = clipboard;
        steps.push(`paste to ${where}`);
      } else if (chance < 0.61) {
        steps.push('hours pass');
        await hoursPass(pick([5, 13, 26]));
      } else if (chance < 0.7) {
        const deleteRemovedFiles = deletionOf(bench, limits);
        const { deleted, failed } = await runCleanUp(bench, { deleteRemovedFiles });
        if (deleted) reach('a removed file deleted');
        if (failed) problems.push('the clean-up failed');
        steps.push('clean-up');
        for (const activity of activities) problems.push(...wrongIn(await storedSet(bench, activity), KEPT));
      } else {
        const times = pick([1, 1, 4]);
        steps.push(`save ${where}, ${String(times)} times`);
        for (let time = 0; time < times && problems.length === 0; time += 1) await pressSave(form);
      }
    }
    // WHY: the next order's clean-up must not count these files.
    await db.h5PContent.deleteMany({ where: { id: { in: activities } } });
    return { problems, steps };
  };
  return { run, reached: () => events, close: () => bench.close() };
}
