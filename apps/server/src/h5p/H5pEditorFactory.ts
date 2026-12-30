/**
 * H5pEditorFactory — builds the one HvlH5PEditor the server uses, with every HVL option set.
 *
 * Why: Lumi's defaults are unsafe or wrong for HVL (allow-everything permissions, an incomplete list of core
 *      scripts, English-only strings, no upload sanitisers). One factory sets them all, so no code path
 *      can build an editor that misses one (H5P-002, H5P-006, H5P-008, SEC-001/002).
 * Spec: H5P-002, H5P-006, H5P-007, H5P-008, H5P-010, SEC-001, SEC-002, SEC-005, SEC-008, SEC-006, NFR-002
 * Invariants:
 *   - `options.permissionSystem` and the editor policy hold the same HvlPermissionSystem instance, and the policy's
 *     activity facts are the ones that permission system reads (the saved-file-path guard, D-092).
 *   - Every URL comes from the HvlUrlGenerator passed in (tokens on H5P's AJAX URLs, H5P-007, D-058).
 *   - The library storage is HVL's language overlay over the language-fallback wrapper (D-111 over D-046);
 *     DragQuestion is removed from every semantics, and the video fields get `H5P-010`'s English guidance.
 *   - F1: `local_id` is at most 15 characters; F3: two core scripts are added (./h5pAssets.ts).
 *   - The file sanitisers run on every uploaded file (editor uploads and package import), straight after Lumi's own
 *     check of its first bytes, which leaves text files to them (./libraries/lumiContentCheck.ts).
 *   - The malware scanners, when configured, scan every uploaded file before it is stored, on the same two paths
 *     (../security/malware/, SEC-006, D-110).
 *   - `render` returns Lumi's model, never Lumi's HTML (its template needs inline script, D-040).
 *   - An activity that needs a library that is not installed is neither opened, saved, copied nor packed: 409
 *     (./libraries/neededLibraries.ts, D-238), or 400 for a save whose own content type is the missing library
 *     (./saveAdmission.ts).
 *   - Every package importer unpacks with the reader of the archive check (./libraries/checkedPackageReading.ts).
 * Collaborators: ./HvlH5PEditor.ts, ./HvlUrlGenerator.ts, ./h5pAssets.ts, ./H5pConfigFactory.ts, ./editorFormReads.ts
 *   (cleans what the editor's form is handed on opening and on import, D-124), ./h5pStorage.ts,
 *   ./semantics/editorSemanticsHook.ts, ./storage/LanguageFallbackLibraryStorage.ts,
 *   ./storage/LanguageOverlayLibraryStorage.ts, ./createH5pRuntime.ts, ./libraries/checkedPackageReading.ts,
 *   ./contentTypeTitles.ts (the content-type list's Nynorsk names, D-168), ./libraries/packageFileRefusals.ts (names
 *   a package's refused content file, D-172), ./wholeSave.ts (a save stores all of an activity or nothing, D-230),
 *   ./libraryFileStreams.ts (listens for the errors of the library file streams the editor answers).
 * Tests: apps/server/test/h5p/H5pFactories.test.ts, apps/server/test/h5p/permissionSystemGuard.test.ts,
 *   apps/server/test/h5p/libraryFileStreams.test.ts
 */
import type {
  IFileMalwareScanner,
  IFileSanitizer,
  IH5PConfig,
  IPermissionSystem,
  ITranslationFunction,
} from '@lumieducation/h5p-server';
import { editorGlobalAssets } from './h5pAssets.js';
import { localIdFor } from './H5pConfigFactory.js';
import type { ActivityFileLimits } from './activityFileBudget.js';
import type { H5pStorage } from './h5pStorage.js';
import { localizeContentTypeTitles } from './contentTypeTitles.js';
import { HvlH5PEditor } from './HvlH5PEditor.js';
import type { HvlH5pUser } from './HvlH5pUser.js';
import type { HvlUrlGenerator } from './HvlUrlGenerator.js';
import type { PersonLimit } from '../learningDesign/collaboration/PersonRateLimit.js';
import type { LearnerStateStore } from '../learningDesign/safeEditing/LearnerStateGate.js';
import { useCheckedPackageReading } from './libraries/checkedPackageReading.js';
import { refuseMissingLibraries } from './libraries/neededLibraries.js';
import { compareRequiredLibrariesByMinor } from './libraries/packageLibraryCheck.js';
import { listenToLibraryFileStreams } from './libraryFileStreams.js';
import { useFittedContentCheck } from './libraries/lumiContentCheck.js';
import { nameRefusedPackageFiles, recordingRefusals } from './libraries/packageFileRefusals.js';
import { useEditorFormParams } from './editorFormReads.js';
import type { LibraryAuditSink } from './libraries/LibraryAuditSink.js';
import { EMPTY_LANGUAGE_OVERLAY, type LanguageOverlay } from './languageOverlay/languageOverlay.js';
import type { ContentAccessRepository } from './permissions/ContentAccessRepository.js';
import { editorSemanticsHook } from './semantics/editorSemanticsHook.js';
import { withLanguageFallback } from './storage/LanguageFallbackLibraryStorage.js';
import { withLanguageOverlay } from './storage/LanguageOverlayLibraryStorage.js';
import { useWholeSaves } from './wholeSave.js';

/** The storages the editor works on (./h5pStorage.ts); the library storage is the plain one, the factory adds the
 *  language fallback. */
export type EditorStorages = Readonly<H5pStorage>;

/** Everything the editor is built from. */
export interface EditorFactoryInputs {
  readonly config: IH5PConfig;
  readonly storages: EditorStorages;
  readonly permissionSystem: IPermissionSystem<HvlH5pUser>;
  readonly audit: LibraryAuditSink;
  /** The activity facts the permission system reads, for the editor's saved-file-path guard (D-092). */
  readonly contentFacts: ContentAccessRepository;
  /** The learner-state rows a structural save checks and resets (D-093). */
  readonly learnerStates: LearnerStateStore;
  /** The per-person copy limit the duplicator counts (D-092). */
  readonly copyLimit: PersonLimit;
  /** Told how many keys and values a save lost or had changed to fit its semantics (D-123); nobody by default. */
  readonly onParamsFitted?: (changed: number) => void;
  /** Told the kind of failure when the clean-up after a stored save fails (D-139); nobody by default. */
  readonly onCleanupFailed?: (kind: string) => void;
  /** Told the kind of failure when a stored save could not be looked through for lost files; nobody by default. */
  readonly onLostFilesUnknown?: (kind: string) => void;
  /** The limit for one activity's files; D-139's when left out (tests pass small ones). */
  readonly fileLimits?: ActivityFileLimits;
  readonly translate: ITranslationFunction;
  readonly fileSanitizers: readonly IFileSanitizer[];
  /** Malware scanners for uploads (none by default; ../security/malware/createMalwareScanners.ts). */
  readonly malwareScanners?: readonly IFileMalwareScanner[];
  /** Builds every URL of the editor page; shared with the player (H5P-007). */
  readonly urlGenerator: HvlUrlGenerator;
  /** HVL's texts for the libraries' nn and nb language files and the video guidance (D-111); none by default. */
  readonly languageOverlay?: LanguageOverlay;
  /** HVL's Nynorsk names of the content types for the editor's content-type list (D-168); none by default. */
  readonly contentTypeNames?: Readonly<Partial<Record<'nn' | 'nb', Readonly<Record<string, string>>>>>;
}

/**
 * Builds the editor.
 * @param inputs - Config, storages, permission system, audit sink, activity facts, learner-state rows, copy limit,
 *   translation, sanitisers, malware scanners, URL generator, language overlay and content-type names.
 * @returns The editor; check it with `assertPermissionSystem` before use.
 */
export function createHvlEditor(inputs: EditorFactoryInputs): HvlH5PEditor {
  const { config, storages, permissionSystem } = inputs;
  // SECURITY: every importer of this process unpacks with the reader of the archive check (SEC-005, D-118).
  useCheckedPackageReading();
  // WHY: Lumi's own check of a file's first bytes looks at a few characters and refuses ordinary text files; ours reads
  // the first 64 KB, and all of a .json (SEC-002).
  useFittedContentCheck();
  const urls = inputs.urlGenerator;
  const overlay = inputs.languageOverlay ?? EMPTY_LANGUAGE_OVERLAY;
  const editor = new HvlH5PEditor(
    [
      storages.keyValueStorage,
      config,
      withLanguageOverlay(withLanguageFallback(storages.libraryStorage), overlay),
      storages.contentStorage,
      storages.temporaryStorage,
      inputs.translate,
      urls,
      {
        // WHY: Lumi types the option as IPermissionSystem<IUser>; ours denies any user it did not issue.
        permissionSystem: permissionSystem as unknown as IPermissionSystem,
        lockProvider: storages.lockProvider,
        // WHY: a refusal is remembered on its way past Lumi, which names no file (D-172).
        fileSanitizers: inputs.fileSanitizers.map(recordingRefusals),
        malwareScanners: [...(inputs.malwareScanners ?? [])],
        customization: {
          alterLibrarySemantics: editorSemanticsHook(overlay.videoGuidance),
          global: editorGlobalAssets(urls),
        },
        // WHY: F1, the new Hub refuses a local_id over 15 characters; read lazily, the UUID may arrive later.
        getLocalIdOverride: () => localIdFor(config.uuid),
        enableHubLocalization: true,
        enableLibraryNameLocalization: true,
      },
      storages.contentUserDataStorage,
    ],
    {
      permissionSystem,
      audit: inputs.audit,
      contentFacts: inputs.contentFacts,
      learnerStates: inputs.learnerStates,
      copyLimit: inputs.copyLimit,
      onParamsFitted: inputs.onParamsFitted,
      onCleanupFailed: inputs.onCleanupFailed,
      onLostFilesUnknown: inputs.onLostFilesUnknown,
      removeNewActivity:
        storages.removeNewActivity ?? ((contentId) => storages.contentStorage.deleteContent(contentId)),
      deleteRemovedFiles: storages.deleteRemovedFiles,
      ...(inputs.fileLimits ? { fileLimits: inputs.fileLimits } : {}),
    },
  );
  // WHY: a library file that fails to open before a route is handed its stream must not end the server.
  listenToLibraryFileStreams(editor);
  // SECURITY: Lumi's editor template needs inline script, which the page policy refuses (D-040, D-070), so the page
  // comes from ./render/editorPage.ts.
  editor.setRenderer((model) => model);
  // SECURITY: what the editor's form is handed, on opening and on import, is cleaned first (D-124).
  useEditorFormParams(editor);
  // WHY: a package is bound to its libraries by major and minor version, in Lumi's own check too (D-195).
  compareRequiredLibrariesByMinor(editor.libraryManager);
  // WHY: Lumi leaves a missing library out of the list a save stores; ours refuses the save (D-238).
  refuseMissingLibraries(editor.libraryManager, { forEditing: true });
  nameRefusedPackageFiles(editor);
  // WHY: Lumi reports a save as done although a file could not be copied; ours stores all of it or nothing (D-230).
  useWholeSaves(editor);
  // WHY: Lumi's content-type list keeps the libraries' English titles; the rest of the editor names them (D-168).
  localizeContentTypeTitles(editor, inputs.contentTypeNames ?? {});
  return editor;
}
