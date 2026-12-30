/**
 * ContentDuplicator — makes a copy of an activity: «Lag ein kopi» (Make a copy; PROD-007, D-092) and the editor's
 * «Lagre som ny versjon» (Save as a new version; D-093), which saves edited parameters as a copy and leaves the
 * original untouched.
 *
 * Why: a duplicate must copy the parameters, the H5P metadata and every file, keep the link to the source and its
 *      author, and never copy learner data. Lumi copies files only through its paste-source form and fails quietly
 *      (D-092), so this class decides the permission first, prepares the paths, saves through the editor, copies what
 *      Lumi will not, checks the stored result and removes anything half-made.
 * Spec: PROD-007, PROD-013, DATA-007, NFR-006
 * Invariants:
 *   - `duplicateRules` is decided before anything is read: unknown or invisible is 404 `hvl:activity-unavailable`
 *     (D-066), visible but not copyable is 403 `hvl:duplicate-not-allowed`. An allowed copy then counts against the
 *     person's copy limit (`editor.copyLimit`, ./CopyRateLimit.ts): past it, 429 `hvl:rate-limited` (D-092).
 *   - The copy is saved through `HvlH5PEditor.saveOrUpdateContent` as a new activity of the source's main library,
 *     with the source's h5p.json (its `defaultLanguage` and `language` included), so every editor check runs; the
 *     editor's saved-file-path guard admits the paths because the same rule allowed them. «Lagre som ny versjon» may
 *     name the editor's minor version of that library instead (./copyLibraryChoice.ts; D-093).
 *   - A failure leaves no copy: the editor's save removes a copy it could not store (../../h5p/wholeSave.ts); one
 *     that was stored, or that the save could not remove, is removed here with its files. The answer is 500
 *     `hvl:duplicate-failed`, with one word for the log that says why (NFR-006); a refusal (4xx) of a save that left
 *     no copy is passed on.
 *   - The copy is a private draft owned by the person; learner data, placements, acknowledgements, co-authors, the
 *     bank listing and the published status never travel (./copyRecords.ts).
 *   - Only «Lagre som ny versjon» also finds a file that a save has removed from the source in the last 24 hours,
 *     because its open form may still name it (../../h5p/storage/removedFiles.ts); «Lag ein kopi» does not.
 *   - «Lagre som ny versjon» takes a file from the source when the form names it as an upload that is over. When a
 *     file is gone everywhere it is refused before anything is stored: 409 `hvl:copy-files-gone` (./copyFormFiles.ts).
 * Collaborators: ./duplicateRules.ts, ./copyFormFiles.ts, ./copySource.ts, ./copyLibraryChoice.ts,
 *   ./pasteSourceRewrite.ts, ./ownFileCopies.ts, ./copyVerification.ts, ./copyRecords.ts, ../../h5p/HvlH5PEditor.ts,
 *   ../../h5p/storage/contentCreations.ts, ../../h5p/faultReason.ts, ../../http/learningDesignErrors.ts,
 *   ../../http/h5pErrorResponse.ts (what counts as a refusal); called by ../http/collaborationRoutes.ts and
 *   ../../http/routes/contentRoutes.ts.
 * Tests: apps/server/test/learningDesign/collaboration/ContentDuplicator*.int.test.ts, and in the same folder
 *   duplicateChangedFile.int.test.ts, copyLibraryChoice.int.test.ts, copyOfRemovedFile.int.test.ts,
 *   copyOfEndedUpload.int.test.ts and copyOfLostFile.int.test.ts
 */
import { ContentFileScanner, type ContentParameters, type IContentMetadata } from '@lumieducation/h5p-server';
import { reasonOf } from '../../h5p/faultReason.js';
import type { HvlH5PEditor } from '../../h5p/HvlH5PEditor.js';
import { asAccountUser, type HvlH5pActor, type HvlH5pUser } from '../../h5p/HvlH5pUser.js';
import type { ContentAccessRepository } from '../../h5p/permissions/ContentAccessRepository.js';
import { trackContentCreations } from '../../h5p/storage/contentCreations.js';
import { withRemovedFiles } from '../../h5p/storage/removedFiles.js';
import { authError } from '../../http/authErrors.js';
import { isRefusal } from '../../http/h5pErrorResponse.js';
import { learningDesignError } from '../../http/learningDesignErrors.js';
import type { Database } from '../../infra/prismaClient.js';
import { copyFormFiles } from './copyFormFiles.js';
import { chooseCopyLibrary } from './copyLibraryChoice.js';
import { readCopySource, withSourceLanguages, type CopySourceActivity } from './copySource.js';
import { copyLimitedError } from './CopyRateLimit.js';
import { findCopyDefect } from './copyVerification.js';
import { recordCopy, type CopyKind } from './copyRecords.js';
import { decideDuplicate, type DuplicateRoute } from './duplicateRules.js';
import { copyOwnFiles } from './ownFileCopies.js';
import { planCopy } from './pasteSourceRewrite.js';

/** What the duplicator works with; all of them are the server's single instances. */
export interface ContentDuplicatorDeps {
  readonly db: Database;
  /** The editor every save goes through (createH5pRuntime's `editor`). */
  readonly editor: HvlH5PEditor;
  /** The activity facts the permission system reads. */
  readonly access: ContentAccessRepository;
}

/** A made copy. */
export interface DuplicateResult {
  /** The new activity, a private draft owned by the person. */
  readonly contentId: string;
  /** `edit` when the person may Edit the source (rationale and course code were copied), else `bank`. */
  readonly via: DuplicateRoute;
}

interface Admitted {
  readonly user: HvlH5pUser;
  readonly actorUserId: string;
  readonly sourceId: string;
  readonly sourceAuthorUserId: string;
  readonly via: DuplicateRoute;
}

/** What the copy is saved with, chosen from the stored source; `editorLibrary` is the editor's, if it sent one. */
type CopyContent = (source: CopySourceActivity) => {
  readonly params: ContentParameters;
  readonly metadata: IContentMetadata;
  readonly editorLibrary?: string;
};

/** Makes duplicates and editor copies of activities. */
export class ContentDuplicator {
  private readonly scanner: ContentFileScanner;

  /**
   * @param deps - Database, editor and activity facts.
   */
  constructor(private readonly deps: ContentDuplicatorDeps) {
    this.scanner = new ContentFileScanner(deps.editor.libraryManager);
  }

  /**
   * Copies an activity as it is stored («Lag ein kopi»).
   * @param sourceId - The activity to copy (untrusted: from the request).
   * @param actor - The person copying; the copy is theirs.
   * @returns The new activity and the route that allowed it.
   * @throws HttpError 404 `hvl:activity-unavailable`, 403 `hvl:duplicate-not-allowed`, 500 `hvl:duplicate-failed`;
   *   an editor refusal (4xx) that left nothing behind.
   * @spec PROD-007
   */
  async duplicate(sourceId: string, actor: HvlH5pActor): Promise<DuplicateResult> {
    return this.copy(await this.admit(sourceId, actor), 'duplicate', (source) => source);
  }

  /**
   * Saves an editor's parameters as a copy of the activity they were edited from («Lagre som ny versjon», D-093).
   * @param sourceId - The activity being edited (untrusted).
   * @param params - The edited parameters; `#tmp` uploads are saved with the copy.
   * @param metadata - The edited H5P metadata; a missing `defaultLanguage` or `language` is taken from the source.
   * @param actor - The person saving; the copy is theirs.
   * @param library - The editor's main library (`H5P.Name major.minor`); used when it is an installed minor version
   *   of the source's library, else the source's own version is kept.
   * @returns The new activity and the route that allowed it; the source is not changed.
   * @throws as {@link ContentDuplicator.duplicate}; FilesGoneError (409) when a file the form names is gone.
   * @example
   * // The copy route's body is `{ params, metadata }`, as H5P's editor gives them (`JSON.parse(content.params)`).
   * const { contentId } = await duplicator.saveAsCopy(id, req.body.params, req.body.metadata, actor);
   * @spec PROD-007
   */
  async saveAsCopy(
    sourceId: string,
    params: ContentParameters,
    metadata: IContentMetadata,
    actor: HvlH5pActor,
    library?: string,
  ): Promise<DuplicateResult> {
    const admitted = await this.admit(sourceId, actor);
    const contentOf: CopyContent = (source) => ({
      params,
      metadata: withSourceLanguages(metadata, source.metadata),
      ...(library === undefined ? {} : { editorLibrary: library }),
    });
    return withRemovedFiles(() => this.copy(admitted, 'save-as-copy', contentOf));
  }

  private async admit(sourceId: string, actor: HvlH5pActor): Promise<Admitted> {
    const user = asAccountUser(actor);
    const facts = await this.deps.access.factsFor(sourceId);
    const decision = decideDuplicate(user, facts);
    // SECURITY: one answer for unknown and invisible activities, so a refusal reveals nothing (D-066).
    if (!facts || decision.kind === 'unavailable') throw authError('hvl:activity-unavailable');
    if (decision.kind === 'refused') throw learningDesignError('hvl:duplicate-not-allowed');
    // SECURITY: every copy streams all the source's files; one person may start only so many (D-092).
    const limit = await this.deps.editor.copyLimit.take(actor.accountId);
    if (!limit.allowed) throw copyLimitedError(limit.retryAfterSeconds);
    const ids = { actorUserId: actor.accountId, sourceAuthorUserId: facts.ownerUserId };
    return { user, ...ids, sourceId: facts.contentId, via: decision.via };
  }

  private async copy(admitted: Admitted, kind: CopyKind, contentOf: CopyContent): Promise<DuplicateResult> {
    const { editor, db } = this.deps;
    const { user, sourceId, via } = admitted;
    const tools = { manager: editor.contentManager, scanner: this.scanner };
    const created: string[] = [];
    try {
      const source = await readCopySource(editor.contentManager, sourceId, user);
      const { params, metadata, editorLibrary } = contentOf(source);
      const { library, ubername } = await chooseCopyLibrary(source, editorLibrary, editor.libraryManager);
      const form = { params, library, sourceId, sourceFiles: source.files };
      const found =
        kind === 'duplicate'
          ? params
          : await copyFormFiles({ ...this.deps, scanner: this.scanner }, form, user);
      const plan = await planCopy(this.scanner, { ...form, params: found });
      const copyId = await trackContentCreations(created, () =>
        editor.saveOrUpdateContent(undefined, plan.params, metadata, ubername, user),
      );
      await copyOwnFiles(tools, { sourceId, copyId, library, names: plan.ownCopies, user });
      const defect = await findCopyDefect(tools, { copyId, library, user }, plan);
      if (defect) throw Object.assign(new Error('the saved copy is incomplete'), { code: defect });
      await recordCopy(db, { ...admitted, copyId, kind });
      return { contentId: copyId, via };
    } catch (error) {
      await this.discard(created);
      if (created.length === 0 && isRefusal(error)) throw error;
      const why = { cause: error, reason: reasonOf(error) };
      throw Object.assign(learningDesignError('hvl:duplicate-failed'), why);
    }
  }

  private async discard(created: readonly string[]): Promise<void> {
    for (const id of created) {
      // WHY: cleanup must not depend on the person's permissions, and its own failure must not hide the cause.
      await this.deps.editor.contentStorage.deleteContent(id).catch(() => undefined);
    }
  }
}
