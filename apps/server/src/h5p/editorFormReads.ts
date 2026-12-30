/**
 * editorFormReads — makes the editor hand H5P's editor form only cleaned content: an activity opened for editing,
 * the content of an uploaded package, and that content again when the editor sends it back to be fitted.
 *
 * Why: Lumi's `getContent` returns the stored row as it is and `uploadPackage` the package's content.json as it
 *      is; both go straight into the editor's form in the author's browser (D-124). After an upload the editor
 *      does not use the upload's answer directly: it sends the content back (`ajax?action=filter`) and builds its
 *      form from that answer. Lumi's own answer to that request reads the content before any check of its shape
 *      (a list that is an object ends in a server fault), hands text over with plain quotation marks, and leaves
 *      out a piece its field does not offer without a word, where an upload and an opened activity keep it for
 *      the save to refuse. So the request is answered here, with the cleaning of the other two reads (D-195).
 * Spec: SEC-008, SEC-005, SEC-003, H5P-006
 * Invariants:
 *   - `getContent` resolves to the stored content after `EditorFormParams.clean`; the stored row is not changed.
 *   - `uploadPackage` resolves to the package's metadata and parameters after the same cleaning; a package whose
 *     content cannot be cleaned is refused with the cleaning's 400, after HvlH5PEditor's own checks have passed.
 *   - An upload that only installs libraries has no content and is handed on as it is.
 *   - `fitUploadedContent` answers what an upload of the same content answers: one of the ten types (403), checked
 *     as an upload's content is (./libraries/packageContentCheck.ts: 400 for content that cannot be read as its
 *     type describes, 403 by name for a library or a piece that is not installed; 409 by name when one of those needs
 *     a library that is not, ./libraries/neededLibraries.ts), held to the limits for one activity, then cleaned.
 *     What an upload answered therefore comes back unchanged, and a piece the save refuses is still there. The file
 *     checks of an upload have nothing to read here.
 * Collaborators: ./semantics/editorFormParams.ts, ./libraries/packageContentCheck.ts, ./H5pEditorFactory.ts
 *   (installs it), ./HvlH5PEditor.ts (the upload's checks), ../http/routes/contentRoutes.ts and
 *   ../http/routes/ajaxRoutes.ts (the routes).
 * Tests: apps/server/test/h5p/semantics/editorFormParams.int.test.ts,
 *   apps/server/test/h5p/editorQuotedText.browser.int.test.ts, apps/server/test/h5p/uploadedContentFit.test.ts,
 *   apps/server/test/http/uploadedContentFilter.int.test.ts
 */
import {
  H5pError,
  LibraryName,
  type H5PEditor,
  type IContentMetadata,
  type ILibraryName,
} from '@lumieducation/h5p-server';
import { isAuthorableType } from './HvlTop10ContentTypeFilter.js';
import { assertReadableContent } from './libraries/packageContentCheck.js';
import { assertContentBudget } from './semantics/contentBudget.js';
import { EditorFormParams } from './semantics/editorFormParams.js';
import { assertNestingDepth } from './semantics/nestingDepth.js';

/** The main library of a package's h5p.json: its name, in the version the package depends on. */
function mainLibraryOf(metadata: IContentMetadata): ILibraryName | undefined {
  const main = metadata.preloadedDependencies.find(({ machineName }) => machineName === metadata.mainLibrary);
  // WHY: H5P's PHP platforms write version numbers as text ("1"), which Lumi hands on as it is (D-195).
  return (
    main && {
      machineName: main.machineName,
      majorVersion: Number(main.majorVersion),
      minorVersion: Number(main.minorVersion),
    }
  );
}

/**
 * Puts the cleaning on the editor's two reads for the form.
 * @param editor - The editor; its `getContent` and `uploadPackage` are replaced on this instance.
 * @spec SEC-008
 */
export function useEditorFormParams(editor: H5PEditor): void {
  const form = new EditorFormParams(editor.libraryManager);
  const getContent = editor.getContent.bind(editor);
  editor.getContent = async (contentId, user) => {
    const content = await getContent(contentId, user);
    const main = LibraryName.fromUberName(content.library, { useWhitespace: true });
    await form.clean(content.params.params, content.params.metadata, main);
    return content;
  };
  const uploadPackage = editor.uploadPackage.bind(editor);
  editor.uploadPackage = async (dataOrPath, user, options) => {
    const result = await uploadPackage(dataOrPath, user, options);
    const main = result.metadata ? mainLibraryOf(result.metadata) : undefined;
    if (main) await form.clean(result.parameters, result.metadata, main);
    return result;
  };
}

/** The content H5P's editor sends back after an upload, and what it is answered. */
export interface UploadedContent {
  /** The main library, e.g. `H5P.MultiChoice 1.16`. */
  readonly library: string;
  readonly params: Record<string, unknown>;
  readonly metadata: Record<string, unknown>;
}

/**
 * Fits the content the editor sends back after an upload (`ajax?action=filter`) and cleans it for its form.
 * @param editor - The editor (its installed libraries describe the content).
 * @param sent - The library, parameters and metadata as sent; parameters and metadata are changed in place.
 * @returns The same three, as an upload answers them.
 * @throws H5pError 400 for a library name that cannot be read and for content `EditorFormParams.clean` refuses;
 *   403 `hvl:content-type-not-allowed` for a type outside the ten, and `hvl:package-libraries-not-installed` for
 *   a library or a piece that is not installed; 409 `hvl:activity-libraries-missing` when one of those needs a library
 *   that is not installed.
 * @spec SEC-008
 */
export async function fitUploadedContent(editor: H5PEditor, sent: UploadedContent): Promise<UploadedContent> {
  const main = LibraryName.fromUberName(sent.library, { useWhitespace: true });
  if (!isAuthorableType(main.machineName)) {
    throw new H5pError('hvl:content-type-not-allowed', { library: main.machineName }, 403);
  }
  assertNestingDepth(sent.params);
  assertContentBudget(sent.params);
  // SECURITY: the upload's own check, so content the editor did not get from an upload is read no other way.
  const manifest = {
    mainLibrary: main.machineName,
    mainLibraryVersion: main,
    dependencies: [],
    libraries: [],
  };
  await assertReadableContent({ ...manifest, content: sent.params }, editor.libraryManager);
  await new EditorFormParams(editor.libraryManager).clean(sent.params, sent.metadata, main);
  return { ...sent, library: `${main.machineName} ${main.majorVersion}.${main.minorVersion}` };
}
