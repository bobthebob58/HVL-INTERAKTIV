/**
 * Tests that the xAPI bridge sends what it holds when the page is hidden (jsdom, with its 2-second timer and the
 * server's answers driven by hand): a phone hides the page when its owner switches app or locks the screen, and may
 * then discard it without `pagehide` (D-177).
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

  it('[LTI-010] a pagehide after a hide sends nothing twice', async () => {
    // Arrange
    const page = pageWith(4);
    page.visibility('hidden');
    await page.answer(0, 202);
    // Act
    page.pagehide();
    // Assert
    expect(page.requests).toHaveLength(1);
    expect(page.requests[0]?.body.statements).toHaveLength(4);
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
