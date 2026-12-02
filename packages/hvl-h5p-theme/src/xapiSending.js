/**
 * xapiSending — the xAPI bridge's sender: it queues what the bridge hands it and sends it to the server, one batch at
 * a time on a 2 s tick, and in one `keepalive` request when the page is left or hidden.
 *
 * Why: LTI-010 sends a learner's statements without ever delaying the activity. ./xapiBridge.js decides what to send
 *      and with which IDs (D-115); this script decides when and how, so that the order of results holds (the `latest`
 *      and `mastery` scores of D-104 and D-115 read it) and that a phone which hides and then discards a page does not
 *      lose them (D-177).
 * Spec: LTI-010
 * Invariants:
 *   - One batch in flight at a time, sent on the tick; a batch the server did not take for a passing reason goes back
 *     to the head of the queue, with the server's pause (a 429 with `Retry-After`) or the backoff (./xapiBatching.js).
 *     An answer that settles a batch ends the backoff after failures, whichever request it answers; a pause the
 *     server asked for runs out (D-191).
 *   - On `pagehide`, or a hide (`visibilitychange`; not while the server's own pause lasts), all not acknowledged goes
 *     oldest first in one `keepalive` request within the same limits, as the batch in flight, so newer results wait
 *     for it. While such a flush is on its way, a leave sends it again only with newer results that fit beside it in
 *     the 64 KiB a browser lets all `keepalive` bodies on their way carry together; else it sends nothing. A hidden
 *     page sends on the tick with `keepalive` too. D-102 accepts losing a tail larger than one request.
 *   - `push` queues at most 1 000 entries (a batch put back after a failure can add one batch more); an entry that
 *     alone overflows a batch is never queued.
 *   - SECURITY: the token goes only into a header of a same-origin request to the path the bridge checked: the ltik as
 *     `Authorization: Bearer` in Canvas, the CSRF token as `X-CSRF-Token` in the portal (LTI-003, D-057); never into a
 *     URL, a log or browser storage. The queue lives in page memory only. Never throws into the page.
 * Collaborators: ./xapiBatching.js (loaded before it), ./xapiBridge.js (the only caller; loaded after it),
 *   apps/server/src/h5p/h5pAssets.ts, `POST /api/h5p/xapi`.
 * Tests: packages/hvl-h5p-theme/test/xapiBridgeSending.test.ts, packages/hvl-h5p-theme/test/xapiBridgeRecovery.test.ts,
 *   packages/hvl-h5p-theme/test/xapiBridgeHidden.test.ts, packages/hvl-h5p-theme/test/xapiBridgeKeepalive.test.ts,
 *   apps/server/test/h5p/xapiBridge.browser.int.test.ts,
 *   apps/server/test/h5p/xapiBridgeHidden.browser.int.test.ts
 */
(function hvlXapiSending() {
  'use strict';
  if (window.hvliXapiSending) return;
  var MAX_QUEUE = 1000;

  /**
   * Starts the sender of one page: its timer and its listeners for leaving and hiding the page.
   * @param {{endpoint: string, contentId: string, contentVersion: number, token?: object}} config - The bridge's
   *   checked configuration; `token` is `{name: 'ltik' | 'csrf', value}`.
   * @param {object} batching - `window.hvliXapiBatching`.
   * @returns {{push: function(object): void}} `push` queues an entry made with `batching.sized`.
   */
  function start(config, batching) {
    var queue = [];
    var inFlight = null;
    var flushing = false; // the batch in flight went with `keepalive` (a flush, or a tick of a hidden page)
    var pauseTicks = 0;
    var serverPause = false; // the pause is the server's (`Retry-After`), not the backoff
    var failures = 0;
    var keepaliveBytes = 0; // the bodies of this page's `keepalive` requests still on their way
    var envelope = (items) => ({
      contentId: config.contentId,
      contentVersion: config.contentVersion,
      statements: items,
    });
    var envelopeBytes = batching.sized(envelope([])).bytes;
    var bodyBytes = (entries) => entries.reduce((sum, entry) => sum + entry.bytes + 1, envelopeBytes - 1);
    var room = () => batching.KEEPALIVE_BYTES - keepaliveBytes;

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
      if (!result.retry) {
        // WHY: the server answered, so the wait after failures is over: a flush on hide can be answered while that
        // pause still runs, and new results would then wait up to a minute for nothing (D-191). A pause the server
        // itself asked for (429) is its own to end: it runs out.
        if (!serverPause) pauseTicks = 0;
        return;
      }
      queue = entries.concat(queue);
      serverPause = result.pause !== undefined;
      pauseTicks = serverPause ? result.pause : batching.backoff(failures);
    }

    /** Sends a batch as the batch in flight; its answer settles it, unless a later flush has taken it over. */
    function send(batch, keepalive) {
      var bytes = keepalive ? bodyBytes(batch) : 0;
      inFlight = batch;
      flushing = keepalive;
      keepaliveBytes += bytes;
      post(batch, keepalive).then((result) => {
        keepaliveBytes -= bytes;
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
      if (inFlight || queue.length === 0) return;
      // WHY: a hidden page may be discarded without `pagehide`; a `keepalive` request outlives it (D-177).
      var hidden = document.visibilityState === 'hidden';
      var count = batching.fitting(queue, envelopeBytes, hidden ? room() : undefined);
      if (count > 0) send(queue.splice(0, count), hidden);
    }

    function onLeave(event) {
      var hide = event.type === 'visibilitychange';
      if (hide && (document.visibilityState !== 'hidden' || (serverPause && pauseTicks > 0))) return;
      var pending = (inFlight || []).concat(queue);
      var count = batching.fitting(pending, envelopeBytes, room());
      // WHY: a flush on its way survives the page and holds its share of the budget; a request in its place repeats
      //      it first, so it goes only when newer results fit beside it.
      if (count === 0 || (inFlight && flushing && count <= inFlight.length)) return;
      // WHY: a page shown again or restored from the back-forward cache sends the rest later; one unloading loses it.
      queue = pending.slice(count);
      send(pending.slice(0, count), true);
    }

    window.setInterval(tick, batching.TICK_MS);
    window.addEventListener('pagehide', onLeave);
    document.addEventListener('visibilitychange', onLeave);
    return {
      push: (entry) => {
        // WHY: an entry that alone overflows a batch can never be sent; a full queue means the server is away.
        if (batching.fitting([entry], envelopeBytes) === 1 && queue.length < MAX_QUEUE) queue.push(entry);
      },
    };
  }

  Object.defineProperty(window, 'hvliXapiSending', { value: Object.freeze({ start: start }) });
})();
