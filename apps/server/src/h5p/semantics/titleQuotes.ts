/**
 * titleQuotes — shows a straight double quote in a title as `”` in what the player page carries.
 *
 * Why: Lumi writes `"` as `&quot;` in every title it hands to the player, because some content types put a title
 *      into an HTML attribute as it is. Others show the title as plain text, such as the status bar of an
 *      «Interaktiv bok» (Interactive Book), where the reader would see the characters `&quot;`. The typographic
 *      quote is safe in the attribute and reads well in the text (D-232).
 * Spec: SEC-008, H5P-004
 * Invariants:
 *   - Only `title` and `a11yTitle` are changed, in the activity's own metadata and in every `metadata` object of its
 *     parameters, whatever its depth. No other text is: a question or an answer key keeps its exact characters.
 *   - Only `&quot;` is replaced; Lumi's `&lt;` and `&gt;` stay, so a title opens no tag and leaves no attribute.
 *   - Parameters without such a title keep their exact text.
 *   - The model handed on is a copy. The stored row is not changed, and the editor gets the title as it is stored.
 *   - The character is the one ./rightsOfUse.ts gives alternative texts.
 * Collaborators: ./rightsOfUse.ts, ../H5pPlayerFactory.ts (installs it after ./playedParams.ts).
 * Tests: apps/server/test/h5p/semantics/titleQuotes.test.ts, apps/server/test/http/playerTitles.int.test.ts,
 *   apps/server/test/h5p/titleQuotes.browser.int.test.ts
 */
import type { H5PPlayer, IPlayerModel } from '@lumieducation/h5p-server';
import { attributeSafeAlt } from './rightsOfUse.js';

/** The form in which Lumi hands a straight double quote in a title to the player. */
const ESCAPED_QUOTE = '&quot;';
// WHY: asked of the rule for alternative texts, so that the two can never choose different characters.
const SHOWN_QUOTE = attributeSafeAlt('"');
const TITLE_KEYS = ['title', 'a11yTitle'] as const;

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** One metadata object with its titles as they are to be shown; the same object when no title changes. */
function withShownTitles(metadata: Record<string, unknown>): Record<string, unknown> {
  const changed: Record<string, string> = {};
  for (const key of TITLE_KEYS) {
    const title = metadata[key];
    if (typeof title === 'string' && title.includes(ESCAPED_QUOTE))
      changed[key] = title.replaceAll(ESCAPED_QUOTE, SHOWN_QUOTE);
  }
  return Object.keys(changed).length === 0 ? metadata : { ...metadata, ...changed };
}

/** The parameters (JSON text) with the titles of all their pieces as they are to be shown. */
function withShownPieceTitles(jsonContent: string): string {
  // WHY: most activities hold no such character, and then the text is not parsed at all.
  if (!jsonContent.includes(ESCAPED_QUOTE)) return jsonContent;
  let changed = false;
  const params: unknown = JSON.parse(jsonContent, (key, value: unknown) => {
    if (key !== 'metadata' || !isObject(value)) return value;
    const shown = withShownTitles(value);
    changed ||= shown !== value;
    return shown;
  });
  return changed ? JSON.stringify(params) : jsonContent;
}

/**
 * A player model whose titles hold `”` where Lumi wrote `&quot;`.
 * @param model - The model Lumi rendered, with its parameters fitted.
 * @returns A copy of the model; the model itself when it carries no content.
 * @example
 * // metadata.title `Kari sa &quot;hei&quot;` becomes `Kari sa ”hei”`
 * @spec SEC-008
 */
export function withTypographicTitleQuotes(model: IPlayerModel): IPlayerModel {
  // WHY: the renderer hands over whatever Lumi built; read it as unknown rather than trust the type.
  const contents = (model as { integration?: { contents?: unknown } }).integration?.contents;
  if (!isObject(contents)) return model;
  const shown = Object.entries(contents).map(([key, content]): [string, unknown] => {
    if (!isObject(content)) return [key, content];
    const { jsonContent, metadata } = content;
    return [
      key,
      {
        ...content,
        ...(typeof jsonContent === 'string' && { jsonContent: withShownPieceTitles(jsonContent) }),
        ...(isObject(metadata) && { metadata: withShownTitles(metadata) }),
      },
    ];
  });
  const integration = {
    ...model.integration,
    contents: Object.fromEntries(shown) as typeof model.integration.contents,
  };
  return { ...model, integration };
}

/**
 * Makes every render of the player show a straight double quote in a title as `”`.
 * @param player - The player, with the identity renderer installed (`render` resolves to the model).
 * @spec SEC-008
 */
export function showTypographicTitleQuotes(player: Pick<H5PPlayer, 'render'>): void {
  const render = player.render.bind(player);
  player.render = async (contentId, actingUser, language, options) =>
    withTypographicTitleQuotes((await render(contentId, actingUser, language, options)) as IPlayerModel);
}
