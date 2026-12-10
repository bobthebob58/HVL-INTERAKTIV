/**
 * excludedEditorChoices — takes the seven types HVL does not accept as sub-content (H5P.DragQuestion among them) out
 * of every sub-content choice in the editor, and the sound recorder out of every sound field.
 *
 * Why: free 2-D drag and drop is a serious barrier for keyboard, switch and screen-reader users (D-006), so
 *      it is not offered at the top level and not inside containers either (`H5P-002` (c)). The library stays
 *      installed, because some packages depend on it, but no `library` field may offer it. The same holds for
 *      three types the ten containers offer upstream and HVL has neither adapted nor checked (D-123):
 *      H5P.AudioRecorder records the learner's voice, H5P.TwitterUserFeed loads a third party's content,
 *      and H5P.Questionnaire is a survey with free-text answers. Three more fail HVL's checks
 *      for a piece (D-204): H5P.Timeline (third-party media and no keyboard
 *      stop), H5P.IFrameEmbed (frames another site) and H5P.ImageHotspotQuestion (found with a pointer only). A
 *      sound field's «record audio» tab (`widgetExtensions: ["AudioRecorder"]`) goes too: a teacher uploads a sound
 *      file instead (D-204).
 * Spec: H5P-002
 * Invariants:
 *   - The input semantics are never changed; a filtered copy is returned (Lumi may cache the original).
 *   - Every `library` field at any depth (groups, lists, nested lists) loses the options of the excluded types.
 *   - The other sub-content types the containers offer beside the ten stay: TrueFalse, SingleChoiceSet,
 *     MarkTheWords, Summary, MultiMediaChoice and Dialogcards (D-123), and MemoryGame (D-204).
 *   - Every other widget extension, and every other setting of a field, stays as the library wrote it.
 * Collaborators: ./editorSemanticsHook.ts (the editor's one `alterLibrarySemantics` hook, which
 *   ../H5pEditorFactory.ts hands to Lumi, runs this filter first);
 *   ../../learningDesign/content/installedLibraries.ts (filters the installed semantics the same way);
 *   ./SubContentPolicy.ts enforces the same rule on save, where list items need our own walk (D-039).
 * Tests: apps/server/test/h5p/semantics/excludedEditorChoices.test.ts,
 *   apps/server/test/h5p/semantics/excludedSubContent.test.ts, apps/server/test/h5p/semantics/recorderHidden.test.ts
 */
import type { ILibraryName } from '@lumieducation/h5p-server';
import type { ISemanticsEntry } from '@lumieducation/h5p-server/build/src/types.js';

/** Machine names that no `library` field may offer (D-006, D-123, D-204). */
export const EXCLUDED_SUB_CONTENT: ReadonlySet<string> = new Set([
  'H5P.DragQuestion',
  'H5P.AudioRecorder',
  'H5P.TwitterUserFeed',
  'H5P.Questionnaire',
  'H5P.Timeline',
  'H5P.IFrameEmbed',
  'H5P.ImageHotspotQuestion',
]);

/** The editor widget extension that records sound in a sound field (`H5PEditor.AudioRecorder`, D-204). */
const RECORDER_EXTENSION = 'AudioRecorder';

/**
 * The machine name of one `library` option, which H5P writes as `"H5P.Name 1.2"` (or rarely `{ name }`).
 * @param option - One entry of a library field's `options`.
 * @returns The machine name, or undefined when the option has no recognisable name.
 */
export function optionMachineName(option: unknown): string | undefined {
  const name = typeof option === 'string' ? option : (option as { name?: unknown } | null)?.name;
  return typeof name === 'string' ? name.trim().split(/\s+/)[0] : undefined;
}

function filterEntry(entry: ISemanticsEntry): ISemanticsEntry {
  const copy: ISemanticsEntry & { widgetExtensions?: unknown } = { ...entry };
  // UPSTREAM: https://github.com/h5p/h5p-editor-php-library/blob/ab2daa18bd61b19e7f8729e22eec88f3b637a868/scripts/h5peditor-av.js
  // adds a tab per name in `widgetExtensions`; Lumi's type does not name the key.
  const extensions = (entry as { widgetExtensions?: unknown }).widgetExtensions;
  if (Array.isArray(extensions)) {
    const kept = extensions.filter((name) => name !== RECORDER_EXTENSION);
    if (kept.length > 0) copy.widgetExtensions = kept;
    else delete copy.widgetExtensions;
  }
  if (entry.type === 'library' && Array.isArray(entry.options)) {
    copy.options = entry.options.filter(
      (option) => !EXCLUDED_SUB_CONTENT.has(optionMachineName(option) ?? ''),
    );
  }
  if (entry.fields) copy.fields = entry.fields.map(filterEntry);
  if (entry.field) copy.field = filterEntry(entry.field);
  return copy;
}

/**
 * The `alterLibrarySemantics` hook: removes the excluded types from every library field and the recorder from
 * every sound field.
 * @param _library - The library whose semantics these are (every library is treated the same).
 * @param semantics - Lumi's semantics for that library.
 * @returns A copy without any excluded sub-content option or recorder tab.
 */
export function removeExcludedChoices(
  _library: ILibraryName,
  semantics: ISemanticsEntry[],
): ISemanticsEntry[] {
  return semantics.map(filterEntry);
}
