/**
 * Unit tests for which activities can never send Canvas a score (D-115's table): ImageHotspots, InteractiveVideo
 * without a submit screen and BranchingScenario without scoring, and (D-205) a Course Presentation with its summary
 * hidden and no text field to export, or in active-surface mode; read from the real patterns' skeletons and from
 * hand-made params. Every other pattern can send one. What a Kolonne (Column) needs is in
 * apps/server/test/h5p/scores/columnScore.test.ts.
 *
 * Spec: LTI-012, LTI-013
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { noScoreReasonOf } from '../../../src/h5p/scores/noScoreReason.js';

const PATTERNS = fileURLToPath(new URL('../../../../../content/laeringsdesign/patterns/', import.meta.url));

/** A pattern's main library (machine name) and params, as the pattern builder stores them. */
const pattern = (id: string): { mainLibrary: string; params: unknown } => {
  const skeleton = JSON.parse(readFileSync(`${PATTERNS}${id}/skeleton.json`, 'utf8')) as {
    library: string;
    params: unknown;
  };
  return { mainLibrary: skeleton.library.split(' ')[0] ?? '', params: skeleton.params };
};
const reasonOfPattern = (id: string) => {
  const { mainLibrary, params } = pattern(id);
  return noScoreReasonOf(mainLibrary, params);
};
const video = (endscreens: unknown) => ({ interactiveVideo: { assets: { endscreens } } });
const scenario = (scoringOption: unknown) => ({
  branchingScenario: { scoringOptionGroup: { scoringOption } },
});
const CP = 'H5P.CoursePresentation';
const TEXT_AREA = 'H5P.ExportableTextArea 1.3';
/** A Course Presentation's params: its settings and, per slide, the libraries of its elements. */
const presentation = (override: object, slides: string[][]) => ({
  override,
  presentation: {
    slides: slides.map((libraries) => ({ elements: libraries.map((library) => ({ action: { library } })) })),
  },
});

describe('[LTI-012] activities that send Canvas no score (D-115)', () => {
  it('[LTI-012] the patterns fa-hotspots and fa-video send no score, and say why', () => {
    expect(reasonOfPattern('fa-hotspots')).toBe('noStatements');
    expect(reasonOfPattern('fa-video')).toBe('noSubmitScreen');
  });

  it.each(['ea-diagnose', 'ea-retrieval', 'fa-slides', 'uv-case', 'uv-column', 'uv-module'])(
    '[LTI-012] the pattern %s can send a score',
    (id) => {
      expect(reasonOfPattern(id)).toBeUndefined();
    },
  );

  it('[LTI-012] an InteractiveVideo sends a score only with at least one submit screen', () => {
    expect(noScoreReasonOf('H5P.InteractiveVideo', video([{ time: 30, label: '0:30' }]))).toBeUndefined();
    expect(noScoreReasonOf('H5P.InteractiveVideo', video([]))).toBe('noSubmitScreen');
    expect(noScoreReasonOf('H5P.InteractiveVideo', {})).toBe('noSubmitScreen');
    expect(noScoreReasonOf('H5P.InteractiveVideo', video('not a list'))).toBe('noSubmitScreen');
  });

  it('[LTI-012] a BranchingScenario sends a score only with static or dynamic scoring; H5P’s default is none', () => {
    expect(noScoreReasonOf('H5P.BranchingScenario', scenario('static-end-score'))).toBeUndefined();
    expect(noScoreReasonOf('H5P.BranchingScenario', scenario('dynamic-score'))).toBeUndefined();
    expect(noScoreReasonOf('H5P.BranchingScenario', scenario('no-score'))).toBe('noScoring');
    expect(noScoreReasonOf('H5P.BranchingScenario', {})).toBe('noScoring');
    expect(noScoreReasonOf('H5P.BranchingScenario', null)).toBe('noScoring');
  });

  it('[LTI-012] a Course Presentation with its summary hidden sends none, unless a text field to export keeps it', () => {
    // Arrange: H5P builds the summary slide when a piece can export answers, even with «Skjul samandrag» on (D-205)
    const hidden = { hideSummarySlide: true };
    // Act
    const reasons = [
      noScoreReasonOf(CP, presentation(hidden, [['H5P.AdvancedText 1.1', 'H5P.MultiChoice 1.16']])),
      noScoreReasonOf(CP, presentation(hidden, [['H5P.MultiChoice 1.16'], [TEXT_AREA]])),
      noScoreReasonOf(CP, presentation({ hideSummarySlide: false }, [['H5P.MultiChoice 1.16']])),
      noScoreReasonOf(CP, { override: hidden, presentation: { slides: 'not a list' } }),
      noScoreReasonOf(CP, {
        override: hidden,
        presentation: { slides: [{ elements: [{ action: TEXT_AREA }] }] },
      }),
    ];
    // Assert: the last is not an element whose action is the text field, so it does not count
    expect(reasons).toEqual(['summaryHidden', undefined, undefined, 'summaryHidden', 'summaryHidden']);
  });

  it('[LTI-012] a Course Presentation in active-surface mode sends none, whatever else is set', () => {
    // Act
    const reasons = [
      noScoreReasonOf(CP, presentation({ activeSurface: true }, [['H5P.MultiChoice 1.16']])),
      noScoreReasonOf(CP, presentation({ activeSurface: true, hideSummarySlide: true }, [[TEXT_AREA]])),
      noScoreReasonOf(CP, presentation({ activeSurface: false }, [['H5P.MultiChoice 1.16']])),
    ];
    // Assert
    expect(reasons).toEqual(['activeSurface', 'activeSurface', undefined]);
  });

  it('[LTI-012] an ordinary Course Presentation, and one without settings, can send a score', () => {
    expect(reasonOfPattern('fa-slides')).toBeUndefined();
    expect(noScoreReasonOf(CP, {})).toBeUndefined();
    expect(noScoreReasonOf(CP, null)).toBeUndefined();
    expect(noScoreReasonOf(CP, { override: 'not an object' })).toBeUndefined();
  });

  it('[LTI-012] an ImageHotspots never sends one, whatever its params; a type outside the rule is never flagged', () => {
    expect(noScoreReasonOf('H5P.ImageHotspots', scenario('static-end-score'))).toBe('noStatements');
    expect(noScoreReasonOf('H5P.MultiChoice', video([]))).toBeUndefined();
    expect(noScoreReasonOf('H5P.InteractiveBook', {})).toBeUndefined();
  });
});
