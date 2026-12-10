/**
 * Browser tests of what ./canvasFrameFacts.ts reports about the frames of a Canvas page: each frame's place, state,
 * heading and text without an ltik or a JWT, and the mock platform's storage log as subjects only, never keys; and
 * about the browser's own list of pages and frames, which names a frame on another site by host and path. A small
 * local site frames a tool page and the mock Canvas's real storage frame.
 *
 * Spec: NFR-004, DATA-009
 */
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { describeWithBrowser } from './browser.js';
import { browserTargets, canvasFrameFacts } from './canvasFrameFacts.js';
import { launchCookieTestChromium } from './thirdPartyCookies.js';

/** A JWT-shaped value (not a real one), as an ltik is. */
const FAKE_LTIK = ['{"alg":"RS256"}', '{"tid":"frame-facts"}', 'signature']
  .map((part) => Buffer.from(part).toString('base64url'))
  .join('.');
const STORAGE_KEY = 'state-key-never-reported';
/** The mock Canvas's real storage frame; WHY: the module has no type declarations, so its one export is typed here. */
const { platformStorageFramePage } = (await import(
  new URL('../../../../tools/mock-platform/platformStorageFrame.mjs', import.meta.url).href
)) as { platformStorageFramePage: (toolOrigin: string) => string };

/** `/course` frames `/tool/<ltik>?ltik=<ltik>` and `/storage`; the tool page shows the ltik in its heading and text. */
async function startSite(): Promise<{ server: Server; origin: string }> {
  const server = createServer((request, response) => {
    const origin = `http://${request.headers.host ?? ''}`;
    response.setHeader('content-type', 'text/html; charset=utf-8');
    if (request.url?.startsWith('/storage')) return response.end(platformStorageFramePage(origin));
    if (request.url?.startsWith('/tool')) {
      return response.end(
        `<!doctype html><title>tool</title><h1>Feil ltik=${FAKE_LTIK}</h1><p>Token ${FAKE_LTIK} her.</p>`,
      );
    }
    response.end(
      `<!doctype html><title>course</title><main><h1>Veke 49</h1><p id="mock-error">Launch refused</p>` +
        `<iframe id="tool_content" src="/tool/${FAKE_LTIK}?ltik=${FAKE_LTIK}"></iframe>` +
        `<iframe name="post_message_forwarding" src="/storage"></iframe></main>`,
    );
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  return { server, origin: `http://127.0.0.1:${(server.address() as AddressInfo).port}` };
}

describeWithBrowser('[NFR-004] the facts of a Canvas page’s frames', (browser) => {
  let site: { server: Server; origin: string };
  beforeAll(async () => {
    site = await startSite();
  });
  afterAll(() => {
    site?.server.closeAllConnections();
    site?.server.close();
  });

  it('[NFR-004][DATA-009] each frame is named by host, path, state and heading, with no ltik or JWT and no storage key', async () => {
    // Arrange: the course page, its tool frame and its storage frame, which logs one put_data with a key
    const page = await browser().newPage();
    await page.goto(`${site.origin}/course`);
    const storage = page.frame({ name: 'post_message_forwarding' });
    await storage?.waitForFunction(() => 'mockPlatformStorage' in window);
    await page.evaluate((key) => {
      const target = (window.frames as unknown as Record<string, Window>)['post_message_forwarding'];
      target?.postMessage({ subject: 'lti.put_data', key, value: 'v', message_id: '1' }, '*');
    }, STORAGE_KEY);
    await storage?.waitForFunction(
      () =>
        (window as unknown as { mockPlatformStorage: { log: unknown[] } }).mockPlatformStorage.log.length > 0,
    );
    // Act
    const facts = await canvasFrameFacts(page);
    await page.close();
    const reported = JSON.stringify(facts);
    // Assert: three frames, each with its place, state and heading
    const host = new URL(site.origin).host;
    expect(facts.map((frame) => frame.address)).toEqual([
      `${host}/course`,
      `${host}/tool/[redacted JWT]`,
      `${host}/storage`,
    ]);
    expect(facts.map((frame) => frame.readyState)).toEqual(['complete', 'complete', 'complete']);
    expect(facts.map((frame) => frame.visibility)).toEqual(['visible', 'visible', 'visible']);
    expect(facts.map((frame) => typeof frame.focused)).toEqual(['boolean', 'boolean', 'boolean']);
    expect(facts[0]).toMatchObject({ detached: false, h1: 'Veke 49', mockError: 'Launch refused' });
    expect(facts[1]?.h1).toBe('Feil ltik=[redacted]');
    expect(facts[1]?.text).toContain('Token [redacted JWT] her.');
    // Assert: the storage log names the subject and origin only
    expect(facts[2]?.storage).toEqual([{ subject: 'lti.put_data', origin: site.origin }]);
    expect(reported).not.toContain(STORAGE_KEY);
    for (const part of FAKE_LTIK.split('.')) expect(reported).not.toContain(part);
  });

  it('[NFR-004][DATA-009] the browser’s own list names the page and a frame on another site, with no ltik', async () => {
    // Arrange: the same tool page framed from another site (`localhost` beside `127.0.0.1`), as the tool is in Canvas.
    // WHY: the full Chromium build of the end-to-end flows gives such a frame a process of its own, which is what
    // the browser lists; the headless shell of the other browser tests does not.
    const port = new URL(site.origin).port;
    const full = await launchCookieTestChromium();
    let targets: Awaited<ReturnType<typeof browserTargets>>;
    try {
      const page = await full.newPage();
      await page.goto(`${site.origin}/storage`);
      await page.evaluate((src) => {
        const frame = document.createElement('iframe');
        frame.src = src;
        document.body.append(frame);
      }, `http://localhost:${port}/tool/${FAKE_LTIK}?ltik=${FAKE_LTIK}`);
      await page.frameLocator('iframe').locator('h1').waitFor();
      // Act
      targets = await browserTargets(page);
    } finally {
      await full.close();
    }
    // Assert
    expect(targets).toContainEqual({ type: 'page', address: `127.0.0.1:${port}/storage` });
    expect(targets).toContainEqual({ type: 'iframe', address: `localhost:${port}/tool/[redacted JWT]` });
    for (const part of FAKE_LTIK.split('.')) expect(JSON.stringify(targets)).not.toContain(part);
  });
});
