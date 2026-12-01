/**
 * Tests that the xAPI bridge sends what it holds when the page is hidden (jsdom, with its 2-second timer and the
 * server's answers driven by hand): a phone hides the page when its owner switches app or locks the screen, and may
 * then discard it without `pagehide` (D-177). The hide's flush is the batch in flight, so newer results wait for it;
 * a leave while it is on its way sends it again only with newer results behind it; it keeps the server's pause, but
 * not the bridge's own backoff.
 *
 * Spec: LTI-010
 */
import { describe, expect, it } from 'vitest';
import { openBridgeDocument, statement } from './support/bridgeDocument.js';

const ids = (request: { body: { statements: Record<string, unknown>[] } } | undefined) =>
  (request?.body.statements ?? []).map((i) => String(i.statementId));
/** Opens the portal page and queues `count` root answers. */
function pageWith(count: number) {
  const page = openBridgeDocument();
  for (let i = 0; i < count; i += 1) page.dispatch(statement('answered'));
  return page;
}

describe('[LTI-010] the bridge when the page is hidden', () => {
  it('[LTI-010] sends everything unacknowledged in one keepalive request, oldest first', async () => {
    // Arrange: 10 in flight, 5 more queued
    const page = pageWith(10);
    page.tick();
    for (let i = 0; i < 5; i += 1) page.dispatch(statement('answered'));
    // Act
    page.visibility('hidden');
    await page.answer(0, 503);
    page.tick();
    // Assert: the late answer of the request the hide took over is not retried
    const [regular, flush] = page.requests;
    expect(page.requests).toHaveLength(2);
    expect(flush?.keepalive).toBe(true);
    expect(ids(flush).slice(0, 10)).toEqual(ids(regular));
    expect(flush?.body.statements).toHaveLength(15);
  });

  it('[LTI-010] a page shown again goes on sending on the tick, a failed flush first', async () => {
    // Arrange
    const page = pageWith(3);
    page.visibility('hidden');
    await page.answer(0, 503);
    // Act
    page.visibility('visible');
    page.dispatch(statement('answered'));
    page.tick();
    // Assert
    const [flush, next] = page.requests;
    expect(page.requests).toHaveLength(2);
    expect(next?.keepalive).toBe(false);
    expect(ids(next).slice(0, 3)).toEqual(ids(flush));
    expect(next?.body.statements).toHaveLength(4);
  });

  it('[LTI-010] a pagehide after an answered hide sends nothing twice', async () => {
    // Arrange: the hide's flush went and was taken
    const page = pageWith(4);
    page.visibility('hidden');
    const flushed = page.requests.map((r) => r.keepalive);
    await page.answer(0, 202);
    // Act
    page.pagehide();
    // Assert
    expect(flushed).toEqual([true]);
    expect(page.requests).toHaveLength(1);
    expect(page.requests[0]?.body.statements).toHaveLength(4);
  });

  it('[LTI-010] a pagehide while the hide’s flush is on its way, with nothing behind it, sends nothing twice', () => {
    // Arrange
    const page = pageWith(4);
    page.visibility('hidden');
    // Act: closing the tab before the flush is answered
    page.pagehide();
    // Assert
    expect(page.requests.map((r) => r.keepalive)).toEqual([true]);
  });

  it('[LTI-010] a pagehide with newer results behind an unanswered flush sends them with it, oldest first', () => {
    // Arrange
    const page = pageWith(2);
    page.visibility('hidden');
    page.dispatch(statement('answered'));
    // Act
    page.pagehide();
    // Assert: the flush again, then the newer one, so nothing newer arrives first
    const [flush, again] = page.requests;
    expect(page.requests.map((r) => r.keepalive)).toEqual([true, true]);
    expect(ids(again).slice(0, 2)).toEqual(ids(flush));
    expect(again?.body.statements).toHaveLength(3);
  });

  it('[LTI-010] a hide during the bridge’s own backoff after network errors still sends', async () => {
    // Arrange: two failures in a row, so the backoff pauses a tick; the server asked for nothing
    const page = pageWith(2);
    page.tick();
    await page.answer(0, null);
    page.tick();
    await page.answer(1, null);
    // Act
    page.visibility('hidden');
    // Assert
    expect(page.requests.map((r) => r.keepalive)).toEqual([false, false, true]);
  });

  it('[LTI-010] a page shown again sends nothing newer until the hide’s flush is answered, so results stay in order', async () => {
    // Arrange
    const page = pageWith(3);
    page.visibility('hidden');
    page.visibility('visible');
    page.dispatch(statement('answered'));
    // Act
    page.tick();
    const whileWaiting = page.requests.length;
    await page.answer(0, 202);
    page.tick();
    // Assert
    expect(whileWaiting).toBe(1);
    expect(page.requests.map((r) => r.body.statements.length)).toEqual([3, 1]);
  });

  it('[LTI-010] a failed flush waits as long as Retry-After says before it goes again, oldest first', async () => {
    // Arrange
    const page = pageWith(2);
    page.visibility('hidden');
    await page.answer(0, 429, '60');
    page.visibility('visible');
    // Act: 29 ticks are the 58 s of the pause, the 30th sends
    for (let i = 0; i < 29; i += 1) page.tick();
    const paused = page.requests.length;
    page.tick();
    // Assert
    expect(paused).toBe(1);
    expect(ids(page.requests[1])).toEqual(ids(page.requests[0]));
  });

  it('[LTI-010] a hide while the server asks for a pause sends nothing; pagehide still does', async () => {
    // Arrange: the server answered 429 with Retry-After: 60
    const page = pageWith(2);
    page.tick();
    await page.answer(0, 429, '60');
    // Act
    page.visibility('hidden');
    const afterHide = page.requests.length;
    page.pagehide();
    // Assert
    expect(afterHide).toBe(1);
    expect(page.requests.map((r) => r.keepalive)).toEqual([false, true]);
  });

  it('[LTI-010] sends nothing for a hide with nothing waiting, or for a page that becomes visible', () => {
    // Arrange
    const empty = pageWith(0);
    const waiting = pageWith(2);
    // Act
    empty.visibility('hidden');
    waiting.visibility('visible');
    // Assert
    expect(empty.requests).toHaveLength(0);
    expect(waiting.requests).toHaveLength(0);
  });
});
