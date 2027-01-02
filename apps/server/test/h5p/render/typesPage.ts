/**
 * typesPage — the editor page's script that follows H5P's requests for content types
 * (src/h5p/render/client/editorTypeRequests.js) with the real questions about the session, and a stand-in for H5P's frame.
 *
 * Why: what happens to a refused content type depends on the order of H5P's requests, the session's answers and the save,
 *      which a test can only set when it gives each of them itself.
 * Spec: AUTH-003, H5P-007, UD-006
 * Invariants:
 *   - The stand-in keeps H5P's marks as H5P does: 0 for a type that is asked for, taken away by nobody when it fails.
 *   - A newer version of the activity's type is installed only when the test says so (`upgrade`).
 *   - `sent` holds what the script sends through H5P's own jQuery; the session's questions are in `urls()`.
 * Collaborators: ./sessionPage.ts (the session), ./clientScripts.ts.
 * Tests: used by ./editorTypeRequestsScript.test.ts and ./editorUpgradeScripts.test.ts
 */
import { openPage, refused, type Answer } from './sessionPage.js';

/** The content type H5P asks for. */
export const NAME = 'H5P.Blanks 1.14';
/** The session's answer when nobody is signed in. */
export const SIGNED_OUT = refused('hvl:unauthenticated');
/** The session's answer when somebody else is signed in. */
export const SOMEBODY_ELSE = { status: 200, body: { samePerson: false, csrfToken: 'other' } };

/** jQuery's settings of a request. */
interface Request {
  readonly url: string;
  readonly data?: string;
  readonly success?: () => unknown;
}
type Heard = (event: unknown, answer: { status: number; responseJSON: object }, request: Request) => void;
interface Types {
  sendAgain(): boolean;
  watch(frame: object): void;
  getContent(onContent: (content: string) => void, onFailed: (refusal: object) => void): void;
}
interface TypeScript {
  hvliFollowTypes(getEditor: () => object, config: object, onRefused: (refusal?: object) => void): Types;
}

/** The page with H5P's frame; `answers` go to its questions about the session, in order. */
export const openTypes = (answers: Answer[], over: object = {}) => {
  const sent: Request[] = [];
  const told: (object | string)[] = [];
  const ends: (string | object)[] = [];
  let heard: Heard = () => undefined;
  let onScript: (event: object) => void = () => undefined;
  let callbacks: [(content: string) => void, () => void] = [() => undefined, () => undefined];
  const $ = Object.assign(() => ({ on: (_name: string, listener: Heard) => void (heard = listener) }), {
    ajax: (request: Request) => void sent.push(request),
  });
  /** The newer version that is installed, if any, and the activity's own type. */
  const activity = { upgrade: undefined as object | undefined, library: 'H5P.Column 1.18' };
  const libraries = [{ uberName: NAME }];
  const ContentType = Object.assign(class {}, {
    getPossibleUpgrade: (_type: object, list: object) => (list === libraries ? activity.upgrade : undefined),
  });
  const ns = {
    $,
    ContentType,
    loadLibrary: () => undefined,
    Library: class {},
    LibrarySelector: class {},
    libraryCache: {} as Record<string, unknown>,
    loadJs: (src: string, done: (error?: object) => void) => void scripts.push({ src, done }),
    LibraryListCache: { librariesComingIn: {} as Record<string, unknown> },
  };
  const editor = {
    selector: { libraries: { libraries } },
    getLibrary: () => activity.library,
    getContent: (...given: typeof callbacks) => void (callbacks = given),
  };
  const page = openPage(answers, over, () => void types.sendAgain());
  const { hvliFollowTypes } = page.run as unknown as TypeScript;
  const scripts: { readonly src: string; readonly done: (error?: object) => void }[] = [];
  const types = hvliFollowTypes(
    () => editor,
    page.config,
    (refusal) => void told.push(refusal ? { ...refusal } : 'fetched again'),
  );
  const frame = {
    H5PEditor: ns,
    H5PIntegration: { libraryUrl: '/h5p/core/js', pluginCacheBuster: '?v=1' },
    document: {},
    addEventListener: (_name: string, listener: typeof onScript) => void (onScript = listener),
  };
  types.watch(frame);
  const settle = () => new Promise((resolve) => setImmediate(resolve));
  return {
    ...page,
    types,
    ns,
    sent,
    told,
    ends,
    settle,
    scripts,
    activity,
    /** H5P asks for the content type, as `loadLibrary` does. */
    h5pAsks: (): Required<Omit<Request, 'data'>> => {
      ns.libraryCache[NAME] = 0;
      const type = 'machineName=H5P.Blanks&majorVersion=1&minorVersion=14';
      return { url: `/h5p/ajax?csrf=old&action=libraries&${type}&language=nn`, success: () => 'H5P' };
    },
    /** A request of H5P's fails with this status. */
    fails: async (request: Request, status: number, errorCode = 'hvl:csrf-invalid') => {
      heard({}, { status, responseJSON: { errorCode } }, request);
      await settle();
    },
    /** What H5P was last given to answer a save with. */
    callbacks: () => callbacks,
    scriptFails: (tagName: string) => onScript({ target: { tagName } }),
    save: () =>
      types.getContent(
        (content) => void ends.push(content),
        (refusal) => void ends.push({ ...refusal }),
      ),
    h5pHandsOver: (content: string) => callbacks[0](content),
    h5pGivesUp: () => callbacks[1](),
  };
};
