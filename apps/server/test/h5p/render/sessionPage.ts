/**
 * sessionPage — runs the scripts that save after a new login (src/h5p/render/client/editorSession.js with
 * editorSaveRequests.js, and editorTypeChoices.js and editorTypeRequests.js for ./typesPage.ts) without a browser, against
 * a `fetch` that answers as the test says, and records what was sent.
 *
 * Why: what the page asks, takes and sends again (D-249) is a matter of order, which a test can only set when it gives
 *      each answer itself.
 * Spec: AUTH-003, H5P-007, UD-013
 * Invariants:
 *   - A request without an answer left fails the test's request, so a request too many is seen.
 * Collaborators: ./clientScripts.ts.
 * Tests: used by ./editorSessionScript.test.ts and ./typesPage.ts
 */
import { runClientScripts } from './clientScripts.js';

/** An answer to one request. */
export type Answer = { readonly status: number; readonly body?: unknown } | 'no answer';
/** A request the page sent. */
export interface Sent {
  readonly url: string;
  readonly init: {
    readonly method?: string;
    readonly headers: Record<string, string>;
    readonly body?: string;
  };
}
interface Refusal {
  readonly statusText: string;
  readonly signedOut?: boolean;
}
interface Scripts {
  hvliFollowSession(config: object, integration: object, onRenewed: () => void): void;
  hvliLoadContent(contentId: string, config: object): Promise<unknown>;
  hvliSaveContent(
    content: object,
    contentId: string | null,
    config: object,
    answers?: object,
  ): Promise<unknown>;
  hvliSaveAsCopy(content: object, contentId: string, config: object): Promise<unknown>;
}

/** The page's texts, short. */
const TEXTS = { signedOut: 'Ute', someoneElse: 'Andre', accessEnded: 'Canvas' };
/** What H5P's editor hands over. */
export const CONTENT = { library: 'H5P.MultiChoice 1.16', params: '{"params":{},"metadata":{}}' };
/** A refusal with its machine code. */
export const refused = (errorCode: string, status = 401) => ({
  status,
  body: { errorCode, message: 'Tenaren' },
});
/** The refusal of a request whose token is not the session's. */
export const CSRF = refused('hvl:csrf-invalid');
/** The session's answer for the person the page was opened by. */
export const same = (csrfToken: unknown) => ({
  status: 200,
  body: { samePerson: true, csrfToken, personProof: 'p2' },
});
/** A stored save. */
export const STORED = { status: 200, body: { contentId: 'c1' } };

/**
 * The page with its scripts; `answers` go to its requests in order; a promise holds its answer back; `onRenewed` hears of a
 * new token.
 */
export const openPage = (
  answers: (Answer | Promise<Answer>)[],
  over: object = {},
  onRenewed: () => void = () => undefined,
) => {
  const sent: Sent[] = [];
  let shown: () => void = () => undefined;
  let renewed = 0;
  const document = {
    visibilityState: 'visible',
    addEventListener: (_name: string, heard: () => void) => void (shown = heard),
  };
  const fetch = async (url: string, init: Sent['init']) => {
    sent.push({ url, init });
    const answer = await answers.shift();
    if (!answer) throw new Error(`no answer for ${url}`);
    if (answer === 'no answer') throw new TypeError('Failed to fetch');
    return { ok: answer.status < 300, status: answer.status, json: async () => answer.body };
  };
  const run = runClientScripts<Scripts>(
    ['editorSession.js', 'editorSaveRequests.js', 'editorTypeChoices.js', 'editorTypeRequests.js'],
    { fetch, document, URLSearchParams },
  );
  const config = {
    token: { name: 'csrf', value: 'old' },
    personProof: 'p1',
    inCanvas: false,
    messages: { failed: 'Feil', notSaved: TEXTS },
    ...over,
  };
  const integration = {
    ajaxPath: '/h5p/ajax?csrf=old&action=',
    ajax: {
      contentUserData: '/h5p/contentUserData/:contentId/:dataType/:subContentId?csrf=old',
      setFinished: '/h5p/setFinished?csrf=old',
    },
    editor: { ajaxPath: '/h5p/ajax?csrf=old&action=', filesPath: '/h5p/uploads/old' },
  };
  const { ajax, editor } = integration;
  run.hvliFollowSession(config, integration, () => {
    renewed++;
    onRenewed();
  });
  const save = () =>
    run.hvliSaveContent(CONTENT, 'c1', config, { basedOn: 'f1', confirmLearnerStateReset: true });
  const why = (request: Promise<unknown>) =>
    request.then(
      () => 'stored' as const,
      (error: Refusal) => [error.statusText, error.signedOut ?? false] as const,
    );
  /** Shows the tab and lets the answer arrive. */
  const show = async () => {
    shown();
    await new Promise((resolve) => setImmediate(resolve));
  };
  const addresses = () => [integration.ajaxPath, ajax.contentUserData, ajax.setFinished, editor.ajaxPath];
  const urls = () => sent.map(({ url }) => url);
  return {
    run,
    config,
    integration,
    editor,
    document,
    sent,
    save,
    why,
    show,
    addresses,
    urls,
    renewed: () => renewed,
  };
};
