/**
 * videoActivities — real activities that hold an «Interaktiv video» (Interactive Video), as a rule one without a submit
 * screen: beside another task in a «Kolonne» (Column), where the video can also have a submit screen, stand in a
 * presentation or stand above a «Sett med eittvalsspørsmål» (Single Choice Set), and as the only task of a book and of a
 * presentation.
 *
 * Why: such a video cannot report its score, and each of the three types treats it in its own way: a Kolonne waits
 *      for it, a book and a presentation read its points themselves. What the player page does about it can only be
 *      shown on the libraries' own code (D-241).
 * Spec: LTI-012, H5P-004
 * Invariants:
 *   - The pieces are those of the seed examples (D-078): the video with its clip of six seconds and its MultiChoice at
 *     three seconds, and the Column's own MultiChoice.
 *   - Each activity is imported as a package, so the video's files are stored with it, and published.
 *   - The video's list of submit screens is empty, as the editor stores it when the author took the screen away, unless
 *     a test asks for one; it then stands at the end of the clip, where the editor puts it.
 * Collaborators: ../../support/realPackages.ts, ../../support/h5pPackageBuilder.ts, ../../support/realTypesPlayer.ts,
 *   ../../support/scoredPieces.ts (`Piece`, the set), ./videoActivityPlay.ts (plays them).
 * Tests: ../videoWithoutSubmitScreen.browser.int.test.ts, ../semantics/emptySubmitScreens.int.test.ts,
 *   ../../../e2e/columnScoreToCanvas.e2e.test.ts (the video piece, in an activity it saves itself)
 */
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { REPOSITORY_ROOT } from '../../../src/learningDesign/content/contentProblem.js';
import { buildH5pPackage } from '../../support/h5pPackageBuilder.js';
import type { TestActor } from '../../support/httpTestbed.js';
import { packageExamples } from '../../support/realPackages.js';
import { type Piece, singleChoiceSet } from '../../support/scoredPieces.js';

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

/** The example video as a piece without a closing Summary, and with an empty list of submit screens or one screen. */
export async function videoPiece(submitScreen = false): Promise<Piece> {
  type Video = {
    interactiveVideo: { assets: { endscreens?: unknown[] }; summary?: unknown };
  } & Record<string, unknown>;
  const { library, params } = await exampleOf<Video>('H5P.InteractiveVideo');
  params.interactiveVideo.assets.endscreens = submitScreen ? [SUBMIT_SCREEN] : [];
  delete params.interactiveVideo.summary;
  const metadata = { contentType: 'Interactive Video', license: 'U', title: 'Video' };
  return { library, params, subContentId: randomUUID(), metadata };
}

/** The MultiChoice of the Column example. */
async function taskPiece(): Promise<Piece> {
  const { params } = await exampleOf<{ content: { content: Piece }[] }>('H5P.Column');
  const task = params.content.find(({ content }) => content.library.startsWith('H5P.MultiChoice '));
  if (!task) throw new Error('the Column example has no MultiChoice');
  return { ...task.content, subContentId: randomUUID() };
}

const columnOf = (...pieces: Piece[]) => ({
  content: pieces.map((content) => ({ content, useSeparator: 'auto' })),
});

/** The library an activity needs, as `h5p.json` lists it. */
function dependency(library: string): object {
  const [machineName, version = ''] = library.split(' ');
  const [majorVersion, minorVersion] = version.split('.').map(Number);
  return { machineName, majorVersion, minorVersion };
}

/** Imports an activity with the clip's files, as a package made elsewhere would bring it. */
async function importActivity(tb: Importer, author: TestActor, library: string, params: object) {
  const pieces = [...JSON.stringify(params).matchAll(/"library":"(H5P\.\w+ \d+\.\d+)"/g)].map((m) => m[1]!);
  const machineName = library.split(' ')[0]!;
  const h5pJson = {
    ...{ title: 'Video utan innsendingsbilete', language: 'nn', defaultLanguage: 'nn' },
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

/** A «Kolonne» with the video above the MultiChoice; the video has a submit screen when `submitScreen` is true. */
export async function columnWithVideo(tb: Importer, author: TestActor, submitScreen = false) {
  const { library } = await exampleOf('H5P.Column');
  return importActivity(tb, author, library, columnOf(await videoPiece(submitScreen), await taskPiece()));
}

/** A «Kolonne» with the video, a Single Choice Set of two questions and the MultiChoice, in that order. */
export async function columnWithVideoAndSet(tb: Importer, author: TestActor): Promise<string> {
  const { library } = await exampleOf('H5P.Column');
  const pieces = [await videoPiece(), singleChoiceSet(2), await taskPiece()];
  return importActivity(tb, author, library, columnOf(...pieces));
}

/** A «Kolonne» with the presentation of `presentationWithVideo` above the MultiChoice. */
export async function columnWithPresentation(tb: Importer, author: TestActor): Promise<string> {
  const { library } = await exampleOf('H5P.Column');
  const metadata = { contentType: 'Course Presentation', license: 'U', title: 'Presentasjon' };
  const piece = { ...(await presentation()), subContentId: randomUUID(), metadata };
  return importActivity(tb, author, library, columnOf(piece, await taskPiece()));
}

/** An «Interaktiv bok» of two chapters whose only task is the video, in the first. */
export async function bookWithVideo(tb: Importer, author: TestActor): Promise<string> {
  const { library, params } = await exampleOf<Book>('H5P.InteractiveBook');
  const column = await exampleOf<{ content: { content: Piece }[] }>('H5P.Column');
  const text = column.params.content.find(({ content }) => content.library.startsWith('H5P.AdvancedText '));
  if (!text) throw new Error('the Column example has no text');
  delete params.bookCover.coverMedium;
  const [first, second] = params.chapters;
  if (!first || !second) throw new Error('the book example has fewer than two chapters');
  first.params = columnOf(await videoPiece());
  second.params = columnOf({ ...text.content, subContentId: randomUUID() });
  params.chapters = [first, second];
  return importActivity(tb, author, library, params);
}

/** The example «Kurspresentasjon» with the video on its second slide, and without its own image and task. */
async function presentation(): Promise<{ library: string; params: Slides & Record<string, unknown> }> {
  const { library, params } = await exampleOf<Slides & Record<string, unknown>>('H5P.CoursePresentation');
  const { slides } = params.presentation;
  for (const slide of slides)
    slide.elements = slide.elements?.filter(
      (e) => !/^H5P\.(Image|MultiChoice) /.test(e.action?.library ?? ''),
    );
  const place = { x: 3, y: 12, width: 94, height: 85, displayAsButton: false, invisible: false };
  slides[1]?.elements?.push({ ...place, action: await videoPiece() } as { action: Piece });
  return { library, params };
}

/** A «Kurspresentasjon» whose only task is the video. */
export async function presentationWithVideo(tb: Importer, author: TestActor): Promise<string> {
  const { library, params } = await presentation();
  return importActivity(tb, author, library, params);
}
