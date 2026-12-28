/**
 * editorSaveSteps — HVL's steps around Lumi's write in every editor save, in their fixed order: what runs before
 * Lumi writes anything, and what runs right after.
 *
 * Why: HvlH5PEditor overrides Lumi's save to add HVL's rules (./HvlH5PEditor.ts). The steps share state (the main
 *      library, the files stored before the save, the learner-state plan), and keeping them in one module keeps
 *      the editor small and the order in one place.
 * Spec: H5P-002, H5P-006, SEC-008, PROD-007, PROD-013
 * Invariants:
 *   - Before Lumi's write, in this order: permission and main library (./saveAdmission.ts) → the files the stored
 *     version references → sub-content policy, which ends by fitting the parameters to their semantics (D-039,
 *     D-123) → saved-file-path guard (D-092) → the limit for one activity's files (D-139) → learner-state check
 *     (D-093).
 *     A refusal here changes neither the parameters, nor the files, nor the state.
 *   - An unconfirmed structural edit is asked about once more inside `write`, just before the parameters are written; a
 *     refusal then removes the files that were copied.
 *   - Lumi's write runs through `write`, which stores the activity with all its files or changes nothing
 *     (./wholeSave.ts, D-230): an existing activity's parameters are written once, after its files.
 *   - A structural edit's learner-state reset (state rows deleted, version raised) commits in the same transaction as
 *     that one write (./storage/learnerStateResetWrite.ts), so a save that fails keeps the old structure with the old
 *     state. A save that changes an answer key keeps the state, and its version raise commits with that write too
 *     (./storage/contentVersionRaiseWrite.ts, D-137).
 *   - After Lumi's write, the dropped files are deleted as the author (./contentFileCleanup.ts); a new activity has
 *     none. The save is stored by then: a clean-up that fails is reported to `onCleanupFailed` and never turns the
 *     stored save into an error answer (D-139).
 * Collaborators: ./HvlH5PEditor.ts, ./wholeSave.ts, ./saveAdmission.ts, ./contentFileCleanup.ts,
 *   ./semantics/SubContentPolicy.ts, ./savedFilePathGuard.ts, ./activityFileBudget.ts,
 *   ../learningDesign/safeEditing/LearnerStateGate.ts.
 * Tests: apps/server/test/h5p/HvlH5PEditor.test.ts, apps/server/test/h5p/savedFilePathGuard.int.test.ts,
 *   apps/server/test/learningDesign/safeEditing/safeEditing.int.test.ts,
 *   apps/server/test/learningDesign/safeEditing/safeEditingFailures.int.test.ts,
 *   apps/server/test/http/saveWhileLearnersAnswer.int.test.ts
 */
import type {
  ContentParameters,
  H5PEditor,
  IContentMetadata,
  ILibraryName,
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
import { ContentFileCleanup } from './contentFileCleanup.js';
import type { HvlH5pUser } from './HvlH5pUser.js';
import { SavedFilePathGuard } from './savedFilePathGuard.js';
import type { ContentAccessRepository } from './permissions/ContentAccessRepository.js';
import { admitSave } from './saveAdmission.js';
import { SubContentPolicy } from './semantics/SubContentPolicy.js';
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
  /** Removes an activity whose first save failed (./storage/newActivityRemoval.ts, D-230). */
  readonly removeNewActivity: (contentId: string) => Promise<void>;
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

/** What `beforeWrite` found, for `write` and `afterWrite`. */
export interface CheckedSave {
  readonly main: ILibraryName;
  readonly filesBefore: readonly string[];
  readonly learnerState: LearnerStatePlan;
}

/** HVL's steps of an editor save. */
export class EditorSaveSteps {
  private readonly subContent: SubContentPolicy;
  private readonly savedFilePaths: SavedFilePathGuard;
  private readonly learnerState: LearnerStateGate;
  private readonly files: ContentFileCleanup;
  private readonly fileBudget: ActivityFileBudget;
  private readonly libraryManager: LibraryManager;

  /**
   * @param editor - The editor's library manager, content manager (stored parameters, permission-checked file
   *   reads and deletes) and temporary-file manager (the sizes of uploads).
   * @param policy - Permission system, activity facts and learner-state rows.
   */
  constructor(
    editor: SaveStepManagers,
    private readonly policy: SaveStepPolicy,
  ) {
    const { libraryManager, contentManager } = editor;
    this.libraryManager = libraryManager;
    this.subContent = new SubContentPolicy(libraryManager);
    this.savedFilePaths = new SavedFilePathGuard(libraryManager, policy.contentFacts);
    this.learnerState = new LearnerStateGate(contentManager, policy.learnerStates);
    this.files = new ContentFileCleanup(libraryManager, contentManager);
    this.fileBudget = ActivityFileBudget.onScanner(libraryManager, editor, policy.fileLimits);
  }

  /**
   * Every check before Lumi's write; the parameters and metadata are cleaned in place.
   * @param save - The save.
   * @returns What `write` and `afterWrite` need.
   * @throws The first refusal: H5pError 403/404 (permission, library, sub-content, paste source), 400 (paths,
   *   nesting, text), 413 (the activity's files), HttpError 409 `hvl:learner-state-reset-needed`.
   */
  async beforeWrite(save: EditorSave): Promise<CheckedSave> {
    const { contentId, parameters, user } = save;
    const deps = { permissionSystem: this.policy.permissionSystem, libraryManager: this.libraryManager };
    const main = await admitSave(deps, contentId, save.mainLibraryUbername, user);
    const filesBefore = contentId === undefined ? [] : await this.files.storedFiles(contentId, main, user);
    const fitted = await this.subContent.enforce(parameters as Record<string, unknown>, save.metadata, main);
    if (fitted > 0) this.policy.onParamsFitted?.(fitted);
    await this.savedFilePaths.enforce(parameters, main, user);
    await this.fileBudget.enforce(contentId, parameters, main, user);
    const learnerState = await this.learnerState.admit(
      contentId,
      parameters,
      save.mainLibraryUbername,
      user,
      save.choice,
    );
    return { main, filesBefore, learnerState };
  }

  /**
   * Runs Lumi's write so that it stores all of the activity or nothing (D-230); a structural save's learner-state
   * reset, or an answer-key save's version raise, commits with its one write of the parameters (D-093, D-137).
   * @param checked - From `beforeWrite`.
   * @param lumiSave - Lumi's save of the parameters and files.
   * @returns What `lumiSave` returned.
   * @throws as `saveAsWhole` (./wholeSave.ts); nothing is changed then.
   */
  write<T>(checked: CheckedSave, lumiSave: () => Promise<T>): Promise<T> {
    // WHY: inside `runSave`, whose marks the one write of the parameters claims.
    return this.learnerState.runSave(checked.learnerState, () =>
      saveAsWhole(this.policy.removeNewActivity, lumiSave, checked.learnerState.askAgain),
    );
  }

  /**
   * The steps after Lumi's write.
   * @param save - The save.
   * @param savedId - The ID Lumi saved under.
   * @param checked - From `beforeWrite`.
   */
  async afterWrite(save: EditorSave, savedId: string, checked: CheckedSave): Promise<void> {
    if (save.contentId === undefined) return;
    try {
      const after = await this.files.referencedFiles(save.parameters, checked.main);
      await this.files.deleteDropped(savedId, [...checked.filesBefore], after, save.user);
    } catch (error) {
      // WHY: the save is stored; a file that could not be tidied away must not make its answer an error (D-139).
      this.policy.onCleanupFailed?.(error instanceof Error ? error.name : 'unknown');
    }
  }
}
