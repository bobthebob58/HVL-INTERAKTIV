/**
 * titleQuotes — shows a straight double quote in a title as `”`, and an ampersand that stands alone as `&`, in what the
 * player page carries.
 *
 * Why: Lumi writes `"` as `&quot;` in every title it hands to the player, because some content types put a title
 *      into an HTML attribute as it is. Others show the title as plain text, such as the status bar of an
 *      «Interaktiv bok» (Interactive Book), where the reader would see the characters `&quot;`. The typographic
 *      quote is safe in the attribute and reads well in the text (D-232). An ampersand is stored as `&amp;` and
 *      would be read as those characters in the same places; an `&` that begins no other sign is safe in both (D-238).
 * Spec: SEC-008, H5P-004
 * Invariants:
 *   - Only `title` and `a11yTitle` are changed, in the activity's own metadata and in every `metadata` object of its
 *     parameters, whatever its depth. No other text is: a question or an answer key keeps its exact characters.
 *   - Only `&quot;` and `&amp;` are replaced. `&lt;` and `&gt;` stay, so a title opens no tag and leaves no attribute;
 *     where a content type shows the title as text, the reader sees `&lt;`.
 *   - SECURITY: `&amp;` becomes `&` only where no letter from a to z, digit, underscore or `#` follows. Before one of
 *     those a browser that reads the title as HTML could take the `&` and what follows for another character: `&lt` for
 *     `<`, and `&reg` in «Fag&region» for `®`. So «Fag & praksis» reads right, and `R&amp;D` stays as it is stored. No
 *     character's name begins with æ, ø or å, so an ampersand before one of them is shown as `&` too.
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
// SECURITY: browsers read many character names without their closing `;` (`&lt`, `&reg`, `&not`), so what follows is
// not compared with a list of names; any letter from a to z, digit, underscore or `#` keeps the stored form.
/** A stored ampersand that no character reference can begin with. */
const ESCAPED_AMPERSAND = /&amp;(?![#\w])/g;
// WHY: asked of the rule for alternative texts, so that the two can never choose different characters.
const SHOWN_QUOTE = attributeSafeAlt('"');
const TITLE_KEYS = ['title', 'a11yTitle'] as const;

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** A title as it is to be shown. */
const shownTitle = (title: string): string =>
  title.replace(ESCAPED_AMPERSAND, '&').replaceAll(ESCAPED_QUOTE, SHOWN_QUOTE);

/** One metadata object with its titles as they are to be shown; the same object when no title changes. */
function withShownTitles(metadata: Record<string, unknown>): Record<string, unknown> {
  const changed: Record<string, string> = {};
  for (const key of TITLE_KEYS) {
    const title = metadata[key];
    if (typeof title !== 'string') continue;
    const shown = shownTitle(title);
    if (shown !== title) changed[key] = shown;
  }
  return Object.keys(changed).length === 0 ? metadata : { ...metadata, ...changed };
}

/** The parameters (JSON text) with the titles of all their pieces as they are to be shown. */
function withShownPieceTitles(jsonContent: string): string {
  // WHY: most activities hold no such character, and then the text is not parsed at all.
  if (!jsonContent.includes(ESCAPED_QUOTE) && !jsonContent.includes('&amp;')) return jsonContent;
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
 * A player model whose titles hold `”` where Lumi wrote `&quot;`, and `&` where an `&amp;` stands alone.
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
 * Makes every render of the player show a straight double quote in a title as `”`, and an ampersand
 * that stands alone as `&`.
 * @param player - The player, with the identity renderer installed (`render` resolves to the model).
 * @spec SEC-008
 */
export function showTypographicTitleQuotes(player: Pick<H5PPlayer, 'render'>): void {
  const render = player.render.bind(player);
  player.render = async (contentId, actingUser, language, options) =>
    withTypographicTitleQuotes((await render(contentId, actingUser, language, options)) as IPlayerModel);
}
