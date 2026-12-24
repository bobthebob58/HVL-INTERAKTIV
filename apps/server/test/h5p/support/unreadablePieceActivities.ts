/**
 * unreadablePieceActivities — stored activities in which one piece names no content type but holds content, for the
 * browser test of D-223, and what that test reads from H5P's pages.
 *
 * Why: a save empties such a piece, so an activity with one can only be a row written straight to the database, as
 *      a row stored before the fitting would be.
 * Spec: SEC-008, H5P-002
 * Invariants:
 *   - Every text of the piece without a name carries `HIDDEN_TEXT`, its title too, so finding that text anywhere
 *     means that something of the piece was handed out.
 *   - The rows start from the package examples (D-078); only the list that gets the piece is changed.
 * Collaborators: ../../support/realTypesPlayer.ts (the server and its imported examples), playwright-core.
 * Tests: ../unreadablePiece.browser.int.test.ts
 */
import { randomUUID } from 'node:crypto';
import type { Frame } from 'playwright-core';
import type { RealTypesServer } from '../../support/realTypesPlayer.js';

/** The text that only a piece without a name holds. */
export const HIDDEN_TEXT = 'Teksten i delen utan namn';

type Params = Record<string, unknown>;

/**
 * A piece without a `library` key, titled with the hidden text.
 * @param params - What the piece holds.
 * @returns The piece.
 */
export const namelessPiece = (params: Params): Params => ({
  params,
  subContentId: randomUUID(),
  metadata: { title: `${HIDDEN_TEXT}: tittel`, license: 'U', contentType: 'Text' },
});

/**
 * The parameters of a «Tekst» (text) piece that shows the hidden text.
 * @returns The parameters.
 */
export const hiddenTextParams = (): Params => ({ text: `<p>${HIDDEN_TEXT}</p>` });

/**
 * A page of an «Interaktiv bok» that holds a text piece with the hidden text and has no `library` key itself.
 * @returns The page.
 */
export const hiddenBookPage = (): Params =>
  namelessPiece({
    content: [
      { content: { library: 'H5P.AdvancedText 1.1', params: hiddenTextParams() }, useSeparator: 'auto' },
    ],
  });

/**
 * The stored parameters of an activity.
 * @param server - The running server.
 * @param id - The activity.
 * @returns The row's `params` column as it is.
 */
export async function storedParams(server: RealTypesServer, id: string): Promise<Params> {
  return (await server.tb.db.h5PContent.findUniqueOrThrow({ where: { id } })).params as Params;
}

/**
 * Writes another list into the row of a type's imported example, past every check of a save.
 * @param server - The running server.
 * @param type - The main library's name, e.g. `H5P.Column`.
 * @param list - The key of the list in the parameters.
 * @param change - Gives the new list from the example's.
 * @returns The activity's ID.
 */
export async function storeWithList(
  server: RealTypesServer,
  type: string,
  list: string,
  change: (items: Params[]) => Params[],
): Promise<string> {
  const id = server.ids.get(type) ?? '';
  const params = await storedParams(server, id);
  const changed = { ...params, [list]: change(params[list] as Params[]) };
  await server.tb.db.h5PContent.update({ where: { id }, data: { params: changed as never } });
  return id;
}

/**
 * Everything the form in H5P's editor frame holds: its markup, the text in rich-text fields among it, and the value
 * of every control.
 * @param editor - H5P's editor frame, once built.
 * @returns One text.
 */
export const formContents = (editor: Frame): Promise<string> =>
  editor.evaluate(() =>
    [
      document.body.innerHTML,
      ...[...document.querySelectorAll('input, textarea, select')].map((c) => (c as HTMLInputElement).value),
    ].join('\n'),
  );
