/**
 * xapiBridgeEndpoint — a test endpoint at `POST /api/h5p/xapi` on the real-types server that records each batch the
 * player's xAPI bridge sends, and helpers that read the recorded items, read the bridge's facts from a player
 * document and open the player in H5P's iframe mode.
 *
 * Why: the bridge's browser test (LTI-010) proves what arrives at the server from the real player, independently of
 *      the server's own ingestion route (LTI-011); it records every request as received, so duplicates and
 *      missing statements show, with the headers that carry the token and the test person.
 * Spec: LTI-010, H5P-009
 * Invariants:
 *   - The endpoint answers 202 with no body, as LTI-011's route does, and stores nothing but this list.
 *   - The iframe mode changes the player page's content container into H5P's own `<iframe class="h5p-iframe">` and
 *     adds to the page policy the hash of the one constant inline script H5P Core writes into that iframe. No page of
 *     ours embeds this way, so the server's policy allows no inline script (D-140); a page that did would have to
 *     allow that script. Scripts, the integration and every other header stay as the server sent them.
 * Collaborators: ../../support/realTypesPlayer.ts, ../../support/httpTestbed.ts, playwright-core.
 * Tests: ../xapiBridge.browser.int.test.ts; ../realTypes.browser.int.test.ts uses the endpoint alone
 */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import express from 'express';
import type { BrowserContext, Frame } from 'playwright-core';
import { expect } from 'vitest';
import type { TestActor } from '../../support/httpTestbed.js';
import type { RealTypesServer } from '../../support/realTypesPlayer.js';

/** One item of a batch, as the bridge sent it. */
export type SentItem = Record<string, unknown> & { statementId: string; attemptId: string };

/**
 * The cookie that names the test person where the `x-test-actor` header cannot travel. WHY: Playwright adds
 * that header through the debugger, which in Chromium 159 and later does not reach a request sent while the
 * page is left; a cookie goes with it, as a real session does.
 */
export const ACTOR_COOKIE = 'x-test-actor';

/** One request the endpoint received. */
export interface ReceivedBatch {
  /** The `x-test-actor` header, or else the cookie of that name: whose page sent it. */
  readonly actor: string;
  readonly headers: Record<string, string | undefined>;
  /** True when the request's connection had closed before the server read its JSON body; `body` is then undefined. */
  readonly aborted: boolean;
  readonly body: { contentId: string; contentVersion: number; statements: SentItem[] } | undefined;
}

/**
 * Adds the recording endpoint to the server's app.
 * @param server - From `openRealTypesServer`, or any holder of a testbed; it may already be listening.
 * @returns The list the endpoint appends to, in arrival order.
 */
export function recordXapiBatches(server: Pick<RealTypesServer, 'tb'>): ReceivedBatch[] {
  const received: ReceivedBatch[] = [];
  server.tb.app.post('/api/h5p/xapi', express.json({ limit: '64kb' }), (req, res) => {
    const header = (name: string) => (typeof req.headers[name] === 'string' ? req.headers[name] : undefined);
    const cookie = new RegExp(`(?:^|; )${ACTOR_COOKIE}=([^;]+)`).exec(header('cookie') ?? '')?.[1];
    const isJson = /^application\/json\b/i.test(header('content-type') ?? '');
    received.push({
      actor: header('x-test-actor') ?? cookie ?? '',
      headers: {
        authorization: header('authorization'),
        csrf: header('x-csrf-token'),
        contentType: header('content-type'),
      },
      // WHY: body-parser reads no body from a request whose connection has already closed, so `body` is undefined
      // although the browser sent the batch whole (`req.complete` is true, so that flag cannot tell the cases
      // apart). It happens when the server comes to the request late and the page that sent it is gone. The
      // bridge's send on leaving the page carries everything not yet acknowledged, the batch on its way among it,
      // in a `keepalive` request of its own, so the same statements arrive again and the tests count statements,
      // not requests. A request on an open connection without a JSON body, or one that does not say it is JSON, is
      // a sender's fault: it is not marked, and itemsFrom refuses it.
      aborted: req.body === undefined && isJson && (req.destroyed || !req.socket?.readable),
      body: req.body as ReceivedBatch['body'],
    });
    res.status(202).end();
  });
  return received;
}

/**
 * The items one person's pages sent, in arrival order; a request whose connection had closed carries none.
 * @param received - From `recordXapiBatches`.
 * @param actor - The test person.
 * @returns Every item of every batch from that person.
 * @throws Error naming a batch that arrived whole but without a JSON body (a sender's fault, never skipped).
 */
export function itemsFrom(received: readonly ReceivedBatch[], actor: TestActor): SentItem[] {
  const batches = received.filter((batch) => batch.actor === actor.header[1] && !batch.aborted);
  const bodiless = batches.findIndex((batch) => batch.body === undefined);
  if (bodiless >= 0) {
    const contentType = batches[bodiless]?.headers.contentType ?? 'none';
    throw new Error(
      `batch ${bodiless} of ${actor.header[1]} has no JSON body (content type: ${contentType})`,
    );
  }
  return batches.flatMap((batch) => batch.body?.statements ?? []);
}

/**
 * Waits until one person's pages have sent `count` distinct statements (the bridge sends every 2 s).
 * @param received - From `recordXapiBatches`.
 * @param actor - The test person.
 * @param count - How many distinct statement IDs to wait for.
 */
export async function waitForStatements(
  received: readonly ReceivedBatch[],
  actor: TestActor,
  count: number,
): Promise<void> {
  const distinct = () => new Set(itemsFrom(received, actor).map((item) => item.statementId)).size;
  await expect.poll(distinct, { timeout: 15_000, message: `waited for ${count} statements` }).toBe(count);
}

/**
 * Each item as `verb root|sub n`: the verb, whether it is about the activity, and its attempt number.
 * @param items - Sent items.
 * @param contentId - The activity.
 * @returns One line per item.
 */
export const describeItems = (items: readonly SentItem[], contentId: string): string[] =>
  items.map((item) => {
    const verb = String((item.verb as { id: string }).id)
      .split('/')
      .pop();
    const where = (item.object as { id: string }).id === contentId ? 'root' : 'sub';
    return `${verb} ${where} ${item.attemptId.split(':')[1]}`;
  });

/** The CSP source of the inline script H5P Core writes into an iframe it builds (`h5p.js` `getHeadTags`). */
function coreIframeScriptHash(): string {
  const source = readFileSync(resolve(import.meta.dirname, '../../../h5p/core/js/h5p.js'), 'utf8');
  const script = /'<script>([^'<]*)<\/script>'/.exec(source)?.[1];
  if (script === undefined) throw new Error('H5P Core h5p.js writes no inline script into its iframe');
  return `'sha256-${createHash('sha256').update(script, 'utf8').digest('base64')}'`;
}

/**
 * Makes the context's player pages embed the activity in H5P's own iframe instead of our div (D-115's iframe mode).
 * @param context - A browser context whose pages open `/h5p/play/…` directly.
 */
export async function useH5pIframeEmbedding(context: BrowserContext): Promise<void> {
  const hash = coreIframeScriptHash();
  await context.route('**/h5p/play/*', async (route) => {
    const response = await route.fetch();
    const policy = response.headers()['content-security-policy'] ?? '';
    const body = (await response.text()).replace(
      /<div class="h5p-content" data-content-id="([^"]+)"[^>]*><\/div>/,
      '<div class="h5p-iframe-wrapper"><iframe id="h5p-iframe-$1" class="h5p-iframe" data-content-id="$1" ' +
        'src="about:blank" title="Aktivitet" style="width:100%;height:600px;border:0"></iframe></div>',
    );
    // WHY: H5P's iframe starts with Core's one inline script; the server's policy allows none (D-140).
    const headers = {
      ...response.headers(),
      'content-security-policy': policy.replace("script-src 'self'", `script-src 'self' ${hash}`),
    };
    await route.fulfill({ response, body, headers });
  });
}

/**
 * Tells whether every statement ID arrived at most twice, and a second time only as an exact copy: what the
 * `pagehide` flush sends again of a batch still in flight (D-115).
 * @param items - Sent items.
 * @returns True when no statement was sent more than twice or changed between copies.
 */
export function resentAsExactCopies(items: readonly SentItem[]): boolean {
  const copies = new Map<string, string[]>();
  for (const item of items)
    copies.set(item.statementId, [...(copies.get(item.statementId) ?? []), JSON.stringify(item)]);
  return [...copies.values()].every((sent) => sent.length <= 2 && new Set(sent).size === 1);
}

/** The bridge's scripts; the Single Choice Set correction is one of the theme's, which every player page loads. */
const BRIDGE_SCRIPT = /\/theme\/xapi(BranchingChoices|Statements|Batching|Sending|Bridge)\.js/;

/**
 * What a player document says about the bridge: whether it started, its configuration block and scripts (also in
 * `H5PIntegration.core.scripts`, which H5P copies into its iframes) and `reportingIsEnabled`.
 * @param frame - The player document's frame.
 * @returns The facts.
 */
export const bridgeFacts = (frame: Frame) =>
  frame.evaluate((pattern) => {
    const bridge = new RegExp(pattern);
    const w = window as unknown as {
      hvliXapiBridgeStarted?: boolean;
      H5PIntegration: { reportingIsEnabled?: boolean; core: { scripts: string[] } };
    };
    return {
      started: w.hvliXapiBridgeStarted === true,
      config: document.getElementById('hvl-xapi-bridge') !== null,
      scripts: [...document.scripts].filter((s) => bridge.test(s.src)).length,
      coreScripts: w.H5PIntegration.core.scripts.filter((src) => bridge.test(src)).length,
      reporting: w.H5PIntegration.reportingIsEnabled,
    };
  }, BRIDGE_SCRIPT.source);
