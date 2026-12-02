/**
 * sampleFiles — the preview's two downloads (D-184): the sample Innsikt figures as the server's own CSV file, and the
 * mappe as a small Markdown file in the request's language. The mappe's PDF is not made: the preview has no printer.
 *
 * Why: NFR-008's reviewer should see that each download button gives a file with the right name and type. The CSV is
 *      built by the server's own builder from the sample view, so it is the file a teacher gets; the mappe's builder
 *      reads the database, so its sample is a short stand-in.
 * Spec: NFR-008
 * Invariants:
 *   - The media type is the route's own (packages/api-contract), so the web app saves the file as it would.
 *   - The files hold sample figures and sample text only, never a learner.
 *   - The CSV is apps/server/src/insight/http/insightCsvText.ts's output, name and text, in the request's language.
 * Collaborators: ./apiAnswers.mjs, ./samples/insight.mjs, ./previewTexts.mjs,
 *   apps/server/src/insight/http/insightCsvText.ts.
 * Tests: tools/web-preview/test/routeTable.test.mjs, tools/web-preview/test/sampleData.test.mjs
 */
import { CSV_MEDIA_TYPE, MARKDOWN_MEDIA_TYPE } from '../../packages/api-contract/src/index.ts';
import { insightCsvFilename, insightCsvText } from '../../apps/server/src/insight/http/insightCsvText.ts';
import { textsOf } from './previewTexts.mjs';
import { CANVAS_CONTEXT, insightOf } from './samples/insight.mjs';
import { MAPPE_ACTIVITIES } from './samples/learningDesign.mjs';

/** The sample mappe, in Markdown, in the request's language. */
const mappeMarkdown = (locale) => {
  const texts = textsOf(locale);
  return [
    `# ${texts.mappeTitle}`,
    '',
    texts.mappeIntro,
    '',
    `## ${texts.mappeActivities}`,
    '',
    ...MAPPE_ACTIVITIES.items.map((item) => `- ${item.title}`),
    '',
  ].join('\n');
};

/**
 * The file of each file route, by `operationId`. Each takes the request context and returns the file, or
 * `{ refused: 'pdf' }` for the PDF.
 */
export const SAMPLE_FILES = Object.freeze({
  exportInsightCsv: (ctx) => {
    const view = insightOf(ctx.activity.id, {
      period: ctx.query.period,
      context: ctx.who.place === 'canvas' ? CANVAS_CONTEXT.key : ctx.query.context,
    });
    // WHY: the server's own builder, so the file has its layout, its language and its formative-use note (D-105).
    return {
      mediaType: CSV_MEDIA_TYPE,
      filename: insightCsvFilename(view.scope, ctx.locale),
      text: insightCsvText(view, ctx.locale),
    };
  },
  exportMappe: (ctx) =>
    ctx.query.format === 'pdf'
      ? { refused: 'pdf' }
      : {
          mediaType: MARKDOWN_MEDIA_TYPE,
          filename: textsOf(ctx.locale).mappeFile,
          text: mappeMarkdown(ctx.locale),
        },
});
