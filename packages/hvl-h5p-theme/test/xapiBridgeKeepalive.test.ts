/**
 * Tests that the xAPI bridge keeps its `keepalive` requests within what a browser lets them carry together (jsdom,
 * with its 2-second timer and the server's answers driven by hand): every `keepalive` body still on its way counts
 * against 64 KiB (the Fetch standard), so a flush sent again beside one on its way goes only when newer results fit
 * beside it, a full flush is never sent twice, and an answered flush gives its share back. A batch that was on its way
 * without `keepalive` goes again with it when the page is hidden, and a hidden page sends on the tick with `keepalive`
 * (D-177).
 *
 * Spec: LTI-010
 */
import { describe, expect, it } from 'vitest';
import { CONTENT_ID, openBridgeDocument, statement } from './support/bridgeDocument.js';

const KEEPALIVE_BYTES = 65_536;
const ids = (request: { body: { statements: Record<string, unknown>[] } } | undefined) =>
  (request?.body.statements ?? []).map((i) => String(i.statementId));
/** Answers of nine 100-character gaps (908 characters, under the 1 000 cap) make items of about 2 KB. */
const large = () =>
  statement('answered', {
    object: { id: CONTENT_ID, definition: { interactionType: 'fill-in' } },
    result: { response: Array(9).fill('å'.repeat(100)).join('[,]') },
  });
/** Opens the portal page and queues `count` items of about 2 KB. */
function pageWithLarge(count: number) {
  const page = openBridgeDocument();
  for (let i = 0; i < count; i += 1) page.dispatch(large());
  return page;
}

describe('[LTI-010] the bridge’s keepalive requests', () => {
  it('[LTI-010] a leave while a full flush is on its way sends nothing twice, though more results wait', () => {
    // Arrange: the hide's flush carries about 58 KB; the rest waits behind it
    const page = pageWithLarge(80);
    page.visibility('hidden');
    // Act
    page.pagehide();
    // Assert
    expect(page.requests).toHaveLength(1);
    expect(page.requests[0]?.bytes).toBeGreaterThan(KEEPALIVE_BYTES / 2);
  });

  it('[LTI-010] a flush sent again with newer results fits beside the first in the browser’s 64 KiB', () => {
    // Arrange: a flush of about 20 KB on its way, then 20 newer items
    const page = pageWithLarge(10);
    page.visibility('hidden');
    for (let i = 0; i < 20; i += 1) page.dispatch(large());
    // Act
    page.pagehide();
    // Assert: the flush again first, then as many newer items as fit beside it
    const [flush, again] = page.requests;
    expect(page.requests.map((r) => r.keepalive)).toEqual([true, true]);
    expect(ids(again).slice(0, 10)).toEqual(ids(flush));
    expect(again?.body.statements.length).toBeGreaterThan(10);
    expect((flush?.bytes ?? 0) + (again?.bytes ?? 0)).toBeLessThanOrEqual(KEEPALIVE_BYTES);
  });

  it('[LTI-010] an answered flush gives its share of the 64 KiB back, so the next flush is full again', async () => {
    // Arrange: the hide's flush of about 58 KB is taken
    const page = pageWithLarge(80);
    page.visibility('hidden');
    await page.answer(0, 202);
    // Act
    page.pagehide();
    // Assert: the next items, as many as the first flush carried
    const [flush, next] = page.requests;
    expect(page.requests.map((r) => r.keepalive)).toEqual([true, true]);
    expect(next?.body.statements.length).toBe(flush?.body.statements.length);
    expect(ids(next).filter((id) => ids(flush).includes(id))).toEqual([]);
  });

  it('[LTI-010] a hide while a tick’s batch is on its way sends that batch again with keepalive', () => {
    // Arrange: a plain request, which a discarded page cancels
    const page = openBridgeDocument();
    for (let i = 0; i < 3; i += 1) page.dispatch(statement('answered'));
    page.tick();
    // Act
    page.visibility('hidden');
    // Assert
    expect(page.requests.map((r) => r.keepalive)).toEqual([false, true]);
    expect(ids(page.requests[1])).toEqual(ids(page.requests[0]));
  });

  it('[LTI-010] a hidden page sends on the tick with keepalive once the server’s pause is over', async () => {
    // Arrange: the server answered 429 with Retry-After: 4, a pause of one tick; the hide during it sent nothing
    const page = openBridgeDocument();
    for (let i = 0; i < 2; i += 1) page.dispatch(statement('answered'));
    page.tick();
    await page.answer(0, 429, '4');
    page.visibility('hidden');
    // Act
    page.tick();
    page.tick();
    // Assert
    expect(page.requests.map((r) => r.keepalive)).toEqual([false, true]);
  });
});
