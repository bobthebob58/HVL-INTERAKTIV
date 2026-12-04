/**
 * coursePresentationVariants — the package example's «Kurspresentasjon» saved four ways for D-205's probe: with
 * «Skjul samandrag» on, with it on and a «Tekstfelt som kan eksporterast» on the last slide, in active-surface mode,
 * and in active-surface mode with a «Gå til lysbilete» link to the next slide on every slide.
 *
 * Why: D-205. The picker warns about a presentation that sends Canvas no score, so the rule it follows is first shown
 *      against H5P's own player: which of these reaches the summary slide, where the root `completed` is sent.
 * Spec: LTI-012
 * Invariants:
 *   - Each variant is the seeded example (D-078) with only the settings above changed. The image on the first slide is
 *     left out, since the new activity has no copy of its file; the MultiChoice on the second slide stays, so every
 *     variant has a scored task.
 *   - The text field is H5P.ExportableTextArea 1.3, which the Course Presentation package installs.
 * Collaborators: ../../support/realTypesPlayer.ts, ../../support/realPackages.ts.
 * Tests: apps/server/test/h5p/coursePresentationSummary.browser.int.test.ts
 */
import { randomUUID } from 'node:crypto';
import { packageExamples } from '../../support/realPackages.js';
import type { RealTypesServer } from '../../support/realTypesPlayer.js';

/** The four presentations of the probe. */
export const CP_VARIANTS = [
  'summaryHidden',
  'summaryHiddenWithTextArea',
  'activeSurface',
  'activeSurfaceWithLinks',
] as const;
/** One of the four presentations. */
export type CpVariant = (typeof CP_VARIANTS)[number];

interface Element {
  y: number;
  height: number;
  action?: { library?: string };
}
interface CpParams {
  presentation: { slides: { elements?: Element[] }[] };
  override?: Record<string, unknown>;
}

/** A «Tekstfelt som kan eksporterast» under the last slide's text, as the editor would place it. */
const textArea = (): object => ({
  x: 3,
  y: 52,
  width: 94,
  height: 40,
  action: {
    library: 'H5P.ExportableTextArea 1.3',
    params: { label: '<p>Kva tek du med deg frå samlinga?</p>' },
    subContentId: randomUUID(),
    metadata: { contentType: 'Exportable Text Area', license: 'U', title: 'Refleksjon' },
  },
  alwaysDisplayComments: false,
  backgroundOpacity: 0,
  displayAsButton: false,
  buttonSize: 'big',
  goToSlideType: 'specified',
  invisible: false,
  solution: '',
});

/** A «Gå til lysbilete» link to the next slide in a slide's lower right corner, as the editor would place it. */
const nextLink = (): Element =>
  ({
    x: 80,
    y: 88,
    width: 18,
    height: 10,
    goToSlideType: 'next',
    goToSlide: 1,
    invisible: false,
    title: 'Vidare',
  }) as Element;

/**
 * Saves and publishes the Course Presentation example as `variant`.
 * @param server - From `openRealTypesServer`.
 * @param variant - Which of the four.
 * @returns The activity's ID.
 */
export async function coursePresentationVariant(
  server: RealTypesServer,
  variant: CpVariant,
): Promise<string> {
  const example = (await packageExamples()).find((e) => e.library.startsWith('H5P.CoursePresentation '));
  if (!example) throw new Error('the Course Presentation example is missing');
  const params = structuredClone(example.params) as CpParams;
  const slides = params.presentation.slides;
  for (const slide of slides)
    slide.elements = (slide.elements ?? []).filter((e) => !e.action?.library?.startsWith('H5P.Image '));
  const override = { ...params.override };
  if (variant.startsWith('activeSurface')) override.activeSurface = true;
  else override.hideSummarySlide = true;
  params.override = override;
  if (variant === 'activeSurfaceWithLinks') for (const slide of slides) slide.elements?.push(nextLink());
  if (variant === 'summaryHiddenWithTextArea') {
    const last = slides.at(-1)?.elements ?? [];
    for (const element of last) element.height = Math.min(element.height, 44);
    last.push(textArea() as Element);
  }
  return server.tb.activity(server.author, {
    published: true,
    library: example.library,
    params,
    metadata: { ...example.metadata, title: `Kurspresentasjon (${variant})` },
  });
}
