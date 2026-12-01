/**
 * xapiBridge — sends a learner's xAPI statements from the H5P player page to the server in small batches, each with
 * its own statement ID and attempt ID, without ever delaying the activity.
 *
 * Why: LTI-010 captures H5P's statements for the grade bridge (LTI-012) and insight (INS-*). D-102 runs it only for
 *      learners, in the player document that holds `H5PIntegration` and gets the events of Core's iframes too; D-115
 *      fixes how it finds that document, what it sends, the IDs it adds (H5P marks no attempts) and how it batches.
 * Spec: LTI-010, H5P-009
 * Invariants:
 *   - Starts once, while it is evaluated, and only in a document that is not one of Core's iframes (whose
 *     `frameElement` has the class `h5p-iframe`) and that has its configuration (the inert JSON block
 *     `#hvl-xapi-bridge`, rendered only for a learner, D-102, and read only when it is the JSON script in the page's
 *     head, D-140). An event that `H5P.isFramed && H5P.externalEmbed === false` marks as a Core iframe's is ignored.
 *   - It sends the first root `attempted` of the page load, every `answered` and a root `completed`, each queued once
 *     with a `statementId` (`crypto.randomUUID()`) and an `attemptId` `<viewId>:<n>`; `n` goes up right after a root
 *     result whose `score.max` is above 0 (D-115). A Branching Scenario's choices, which H5P keeps and does not
 *     dispatch, are queued the same way; one handed on in the same turn as a root result has that result's `n` (D-154).
 *   - One batch in flight, sent on the 2 s tick; one the server did not take for a passing reason goes back to the head
 *     of the queue, with the server's pause. On `pagehide`, or a hide (a phone may discard a hidden page without
 *     `pagehide`, D-177; not during a pause), all not acknowledged goes oldest first in one `keepalive` request within
 *     the same limits, as the batch in flight, so newer results wait for it (D-102 accepts losing a larger tail).
 *   - SECURITY: the token goes only into a header of a same-origin request to the configured path: the ltik as
 *     `Authorization: Bearer` in Canvas, the CSRF token as `X-CSRF-Token` in the portal (LTI-003, D-057); never into
 *     a URL, a log or browser storage. The queue lives in page memory only.
 *   - PRIVACY: no actor, text or answer beyond D-115's cut leaves the page (DATA-012); the server takes the learner
 *     from the request (D-102). Silent for the learner: no UI, no console output, nothing it does throws into H5P.
 * SPEC-DEVIATION: D-102 — LTI-010's bridge is plain JavaScript in the player document, not inside H5P's iframe
 *   (H5P-009); D-115 — it sends only what the server stores, with its own statement and attempt IDs; D-154 — a
 *   scenario's choices come from the instance, not from the dispatcher.
 * Collaborators: ./xapiStatements.js, ./xapiBatching.js, ./xapiBranchingChoices.js, apps/server/src/h5p/h5pAssets.ts,
 *   apps/server/src/h5p/render/xapiBridgeConfig.ts (the configuration), `POST /api/h5p/xapi`.
 * Tests: packages/hvl-h5p-theme/test/xapiBridge.test.ts, packages/hvl-h5p-theme/test/xapiBridgeSending.test.ts,
 *   packages/hvl-h5p-theme/test/xapiBridgeRecovery.test.ts, packages/hvl-h5p-theme/test/xapiBridgeHidden.test.ts,
 *   packages/hvl-h5p-theme/test/xapiBranchingChoicesBridge.test.ts,
 *   apps/server/test/h5p/xapiBridge.browser.int.test.ts, apps/server/test/h5p/xapiBridgeHidden.browser.int.test.ts
 */
(function hvlXapiBridge() {
  'use strict';
  var MAX_QUEUE = 1000;
  // SECURITY: `[\w-]` segments only: `/\t/host` would parse as `//host`, another origin that would get the token.
  var SAME_ORIGIN_PATH = /^(?:\/[\w-]+)+$/;

  var frame;
  try {
    frame = window.frameElement;
  } catch {
    // WHY: an old browser throws for a cross-origin parent (Canvas); that parent is no Core iframe either.
  }
  // WHY: in a Core iframe the parent's bridge sees every event H5P relays, so a second copy would send it twice.
  if (frame && frame.classList && frame.classList.contains('h5p-iframe')) return;
  if (window.hvliXapiBridgeStarted) return;
  var rules = window.hvliXapiStatements;
  var batching = window.hvliXapiBatching;
  var choices = window.hvliXapiBranchingChoices;
  var h5p = window.H5P;
  var dispatcher = h5p && h5p.externalDispatcher;
  var crypto = window.crypto;
  var config = readConfig();
  if (!config || !rules || !batching || !dispatcher || typeof dispatcher.on !== 'function') return;
  // WHY: randomUUID exists in every secure context, which the player always is in production (HTTPS).
  if (!crypto || typeof crypto.randomUUID !== 'function') return;
  window.hvliXapiBridgeStarted = true;

  var contents = (window.H5PIntegration || {}).contents || {};
  var mainLibrary = (contents['cid-' + config.contentId] || {}).library;
  var viewId = crypto.randomUUID();
  var attempt = 1;
  var ended = 0; // the attempt a root result closed in this turn of the event loop, else 0
  var rootAttemptedSent = false;
  var queue = [];
  var inFlight = null;
  var pauseTicks = 0; // ticks the server's pause or the backoff still lasts
  var failures = 0;
  var envelopeBytes = batching.sized(envelope([])).bytes;

  /** The configuration block, or null when it is missing, not the page's own, unreadable or names anything but a same-origin path. */
  function readConfig() {
    var block = document.getElementById('hvl-xapi-bridge');
    // SECURITY: an ID can be given to any element; only the inert JSON element the page wrote in its head is ours.
    var json = block && block.tagName === 'SCRIPT' && block.type === 'application/json';
    var own = json && block.parentNode === document.head;
    var parsed;
    try {
      parsed = own ? JSON.parse(block.textContent || '') : null;
    } catch {
      return null;
    }
    if (!parsed || typeof parsed.endpoint !== 'string' || !SAME_ORIGIN_PATH.test(parsed.endpoint))
      return null;
    var versioned = Number.isInteger(parsed.contentVersion) && parsed.contentVersion >= 1;
    return typeof parsed.contentId === 'string' && versioned ? parsed : null;
  }

  function envelope(items) {
    return { contentId: config.contentId, contentVersion: config.contentVersion, statements: items };
  }

  /** Whether the bridge sends this statement (D-115); remembers the page load's first root `attempted`. */
  function keep(statement) {
    var verb = rules.verbOf(statement);
    if (verb === 'answered') return true;
    var root = rules.isRoot(statement, config.contentId);
    if (verb === 'completed') return root;
    if (verb !== 'attempted' || !root || rootAttemptedSent) return false;
    rootAttemptedSent = true;
    return true;
  }

  /** Queues a statement once, cut down, with its own ID and an attempt's (the running one's unless given). */
  function enqueue(statement, source, ofAttempt) {
    var item = rules.cut(statement, source);
    item.statementId = crypto.randomUUID();
    item.attemptId = viewId + ':' + (ofAttempt || attempt);
    var entry = batching.sized(item);
    // WHY: an item that alone overflows a batch can never be sent; a full queue means the server is away.
    if (batching.fitting([entry], envelopeBytes) === 1 && queue.length < MAX_QUEUE) queue.push(entry);
  }

  function onXapi(event) {
    try {
      // WHY: H5P marks its own iframes so; their events reach the parent document's bridge, which sends them (D-115).
      if (h5p.isFramed && h5p.externalEmbed === false) return;
      // SPEC-DEVIATION: D-154 — a scenario's choices are in no dispatched statement; the ones it keeps are queued.
      if (choices) choices.watch(this, (kept) => enqueue(kept, undefined, ended));
      var statement = event && event.data && event.data.statement;
      if (!keep(statement)) return;
      enqueue(statement, this);
      if (!rules.isGradable(statement, config.contentId, mainLibrary)) return;
      // WHY: H5P raises a scenario's root result inside the move that ends it, before that move's choice arrives here.
      ended = attempt;
      attempt += 1;
      Promise.resolve().then(() => {
        ended = 0;
      });
    } catch {
      // WHY: a statement the bridge cannot read is not sent; H5P never sees the bridge's errors (LTI-010).
    }
  }

  /** Posts entries; resolves with what ./xapiBatching.js makes of the answer. Never rejects. */
  function post(entries, keepalive) {
    var headers = { 'Content-Type': 'application/json' };
    var token = config.token;
    // SECURITY: the request's own token, in a header of a same-origin request only (LTI-003, D-057, D-102).
    if (token && token.name === 'ltik') headers.Authorization = 'Bearer ' + token.value;
    if (token && token.name === 'csrf') headers['X-CSRF-Token'] = token.value;
    var body = JSON.stringify(envelope(entries.map((entry) => entry.value)));
    var init = { method: 'POST', headers, body, credentials: 'same-origin', keepalive };
    try {
      return window.fetch(config.endpoint, init).then(
        (response) => batching.outcome(response.status, response.headers.get('Retry-After')),
        () => batching.outcome(null, null),
      );
    } catch {
      // WHY: a browser that cannot make the request at all (no fetch) would fail the same way again; drop it.
      return Promise.resolve({ retry: false });
    }
  }

  function settle(entries, result) {
    failures = result.retry ? failures + 1 : 0;
    if (!result.retry) return;
    queue = entries.concat(queue);
    pauseTicks = result.pause !== undefined ? result.pause : batching.backoff(failures);
  }

  /** Sends a batch as the batch in flight; its answer settles it, unless a later flush has taken it over. */
  function send(batch, keepalive) {
    inFlight = batch;
    post(batch, keepalive).then((result) => {
      // WHY: a flush took this batch into its own request; the server stores a statement ID once (D-115).
      if (inFlight !== batch) return;
      inFlight = null;
      settle(batch, result);
    });
  }

  function tick() {
    if (pauseTicks > 0) {
      pauseTicks -= 1;
      return;
    }
    if (!inFlight && queue.length > 0) send(queue.splice(0, batching.fitting(queue, envelopeBytes)), false);
  }

  function onLeave(event) {
    if (event.type === 'visibilitychange' && (document.visibilityState !== 'hidden' || pauseTicks > 0))
      return;
    var pending = (inFlight || []).concat(queue);
    var batch = pending.slice(0, batching.fitting(pending, envelopeBytes));
    // WHY: a page shown again or restored from the back-forward cache sends the rest later; one that unloads loses it.
    queue = pending.slice(batch.length);
    if (batch.length > 0) send(batch, true);
  }

  dispatcher.on('xAPI', onXapi);
  window.setInterval(tick, batching.TICK_MS);
  window.addEventListener('pagehide', onLeave);
  document.addEventListener('visibilitychange', onLeave);
})();
