/**
 * storedPictureSet — a question set whose questions have a picture or none: how a form saves it, what is stored of it,
 * and what is wrong between its rows, its bytes and its parameters.
 *
 * Why: the random orders of use (./removedFileOrders.ts) ask this after every save.
 * Spec: H5P-004, H5P-006
 * Collaborators: ./saveFaultBench.ts, ./shownPictures.ts.
 * Tests: used by apps/server/test/h5p/storage/removedFileOrders.int.test.ts
 */
import type { H5PContentFile } from '../../src/generated/prisma/client.js';
import type { SaveFaultBench } from './saveFaultBench.js';
import { pictureAt, WITHOUT_PICTURE } from './shownPictures.js';

const QUESTION_SET = { library: 'H5P.QuestionSet 1.21' };

/** What is stored of a set. */
export interface StoredSet {
  /** What each question names; empty when it has no picture. */
  readonly paths: string[];
  readonly files: H5PContentFile[];
  readonly objects: { readonly key: string; readonly sha256: string }[];
  /** All of it as text, to compare before and after. */
  readonly all: string;
}

/**
 * Saves a set as its form does.
 * @param bench - The save routes.
 * @param paths - What the form names in each question; undefined for a question without a picture.
 * @param id - The activity; a new one when left out.
 * @returns The answer.
 */
export function saveSet(bench: SaveFaultBench, paths: readonly (string | undefined)[], id?: string) {
  const questions = paths.map((path) => ({
    library: 'H5P.MultiChoice 1.16',
    params: path === undefined ? WITHOUT_PICTURE : pictureAt(path),
  }));
  return bench.save({ questions }, id, QUESTION_SET);
}

/** Reads what is stored of a set. */
export async function storedSet(bench: SaveFaultBench, id: string): Promise<StoredSet> {
  const { activity, files, objects } = (await bench.everythingOf(id)) as {
    activity: { params: { questions: { params: { media?: { path?: string } } }[] } };
    files: H5PContentFile[];
    objects: { whole: StoredSet['objects'] };
  };
  const paths = activity.params.questions.map(({ params }) => params.media?.path ?? '');
  return { paths, files, objects: objects.whole, all: JSON.stringify([activity, files, objects]) };
}

/** The names of the files a set has in use. */
export const inUseOf = ({ files }: StoredSet): string[] =>
  files.filter(({ removedAt }) => !removedAt).map(({ filename }) => filename);

/**
 * Compares the rows, the bytes and the parameters of a set.
 * @param set - What is stored of it.
 * @param kept - How many removed files an activity keeps.
 * @returns What is wrong; empty when nothing is.
 */
export function wrongIn(set: StoredSet, kept: number): string[] {
  const { paths, files, objects } = set;
  const [keys, inUse] = [new Set(files.map(({ s3Key }) => s3Key)), inUseOf(set)];
  const wrong = [];
  if (keys.size !== objects.length || objects.some(({ key }) => !keys.has(key)))
    wrong.push('rows and bytes differ');
  if (inUse.some((name) => !paths.includes(name))) wrong.push('a file nobody names is in use');
  if (files.length - inUse.length > kept) wrong.push('more removed files than the limit');
  return wrong;
}
