/**
 * playedParams — fits the parameters the player page carries to their library's semantics, whatever the stored
 * row holds.
 *
 * Why: a save stores only what the semantics describe (D-123), but a row can be older than that rule, or written
 *      by something other than the editor's save. The player's scripts read parameters key by key, also keys and
 *      value shapes no field describes. H5P's own server software fits content each time it is shown; this does
 *      the same for our player page, so what a learner's browser gets never depends on how a row was written
 *      (D-124).
 * Spec: SEC-008, H5P-004
 * Invariants:
 *   - Every `integration.contents[…].jsonContent` of a rendered model is its stored parameters after
 *     ./semanticsConformance.ts: no key a field list does not name, and numbers, booleans, selects and file values
 *     of their field's type. Parameters that need no fix keep their exact text.
 *   - A text field without a `tags` list is plain text, also in a row stored before a save made it so (D-140):
 *     a value of such a field that holds a `<` is cleaned as on save. No other text is cleaned again.
 *   - Nothing else is judged here: no sub-content is refused, so an activity that was allowed to be stored
 *     still plays.
 *   - A piece whose `library` cannot be read as a name is emptied (./unreadablePiece.ts, D-223): the walk cannot
 *     enter it, so its content would otherwise reach the page unfitted. The players of Column and Course
 *     Presentation stop on any such piece, and Interactive Book's on such a chapter that holds content, so emptying
 *     or removing it also lets the activity start. A Course Presentation element whose piece is removed is, to
 *     H5P, a link to another slide.
 *   - A Question Set's questions, wherever the set lies in the activity, hold no entry without a content type
 *     (./emptyQuestions.ts, D-245): with one, H5P's result page stops with a script error.
 *   - A row the walker cannot read as its semantics describe fails the render with 400 `hvl:invalid-params`
 *     (./paramsWalker.ts); the editor's save never stores such a row.
 *   - The stored row is not changed; the model handed on is a copy.
 * Collaborators: ./semanticsConformance.ts, ./lumiTextSanitizer.ts, ./paramsWalker.ts, ./emptyQuestions.ts,
 *   ../H5pPlayerFactory.ts (installs it), ../../http/routes/playerRoutes.ts (renders the model).
 * Tests: apps/server/test/h5p/semantics/playedParams.test.ts, apps/server/test/h5p/semantics/playedParams.int.test.ts,
 *   apps/server/test/h5p/semantics/unreadablePieceShown.test.ts, apps/server/test/h5p/semantics/emptyQuestions.test.ts
 */
import { LibraryName, type H5PPlayer, type IPlayerModel } from '@lumieducation/h5p-server';
import { leaveOutEmptyQuestions } from './emptyQuestions.js';
import { isPlainTextField, plainText } from './lumiTextSanitizer.js';
import { walkParams, type ParamsVisit, type SemanticsLookup } from './paramsWalker.js';
import { semanticsConformance } from './semanticsConformance.js';

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * Makes a plain-text field's value plain text, when it holds markup.
 * @param visit - One value of the walk.
 * @returns True when the value was changed.
 */
function madePlain({ semantics, value, container, key }: ParamsVisit): boolean {
  // WHY: a cleaned plain text holds no `<` (it is written `&lt;`), so most values cost one search and no parse.
  if (!isPlainTextField(semantics) || typeof value !== 'string' || !value.includes('<')) return false;
  const plain = plainText(value);
  (container as Record<string | number, unknown>)[key] = plain;
  return plain !== value;
}

/**
 * The parameters of one activity, fitted to its semantics.
 * @param jsonContent - The parameters as the model carries them (JSON text).
 * @param library - The activity's main library, e.g. `H5P.Blanks 1.14`.
 * @param getSemantics - Semantics lookup.
 * @returns The same text when nothing needed fitting, otherwise the fitted parameters as JSON text.
 */
async function fittedJson(
  jsonContent: string,
  library: string,
  getSemantics: SemanticsLookup,
): Promise<string> {
  const params: unknown = JSON.parse(jsonContent);
  if (!isObject(params)) return jsonContent;
  const main = LibraryName.fromUberName(library, { useWhitespace: true });
  const conformance = semanticsConformance();
  let cleaned = 0;
  const pieces = [{ library: library as unknown, params: params as unknown }];
  const visit = (one: ParamsVisit): void | 'skip' => {
    if (madePlain(one)) cleaned += 1;
    if (one.semantics.type === 'library' && isObject(one.value))
      pieces.push({ library: one.value.library, params: one.value.params });
    return conformance.visit(one) as void | 'skip';
  };
  await walkParams(params, main, getSemantics, visit, conformance.onFields);
  const fixed = conformance.apply();
  // WHY: after the fitting, which still has every entry to fit in its place.
  const leftOut = pieces.reduce((sum, piece) => sum + leaveOutEmptyQuestions(piece.library, piece.params), 0);
  return fixed + cleaned + leftOut === 0 ? jsonContent : JSON.stringify(params);
}

/**
 * A player model whose activities' parameters are fitted to their semantics.
 * @param model - The model Lumi rendered.
 * @param getSemantics - Semantics lookup.
 * @returns A copy of the model with every `jsonContent` fitted; the model itself when it carries no content.
 * @throws H5pError `hvl:invalid-params` (400) for parameters that cannot be read as their semantics describe.
 * @spec SEC-008
 */
export async function withFittedContents(
  model: IPlayerModel,
  getSemantics: SemanticsLookup,
): Promise<IPlayerModel> {
  // WHY: the renderer hands over whatever Lumi built; read it as unknown rather than trust the type.
  const contents = (model as { integration?: { contents?: unknown } }).integration?.contents;
  if (!isObject(contents)) return model;
  const fitted: Record<string, unknown> = {};
  for (const [key, content] of Object.entries(contents)) {
    const { jsonContent, library } = isObject(content) ? content : {};
    fitted[key] =
      typeof jsonContent === 'string' && typeof library === 'string'
        ? { ...(content as object), jsonContent: await fittedJson(jsonContent, library, getSemantics) }
        : content;
  }
  const integration = { ...model.integration, contents: fitted as typeof model.integration.contents };
  return { ...model, integration };
}

/**
 * Makes every render of the player carry parameters fitted to their semantics.
 * @param player - The player, with the identity renderer installed (`render` resolves to the model).
 * @param getSemantics - Semantics lookup, on the same libraries the player loads.
 * @spec SEC-008
 */
export function fitPlayedContent(player: H5PPlayer, getSemantics: SemanticsLookup): void {
  const render = player.render.bind(player);
  player.render = async (contentId, actingUser, language, options) =>
    withFittedContents(
      (await render(contentId, actingUser, language, options)) as IPlayerModel,
      getSemantics,
    );
}
