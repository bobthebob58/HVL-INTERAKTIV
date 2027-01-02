/**
 * shownPictures — an activity with one picture, the paths H5P's form sends for it, and which pictures the stored
 * activity can show.
 *
 * Why: whether a learner sees a picture depends on three things at once: the stored version names it, the activity has
 *      it, and its bytes are there. The tests of removed files ask all three in one question.
 * Spec: H5P-004, H5P-006
 * Collaborators: ./saveFaultBench.ts.
 * Tests: used by apps/server/test/http/removedFile*.int.test.ts, apps/server/test/http/saveWaitsForDatabase.int.test.ts,
 *   apps/server/test/http/saveLostAnswer.int.test.ts,
 *   apps/server/test/h5p/pasteOfPaste.int.test.ts,
 *   apps/server/test/h5p/storage/removedFile*.int.test.ts, through ./storedPictureSet.ts too,
 *   apps/server/test/h5p/jobs/removedFileCleanup*.int.test.ts and
 *   apps/server/test/learningDesign/collaboration/copyOfRemovedFile.int.test.ts
 */
import type { SaveFaultBench } from './saveFaultBench.js';

/** The parameters of the activity when its form has no picture. */
export const WITHOUT_PICTURE = { question: 'Kva?', answers: ['Ja'] };

/**
 * The parameters of the activity with a picture.
 * @param path - What the form names: `images/…` as stored, `images/…#tmp` for an upload, `../<id>/images/…` for a
 *   pasted piece.
 * @param question - The question's text.
 * @returns The parameters.
 */
export const pictureAt = (path: string, question = 'Kva?'): object => ({
  ...WITHOUT_PICTURE,
  question,
  media: { path, mime: 'image/png', width: 1, height: 1 },
});

/**
 * The pictures the stored activity can show.
 * @param bench - The save routes.
 * @param id - The activity.
 * @returns The hash of each file that the stored version names, that the activity has and whose bytes are stored.
 */
export async function shownPictures(bench: SaveFaultBench, id: string): Promise<string[]> {
  const { activity, files, objects } = (await bench.everythingOf(id)) as {
    activity: { params: object };
    files: { filename: string; removedAt?: Date | null }[];
    objects: { whole: { key: string; sha256: string }[] };
  };
  const has = new Set(files.filter(({ removedAt }) => !removedAt).map(({ filename }) => filename));
  return [...JSON.stringify(activity.params).matchAll(/"path":\s*"([^"]*)"/g)]
    .map(([, path = '']) => path)
    .filter((path) => has.has(path))
    .flatMap((path) => objects.whole.filter(({ key }) => key === `content/${id}/${path}`))
    .map(({ sha256 }) => sha256);
}

/** A stored activity with one picture. */
export interface PictureActivity {
  readonly id: string;
  /** The picture's stored name. */
  readonly name: string;
  /** What `shownPictures` answers for it. */
  readonly hashes: string[];
}

/**
 * Saves a new activity with one uploaded picture.
 * @param bench - The save routes.
 * @param inForm - Puts the picture's parameters into the form's own; unchanged by default.
 * @param extra - The rest of the request, e.g. another `library`.
 * @returns The activity.
 */
export async function savedWithPicture(
  bench: SaveFaultBench,
  inForm = (params: object): object => params,
  extra = {},
): Promise<PictureActivity> {
  const [name = ''] = await bench.upload(1);
  const { contentId: id = '' } = await bench.save(inForm(pictureAt(`${name}#tmp`)), undefined, extra);
  return { id, name, hashes: await shownPictures(bench, id) };
}
