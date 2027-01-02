/**
 * unsavedForm — the editor page's rule for unsaved work (src/h5p/render/client/editorUnsaved.js) with a stand-in for H5P's
 * editor, whose values, loading and events the test decides.
 *
 * Why: which of a form's changes are the person's depends on the order of H5P's work and the person's acts, which a real
 *      editor does not let a test choose. Node's events are never `isTrusted`, so the listeners are called directly.
 * Spec: UD-006
 * Invariants:
 *   - A reading of the values writes errors on the fields, as H5P's does.
 *   - No timer runs by itself; `timers` runs those that are set, and `later` moves the clock.
 * Collaborators: ./clientScripts.ts.
 * Tests: used by ./editorUnsavedScript.test.ts, ./editorUnsavedSlowly.test.ts, ./editorUnsavedSigns.test.ts and
 *   ./editorFormValuesScript.test.ts
 */
import { JSDOM } from 'jsdom';
import { runClientScripts } from './clientScripts.js';

interface Unsaved {
  watch(): void;
  sent(): void;
  stored(): void;
  isUnsaved(): boolean;
}
type Listener = (event: { type: string; isTrusted: boolean }) => void;
/** A field for formatted text, as H5P's `H5PEditor.Html` keeps it. */
export interface TextField {
  value?: string;
  ckeditor?: { commands: { get(name: string): { isEnabled: boolean } } };
  validate(): string | false;
}

/**
 * The script with a form whose values the test sets, and a person who acts in it.
 * @param params - H5P's values when the form is ready.
 * @returns The form, what the script says, and what the person, H5P and the time do.
 */
export const openForm = (params: object = { question: 'Kva?' }) => {
  const { document } = new JSDOM(
    '<div class="h5p-errors" id="shown">Feil</div><div class="h5p-errors" id="empty"></div><input class="error"><input id="fine">',
  ).window;
  const waiting: (() => void)[] = [];
  const inForm = new Map<string, Listener>();
  const inPage = new Map<string, (event: object) => void>();
  Object.assign(document, { addEventListener: (name: string, heard: Listener) => inForm.set(name, heard) });
  const values = { params };
  const editor = {
    iframeWindow: {
      H5PEditor: { libraryCache: {}, libraryLoaded: {}, $: { active: 0 }, Html: {} } as {
        libraryCache: object;
        $: { active: number };
        Html: { current?: TextField };
      },
      H5PIntegration: { loadedJs: [] as string[] },
      document,
    },
    selector: { form: { metadataForm: {} } } as { form?: object },
    getLibrary: () => 'H5P.MultiChoice 1.16',
    // As H5P's: a reading writes each field's errors anew.
    getParams: () => {
      document.querySelectorAll('.h5p-errors').forEach((box) => (box.innerHTML = '<p>Må fyllast ut</p>'));
      document.querySelectorAll('input').forEach((field) => field.classList.add('error'));
      return { params: values.params };
    },
  };
  const clock = { now: 0 };
  const script = runClientScripts<{ hvliFollowUnsaved(get: () => object): Unsaved }>(
    ['editorStart.js', 'editorFormValues.js', 'editorUnsaved.js'],
    {
      Date: { now: () => clock.now },
      setTimeout: (run: () => void) => waiting.push(run),
      window: { addEventListener: (name: string, heard: (event: object) => void) => inPage.set(name, heard) },
    },
  );
  const unsaved = script.hvliFollowUnsaved(() => editor);
  unsaved.watch();
  const person = (name: string, isTrusted = true) => inForm.get(name)?.({ type: name, isTrusted });
  const library = editor.iframeWindow.H5PEditor;
  /** H5P fetches a content type for the form, or has it. */
  const fetching = (is: boolean) => {
    library.libraryCache = is ? { 'H5P.Image 1.1': 0 } : {};
    library.$.active = is ? 1 : 0;
  };
  /** The content type's answer came, and its scripts are on their way or never come. */
  const scriptsAwaited = () => {
    library.libraryCache = { 'H5P.Image 1.1': { semantics: [] } };
    library.$.active = 0;
  };
  /** The request for the content type failed; H5P keeps its mark for a type it has asked for. */
  const fetchFailed = () => void (library.$.active = 0);
  const later = (ms: number) => void (clock.now += ms);
  /** Lets the time go until every timer set so far has run. */
  const timers = () => waiting.splice(0).forEach((run) => run());
  const time = { timers, later };
  const types = { fetching, fetchFailed, scriptsAwaited };
  return { document, values, editor, unsaved, person, inPage, ...types, ...time };
};
