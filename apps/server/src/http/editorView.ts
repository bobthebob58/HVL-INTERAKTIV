/**
 * editorView — the editor page for one person and one activity (or a new one), after the Edit check.
 *
 * Why: the portal (`/h5p/edit/:id`, `/h5p/new`) and Canvas (`/lti/edit`) show the same editor; only the token and
 *      the first scripts differ. Lumi's `H5PEditor.render` checks no permission, so this module checks Edit before
 *      anything is rendered or a file grant is issued (D-069).
 * Spec: H5P-006, H5P-007, PROD-002, AUTH-003
 * Invariants:
 *   - An existing activity is rendered only when the permission system allows Edit for the account view;
 *     otherwise the result is `undefined` and nothing was issued.
 *   - The page carries the actor's own token only (ltik or CSRF), never anyone else's.
 *   - A page with a CSRF token (the portal's) carries a new proof of whose session it is, so that its form can go on
 *     saving after a new login of the same person (D-249); a page with an ltik never does.
 *   - The page's file URLs carry editor grants on the files origin, never the player's, so neither
 *     grant opens a file on the other's path (D-110, D-153).
 * Collaborators: ../h5p/render/editorIntegration.ts, ../h5p/render/editorAssets.ts, ../h5p/render/editorPage.ts, ./routes/editorRoutes.ts,
 *   ../lti/play/ltiEditRoutes.ts, ../auth/session/samePersonProof.ts.
 * Tests: apps/server/test/http/editorRoutes.int.test.ts, apps/server/test/h5p/editorPage.browser.int.test.ts
 */
import { ContentPermission, type IEditorModel } from '@lumieducation/h5p-server';
import { personProof } from '../auth/session/samePersonProof.js';
import { asAccountUser, type HvlH5pActor } from '../h5p/HvlH5pUser.js';
import { outerPageAssets } from '../h5p/render/editorAssets.js';
import { editorIntegration } from '../h5p/render/editorIntegration.js';
import { renderEditorPage } from '../h5p/render/editorPage.js';
import type { H5pRouteDeps } from './h5pRouteDeps.js';

/** What the editor view needs from the H5P runtime. */
export type EditorViewDeps = Pick<
  H5pRouteDeps,
  | 'editor'
  | 'permissions'
  | 'uploadGrants'
  | 'editorFileGrants'
  | 'filesOrigin'
  | 'editorTexts'
  | 'programTexts'
  | 'hasher'
>;

/**
 * Renders the editor page when the actor may edit.
 * @param deps - Editor, permission system, the grants of the editor's files and uploads, the files origin, HVL's
 *   editor texts (D-166) and the identity hasher for the proof.
 * @param actor - The authenticated person.
 * @param contentId - The activity; undefined for a new one.
 * @param firstScripts - Same-origin static scripts that run before H5P's.
 * @returns The HTML, or undefined when the actor may not edit the activity (or it does not exist).
 */
export async function editorView(
  deps: EditorViewDeps,
  actor: HvlH5pActor,
  contentId: string | undefined,
  firstScripts: readonly string[] = [],
): Promise<string | undefined> {
  const user = asAccountUser(actor);
  if (contentId !== undefined) {
    const mayEdit = await deps.permissions.checkForContent(user, ContentPermission.Edit, contentId);
    if (!mayEdit) return undefined;
  }
  const model = (await deps.editor.render(contentId as string, actor.locale, user)) as IEditorModel;
  const integration = editorIntegration(model.integration, {
    contentId,
    ownerId: user.id,
    contentGrants: deps.editorFileGrants,
    uploadGrants: deps.uploadGrants,
    baseUrl: deps.editor.config.baseUrl,
    filesOrigin: deps.filesOrigin,
    now: new Date(),
    editorTexts: actor.locale === 'en' ? undefined : deps.editorTexts[actor.locale],
    programTexts: actor.locale === 'en' ? undefined : deps.programTexts?.[actor.locale],
  });
  const { config } = deps.editor;
  const assets = outerPageAssets(model, `${config.baseUrl}${config.editorLibraryUrl}/`);
  return renderEditorPage(
    {
      integration,
      scripts: assets.scripts,
      styles: assets.styles,
      contentId,
      token: actor.urlToken,
      personProof:
        deps.hasher && actor.urlToken?.name === 'csrf'
          ? personProof(deps.hasher, actor.accountId)
          : undefined,
      firstScripts,
    },
    actor.locale,
  );
}
