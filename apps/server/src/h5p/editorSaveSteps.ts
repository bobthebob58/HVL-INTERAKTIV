/**
 * editorSaveSteps — HVL's steps around Lumi's write in every editor save, in their fixed order: what runs before
 * Lumi writes anything, and what runs right after.
 *
 * Why: HvlH5PEditor overrides Lumi's save to add HVL's rules (./HvlH5PEditor.ts). Keeping the steps in one
 *      module keeps the editor small and the order in one place.
 * Spec: H5P-002, H5P-006, SEC-008, PROD-007, PROD-013
 * Invariants:
 *   - Before Lumi's write, in this order: permission and main library (./saveAdmission.ts) → sub-content policy, which
 *     ends by fitting the parameters to their semantics (D-039, D-123) → saved-file-path guard (D-092), which starts by
 *     leaving only the innermost activity in the path of a paste of a paste (D-248) → the limit for one activity's files
 *     (D-139), which counts a file once under either name → the activity's own files written as their own names
 *     (./ownFileNames.ts) → learner-state check (D-093), which sees them under the names the stored version has for them.
 *     A refusal here changes neither the stored parameters, nor the files, nor the state.
 *   - An unconfirmed structural edit is asked about once more inside `write`, just before the parameters are written; a
 *     refusal then removes the files that were copied.
 *   - Lumi's write runs through `write`, which stores the activity with all its files or changes nothing
 *     (./wholeSave.ts, D-230): an existing activity's parameters are written once, after its files.
 *   - A structural edit's learner-state reset (state rows deleted, version raised) commits in the same transaction as
 *     that one write (./storage/learnerStateResetWrite.ts), so a save that fails keeps the old structure with the old
 *     state. A save that changes an answer key keeps the state, and its version raise commits with that write too
 *     (./storage/contentVersionRaiseWrite.ts, D-137).
 *   - The form may name a file that another save has removed, so the limit and the write also see the files removed in
 *     the last 24 hours (./storage/removedFiles.ts). The write itself marks the files the new version does not name
 *     (./storage/fileMarks.ts).
 *   - After Lumi's write, the request is told which places of the form have no file (./lostFiles.ts), and an existing
 *     activity's removed files are deleted when their time is over or they are past their limit. The save is stored by
 *     then: a look or a clean-up that fails is reported to its own callback and never turns the stored save into an
 *     error answer (D-139).
 * Collaborators: ./HvlH5PEditor.ts, ./wholeSave.ts, ./saveAdmission.ts, ./saveLease.ts, ./lostFiles.ts,
 *   ./semantics/SubContentPolicy.ts, ./savedFilePathGuard.ts, ./ownFileNames.ts, ./activityFileBudget.ts,
 *   ../learningDesign/safeEditing/LearnerStateGate.ts.
 * Tests: apps/server/test/h5p/HvlH5PEditor.test.ts, apps/server/test/h5p/savedFilePathGuard.int.test.ts,
 *   apps/server/test/learningDesign/safeEditing/safeEditing.int.test.ts,
 *   apps/server/test/learningDesign/safeEditing/safeEditingFailures.int.test.ts,
 *   apps/server/test/http/saveWhileLearnersAnswer.int.test.ts, apps/server/test/h5p/HvlH5PEditorFiles.test.ts,
 *   apps/server/test/http/removedFileKept.int.test.ts, apps/server/test/http/removedFilePastedBack.int.test.ts
 */
import type {
  ContentParameters,
  H5PEditor,
  IContentMetadata,
  IPermissionSystem,
  IUser,
  LibraryManager,
} from '@lumieducation/h5p-server';
import {
  LearnerStateGate,
  type LearnerStatePlan,
  type LearnerStateStore,
  type SaveChoice,
} from '../learningDesign/safeEditing/LearnerStateGate.js';
import { ActivityFileBudget, type ActivityFileLimits } from './activityFileBudget.js';
import type { HvlH5pUser } from './HvlH5pUser.js';
import { noteLostFiles } from './lostFiles.js';
import { nameOwnFiles } from './ownFileNames.js';
import { SavedFilePathGuard, type FileReference } from './savedFilePathGuard.js';
import type { ContentAccessRepository } from './permissions/ContentAccessRepository.js';
import { admitSave } from './saveAdmission.js';
import { confirmSaveLease } from './saveLease.js';
import { SubContentPolicy } from './semantics/SubContentPolicy.js';
import type { DeleteRemovedFiles } from './storage/removedFileDeletion.js';
import { withRemovedFiles } from './storage/removedFiles.js';
import { saveAsWhole } from './wholeSave.js';

/** What the save steps read besides Lumi's managers. */
export interface SaveStepPolicy {
  readonly permissionSystem: IPermissionSystem<HvlH5pUser>;
  /** The activity facts the saved-file-path guard decides duplicates on (D-092). */
  readonly contentFacts: ContentAccessRepository;
  /** The learner-state rows a structural save checks and resets (D-093). */
  readonly learnerStates: LearnerStateStore;
  /** Told how many keys and values a save lost or had changed to fit its semantics (D-123), when any. */
  readonly onParamsFitted?: (changed: number) => void;
  /** Told the kind of failure when the clean-up after a stored save fails; the save's answer stays (D-139). */
  readonly onCleanupFailed?: (kind: string) => void;
  /** Told the kind of failure when a stored save could not be looked through for lost files (./lostFiles.ts). */
  readonly onLostFilesUnknown?: (kind: string) => void;
  /** Removes an activity whose first save failed (./storage/newActivityRemoval.ts, D-230). */
  readonly removeNewActivity: (contentId: string) => Promise<void>;
  /** Deletes the removed files an activity keeps no longer; left out by the file storages of the tests. */
  readonly deleteRemovedFiles?: DeleteRemovedFiles | undefined;
  /** The limit for one activity's files; D-139's when left out. */
  readonly fileLimits?: ActivityFileLimits;
}

/** The editor's managers the steps use. */
export type SaveStepManagers = Pick<H5PEditor, 'libraryManager' | 'contentManager' | 'temporaryFileManager'>;

/** One save, as the editor passes it to Lumi. */
export interface EditorSave {
  /** The activity, or undefined for a new one. */
  readonly contentId: string | undefined;
  readonly parameters: ContentParameters;
  readonly metadata: IContentMetadata;
  readonly mainLibraryUbername: string;
  readonly user: IUser;
  /** The author's answer to the save choice dialog (PROD-013). */
  readonly choice?: SaveChoice;
}

/** A save that has passed every check. */
export interface AdmittedSave {
  /** What it does to the learners' state. */
  readonly learnerState: LearnerStatePlan;
  /** The places its parameters name a file in. */
  readonly files: readonly FileReference[];
}

/** HVL's steps of an editor save. */
export class EditorSaveSteps {
  private readonly subContent: SubContentPolicy;
  private readonly savedFilePaths: SavedFilePathGuard;
  private readonly learnerState: LearnerStateGate;
  private readonly fileBudget: ActivityFileBudget;
  private readonly libraryManager: LibraryManager;
  private readonly contentManager: SaveStepManagers['contentManager'];
  private readonly uploads: SaveStepManagers['temporaryFileManager'];

  /**
   * @param editor - The editor's library manager, content manager (stored parameters, permission-checked file
   *   reads) and temporary-file manager (the sizes of uploads).
   * @param policy - Permission system, activity facts and learner-state rows.
   */
  constructor(
    editor: SaveStepManagers,
    private readonly policy: SaveStepPolicy,
  ) {
    const { libraryManager, contentManager } = editor;
    this.contentManager = contentManager;
    this.uploads = editor.temporaryFileManager;
    this.libraryManager = libraryManager;
    this.subContent = new SubContentPolicy(libraryManager);
    this.savedFilePaths = new SavedFilePathGuard(libraryManager, policy.contentFacts);
    this.learnerState = new LearnerStateGate(contentManager, policy.learnerStates);
    this.fileBudget = ActivityFileBudget.onScanner(libraryManager, editor, policy.fileLimits);
  }

  /**
   * Every check before Lumi's write; the parameters and metadata are cleaned in place.
   * @param save - The save.
   * @returns What `write` and `afterWrite` need of the checks.
   * @throws The first refusal: H5pError 403/404 (permission, library, sub-content, paste source), 400 (paths,
   *   nesting, text), 413 (the activity's files), HttpError 409 `hvl:learner-state-reset-needed`.
   */
  async beforeWrite(save: EditorSave): Promise<AdmittedSave> {
    const { contentId, parameters, user } = save;
    const deps = { permissionSystem: this.policy.permissionSystem, libraryManager: this.libraryManager };
    const main = await admitSave(deps, contentId, save.mainLibraryUbername, user);
    const fitted = await this.subContent.enforce(parameters as Record<string, unknown>, save.metadata, main);
    if (fitted > 0) this.policy.onParamsFitted?.(fitted);
    const files = await this.savedFilePaths.enforce(parameters, main, user);
    // WHY: a removed file that comes back counts too. The write counts again (./storage/fileMarks.ts); here a save that
    // is too large is refused before a file is copied.
    await withRemovedFiles(async () => {
      const hasFile = (file: string) => this.contentManager.contentFileExists(contentId as string, file);
      // WHY: an upload that cannot be looked for counts as there; the save itself meets the fault and answers it.
      const hasUpload = (file: string) => this.uploads.fileExists(file, user).catch(() => true);
      // WHY: the limit first, so that a form with too many files is refused before each of them is looked for.
      await this.fileBudget.enforce(contentId, parameters, main, user);
      await nameOwnFiles(files, contentId, hasFile, hasUpload);
    });
    const { mainLibraryUbername: library, choice } = save;
    const learnerState = await this.learnerState.admit(contentId, parameters, library, user, choice);
    return { learnerState, files };
  }

  /**
   * Runs Lumi's write so that it stores all of the activity or nothing (D-230); a structural save's learner-state
   * reset, or an answer-key save's version raise, commits with its one write of the parameters (D-093, D-137).
   * @param admitted - From `beforeWrite`.
   * @param lumiSave - Lumi's save of the parameters and files.
   * @returns What `lumiSave` returned.
   * @throws as `saveAsWhole` (./wholeSave.ts); nothing is changed then.
   */
  write<T>({ learnerState }: AdmittedSave, lumiSave: () => Promise<T>): Promise<T> {
    // WHY: inside `runSave`, whose marks the one write of the parameters claims.
    return this.learnerState.runSave(learnerState, () =>
      withRemovedFiles(() => saveAsWhole(this.policy.removeNewActivity, lumiSave, learnerState.askAgain)),
    );
  }

  /**
   * The steps after Lumi's write; the save is stored by then, so none of them turns it into an error.
   * @param save - The save.
   * @param admitted - From `beforeWrite`.
   * @param savedId - The ID Lumi saved under.
   */
  async afterWrite(save: EditorSave, { files }: AdmittedSave, savedId: string): Promise<void> {
    const listInUse = () => this.contentManager.listContentFiles(savedId, save.user);
    await noteLostFiles(files, save.parameters, listInUse, this.policy.onLostFilesUnknown);
    if (save.contentId === undefined) return;
    try {
      await this.policy.deleteRemovedFiles?.(savedId, new Date(), confirmSaveLease);
    } catch (error) {
      // WHY: the save is stored; a file that could not be tidied away must not make its answer an error (D-139).
      this.policy.onCleanupFailed?.(error instanceof Error ? error.name : 'unknown');
    }
  }
}
