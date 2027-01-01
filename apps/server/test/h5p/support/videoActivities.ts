/**
 * videoActivities — real activities that hold an «Interaktiv video» (Interactive Video), as a rule one without a submit
 * screen: beside another task in a «Kolonne» (Column), where the video can also have a submit screen, stand in a
 * presentation or stand above a «Sett med eittvalsspørsmål» (Single Choice Set); beside another task in a presentation;
 * and as the only task of a book and of a presentation. What gives points in the video is the test's choice: a
 * MultiChoice, a Single Choice Set or a closing Summary.
 *
 * Why: such a video cannot report its score, and each of the three types treats it in its own way: a Kolonne waits
 *      for it, a book and a presentation read its points themselves. What the player page does about it can only be
 *      shown on the libraries' own code (D-241).
 * Spec: LTI-012, H5P-004
 * Invariants:
 *   - The pieces are those of the seed examples (D-078): the video with its clip of six seconds and its MultiChoice at
 *     three seconds, and the Column's own MultiChoice. A Single Choice Set takes the video's MultiChoice's place, under
 *     the same button; the button of a closing Summary shows in the clip's last second.
 *   - Each activity is imported as a package, so the video's files are stored with it, and published.
 *   - The video's list of submit screens is empty, as the editor stores it when the author took the screen away, unless
 *     a test asks for one; it then stands at the end of the clip, where the editor puts it.
 * Collaborators: ../../support/realPackages.ts, ../../support/h5pPackageBuilder.ts, ../../support/realTypesPlayer.ts,
 *   ../../support/scoredPieces.ts (`Piece`, the set, the Summary), ./videoActivityPlay.ts, ./videoTaskPlay.ts,
 *   ./sendAnswersPlay.ts.
 * Tests: ../videoWithoutSubmitScreen.browser.int.test.ts, ../videoWithSingleChoiceSet.browser.int.test.ts,
 *   ../videoWithClosingSummary.browser.int.test.ts, ../sendAnswersLine.browser.int.test.ts,
 *   ../semantics/emptySubmitScreens.int.test.ts, ../../../e2e/columnScoreToCanvas.e2e.test.ts (the video piece)
 */
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { REPOSITORY_ROOT } from '../../../src/learningDesign/content/contentProblem.js';
import { buildH5pPackage } from '../../support/h5pPackageBuilder.js';
import type { TestActor } from '../../support/httpTestbed.js';
import { packageExamples } from '../../support/realPackages.js';
import { type Piece, singleChoiceSet, summary } from '../../support/scoredPieces.js';

/** What imports a package: `HttpTestbed`, or the testbed of `openRealTypesServer`. */
interface Importer {
  importPackage(author: TestActor, path: string, options: { published: boolean }): Promise<string>;
}
interface Slides {
  presentation: { slides: { elements?: { action?: Piece }[] }[] };
}
interface Book {
  bookCover: Record<string, unknown>;
  chapters: { params: Record<string, unknown> }[];
}

const CLIP_FILES = ['clip.webm', 'clip.nn.vtt'];
const CLIP_DIR = join(REPOSITORY_ROOT, 'tools/h5p-libraries/examples/assets');

/** The files the video needs, by their path in the activity. */
export const clipFiles = (): Record<string, Buffer> =>
  Object.fromEntries(CLIP_FILES.map((name) => [`videos/${name}`, readFileSync(join(CLIP_DIR, name))]));

/** The example of a type: its library with version, and a copy of its params. */
async function exampleOf<Params>(type: string): Promise<{ library: string; params: Params }> {
  const example = (await packageExamples()).find((e) => e.library.startsWith(`${type} `));
  if (!example) throw new Error(`the example of ${type} is missing`);
  return { library: example.library, params: structuredClone(example.params) as Params };
}

/** The submit screen the editor adds at the end of the clip. */
const SUBMIT_SCREEN = { time: 5.9, label: '0:05 Innsendingsbilete' };

/** The one thing in the video that gives points: a set has two questions, the others one point. */
export type VideoTask = 'multiChoice' | 'singleChoiceSet' | 'closingSummary';

/**
 * The example video as a piece, with one task.
 * @param submitScreen - Whether its list of submit screens has a screen or is empty.
 * @param task - What gives points in it.
 */
export async function videoPiece(submitScreen = false, task: VideoTask = 'multiChoice'): Promise<Piece> {
  type Video = {
    interactiveVideo: {
      assets: { interactions: { action: Piece; libraryTitle: string }[]; endscreens?: unknown[] };
      summary?: unknown;
    };
  } & Record<string, unknown>;
  const { library, params } = await exampleOf<Video>('H5P.InteractiveVideo');
  const { assets } = params.interactiveVideo;
  assets.endscreens = submitScreen ? [SUBMIT_SCREEN] : [];
  delete params.interactiveVideo.summary;
  if (task === 'singleChoiceSet')
    Object.assign(assets.interactions[0]!, { action: singleChoiceSet(2), libraryTitle: 'Single Choice Set' });
  if (task === 'closingSummary') {
    assets.interactions = [];
    params.interactiveVideo.summary = { task: summary(1), displayAt: 1 };
  }
  const metadata = { contentType: 'Interactive Video', license: 'U', title: 'Video' };
  return { library, params, subContentId: randomUUID(), metadata };
}

/** The first piece of this type in the Column example. */
async function columnPiece(type: string): Promise<Piece> {
  const { params } = await exampleOf<{ content: { content: Piece }[] }>('H5P.Column');
  const found = params.content.find(({ content }) => content.library.startsWith(`${type} `));
  if (!found) throw new Error(`the Column example has no ${type}`);
  return { ...found.content, subContentId: randomUUID() };
}
/** The task that stands beside the video. */
export const taskPiece = () => columnPiece('H5P.MultiChoice');

/** The params of a «Kolonne» with these pieces. */
export const columnOf = (...pieces: Piece[]) => ({
  content: pieces.map((content) => ({ content, useSeparator: 'auto' })),
});

/** The library an activity needs, as `h5p.json` lists it. */
function dependency(library: string): object {
  const [machineName, version = ''] = library.split(' ');
  const [majorVersion, minorVersion] = version.split('.').map(Number);
  return { machineName, majorVersion, minorVersion };
}

/** Imports an activity with the clip's files, as a package made elsewhere would bring it. */
export async function importActivity(tb: Importer, author: TestActor, library: string, params: object) {
  const pieces = [...JSON.stringify(params).matchAll(/"library":"(H5P\.\w+ \d+\.\d+)"/g)].map((m) => m[1]!);
  const machineName = library.split(' ')[0]!;
  const h5pJson = {
    ...{ title: 'Kva er undervegsvurdering?', language: 'nn', defaultLanguage: 'nn' },
    ...{ mainLibrary: machineName, embedTypes: ['iframe'], license: 'U' },
    preloadedDependencies: [...new Set([library, ...pieces])].map(dependency),
  };
  const clip = Object.entries(clipFiles()).map(([path, file]) => [`content/${path}`, file]);
  const path = await buildH5pPackage({
    main: { machineName },
    omitMainFolder: true,
    omitH5pJson: true,
    params: params as Record<string, unknown>,
    files: { 'h5p.json': JSON.stringify(h5pJson), ...(Object.fromEntries(clip) as Record<string, Buffer>) },
  });
  return tb.importPackage(author, path, { published: true });
}

/** Imports a «Kolonne» with these pieces. */
const importColumn = async (tb: Importer, author: TestActor, ...pieces: Piece[]) =>
  importActivity(tb, author, (await exampleOf('H5P.Column')).library, columnOf(...pieces));

/** A «Kolonne» with the video above the MultiChoice; the video has a submit screen when `submitScreen` is true. */
export async function columnWithVideo(
  tb: Importer,
  author: TestActor,
  submitScreen = false,
  task?: VideoTask,
) {
  return importColumn(tb, author, await videoPiece(submitScreen, task), await taskPiece());
}

/** A «Kolonne» with the video, a Single Choice Set of two questions and the MultiChoice, in that order. */
export async function columnWithVideoAndSet(tb: Importer, author: TestActor): Promise<string> {
  return importColumn(tb, author, await videoPiece(), singleChoiceSet(2), await taskPiece());
}

/** A «Kolonne» with the presentation of `presentationWithVideo` above the MultiChoice. */
export async function columnWithPresentation(tb: Importer, author: TestActor, task?: VideoTask) {
  const metadata = { contentType: 'Course Presentation', license: 'U', title: 'Presentasjon' };
  const piece = { ...(await presentation(task)), subContentId: randomUUID(), metadata };
  return importColumn(tb, author, piece, await taskPiece());
}

/** An «Interaktiv bok» of two chapters whose only task is the video, in the first. */
export async function bookWithVideo(tb: Importer, author: TestActor, task?: VideoTask) {
  const { library, params } = await exampleOf<Book>('H5P.InteractiveBook');
  delete params.bookCover.coverMedium;
  const [first, second] = params.chapters;
  if (!first || !second) throw new Error('the book example has fewer than two chapters');
  first.params = columnOf(await videoPiece(false, task));
  second.params = columnOf(await columnPiece('H5P.AdvancedText'));
  params.chapters = [first, second];
  return importActivity(tb, author, library, params);
}

/** Where a task stands on a slide. */
const PLACE = { x: 3, y: 12, width: 94, height: 85, displayAsButton: false, invisible: false };

/** The example «Kurspresentasjon» with the video on its second slide, and without its own image and task. */
async function presentation(task?: VideoTask) {
  const { library, params } = await exampleOf<Slides & Record<string, unknown>>('H5P.CoursePresentation');
  const { slides } = params.presentation;
  for (const slide of slides)
    slide.elements = slide.elements?.filter(
      (e) => !/^H5P\.(Image|MultiChoice) /.test(e.action?.library ?? ''),
    );
  slides[1]?.elements?.push({ ...PLACE, action: await videoPiece(false, task) });
  return { library, params };
}

/** A «Kurspresentasjon» whose only task is the video. */
export async function presentationWithVideo(tb: Importer, author: TestActor, task?: VideoTask) {
  const { library, params } = await presentation(task);
  return importActivity(tb, author, library, params);
}

/** The same «Kurspresentasjon» with the MultiChoice alone on its first slide, before the video. */
export async function presentationWithTaskAndVideo(tb: Importer, author: TestActor, task?: VideoTask) {
  const { library, params } = await presentation(task);
  params.presentation.slides[0]!.elements = [{ ...PLACE, action: await taskPiece() }];
  return importActivity(tb, author, library, params);
}
