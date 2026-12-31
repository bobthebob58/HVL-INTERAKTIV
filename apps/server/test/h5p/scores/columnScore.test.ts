/**
 * Tests which «Kolonne» (Column) can send a score: one with at least one piece that can report one, by the settings of
 * the piece where it decides for itself. The list of types that count is held to the installed libraries' own files,
 * so a Kolonne release that counts another type fails here, and so does a type that begins to decide for itself.
 *
 * Spec: LTI-012, INS-001
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';
import { COLUMN_TASK_TYPES, columnCanSendScore } from '../../../src/h5p/scores/columnScore.js';
import { noScoreReasonOf } from '../../../src/h5p/scores/noScoreReason.js';
import { REPOSITORY_ROOT } from '../../../src/learningDesign/content/contentProblem.js';
import { PINNED_LIBRARIES_DIR } from '../../../src/learningDesign/content/installedLibraries.js';
import { packageLibraryFolders } from '../../support/packageLibraries.js';
import { describeWithRealPackages } from '../../support/realPackages.js';

const piece = (library: string, params: object = {}) => ({ content: { library, params } });
const video = (endscreens?: unknown) =>
  piece('H5P.InteractiveVideo 1.28', { interactiveVideo: { assets: { endscreens } } });
const presentation = (override?: object, slides: object[] = []) =>
  piece('H5P.CoursePresentation 1.27', { override, presentation: { slides } });
const TEXT_AREA_SLIDE = { elements: [{ action: { library: 'H5P.ExportableTextArea 1.3' } }] };
const canSend = (...content: unknown[]) => columnCanSendScore({ content });

describe('[LTI-012] whether a «Kolonne» can send a score', () => {
  it('[LTI-012] one task is enough, whatever stands beside it', () => {
    expect(canSend(piece('H5P.AdvancedText 1.1'), piece('H5P.MultiChoice 1.16'))).toBe(true);
    expect(canSend(video([]), piece('H5P.Blanks 1.14'))).toBe(true);
    expect(canSend(piece('H5P.SingleChoiceSet 1.11'))).toBe(true);
  });

  it('[LTI-012] texts, pictures and types that report nothing give none, and the reason says so', () => {
    const content = ['H5P.AdvancedText 1.1', 'H5P.Image 1.1', 'H5P.ImageHotspots 1.11', 'H5P.Video 1.6'].map(
      (library) => piece(library),
    );
    expect(canSend(...content)).toBe(false);
    expect(noScoreReasonOf('H5P.Column', { content })).toBe('noScoredTask');
    expect(
      noScoreReasonOf('H5P.Column', { content: [...content, piece('H5P.Summary 1.10')] }),
    ).toBeUndefined();
  });

  it('[LTI-012] a video counts only when its list of submit screens holds one', () => {
    expect(canSend(video([{ time: 5, label: '0:05' }]))).toBe(true);
    expect(
      [video([]), video(), video('x'), piece('H5P.InteractiveVideo 1.28')].map((v) => canSend(v)),
    ).toEqual([false, false, false, false]);
  });

  it('[LTI-012] a presentation counts only when it can send its own score and its summary slide is not hidden', () => {
    expect(canSend(presentation())).toBe(true);
    expect(canSend(presentation({ hideSummarySlide: false, activeSurface: false }))).toBe(true);
    expect(canSend(presentation({ activeSurface: true }))).toBe(false);
    expect(canSend(presentation({ hideSummarySlide: true }))).toBe(false);
    // WHY: the text field brings the slide back, but the presentation still tells the Kolonne that it is no task.
    expect(canSend(presentation({ hideSummarySlide: true }, [TEXT_AREA_SLIDE]))).toBe(false);
  });

  it.each([
    [undefined],
    [null],
    [{}],
    [{ content: 'x' }],
    [{ content: [null, 'x', {}, { content: 'H5P.MultiChoice 1.16' }, { content: { library: 7 } }] }],
  ])('[LTI-012] params without a readable piece give no score and never throw: %j', (params) => {
    expect(columnCanSendScore(params)).toBe(false);
  });
});

describeWithRealPackages('[LTI-012] the rule and the installed Column libraries', () => {
  const read = (...path: string[]) => readFileSync(join(PINNED_LIBRARIES_DIR, ...path), 'utf8');
  const columns = readdirSync(PINNED_LIBRARIES_DIR).filter((folder) => /^H5P\.Column-/.test(folder));

  it('[LTI-012] each installed Kolonne counts exactly the types the rule counts, by the same two questions', () => {
    // Arrange
    expect(columns.length).toBeGreaterThan(0);
    for (const folder of columns) {
      const script = read(folder, 'scripts', 'h5p-column.js');
      // Act
      const list = /var isTasks = (\[[^\]]*\]);/.exec(script)?.[1] ?? '[]';
      const counted = runInNewContext(`(${list})`, {}, { timeout: 1000 }) as string[];
      // Assert: the list, and that a piece's own answer goes before it
      expect([...counted], folder).toEqual([...COLUMN_TASK_TYPES]);
      expect(script, folder).toMatch(
        /Column\.isTask = function \(instance\) \{\s*if \(instance\.isTask !== undefined\) \{\s*return instance\.isTask;/,
      );
    }
  });

  it('[LTI-012] of the pieces a Kolonne offers, only the video and the presentation decide for themselves', async () => {
    // Arrange: the newest Kolonne's own list of pieces, as folders of the installed libraries
    const newest = columns.sort().at(-1) ?? '';
    const offered = [...read(newest, 'semantics.json').matchAll(/"(H5P\.\w+) (\d+\.\d+)"/g)];
    const installed = new Set(
      [...(await packageLibraryFolders()).values()].flatMap((folders) => [...folders]),
    );
    // Act
    const deciding = offered
      .map(([, name = '', version = '']) => ({ name, folder: `${name}-${version}` }))
      .filter(({ folder }) => installed.has(folder))
      .filter(({ folder }) =>
        (JSON.parse(read(folder, 'library.json')) as { preloadedJs?: { path: string }[] }).preloadedJs?.some(
          ({ path }) => /\bisTask\b/.test(read(folder, path)),
        ),
      )
      .map(({ name }) => name);
    // Assert
    expect(offered.length).toBeGreaterThan(20);
    expect(new Set(deciding)).toEqual(new Set(['H5P.InteractiveVideo', 'H5P.CoursePresentation']));
  });

  it('[LTI-012] H5P.Row, whose pieces a Kolonne counts too, is not installed, so its pieces need not be read', () => {
    const register = JSON.parse(
      readFileSync(join(REPOSITORY_ROOT, 'tools/h5p-libraries/piece-register.json'), 'utf8'),
    ) as { containers: Record<string, { pieces: Record<string, string> }> };
    expect(register.containers['H5P.Column']?.pieces['H5P.Row']).toBe('notInstalled');
  });
});
