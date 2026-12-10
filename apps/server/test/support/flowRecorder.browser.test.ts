/**
 * Browser tests of what the flow record (./flowRecorder.ts) tells about a failed flow: the requests still waiting
 * for an answer, the refusals from an origin that is not the tool's, and the screenshot and server log lines a failed
 * step keeps (one screenshot per open tab). Two small local sites stand in for the tool and the platform.
 *
 * Spec: NFR-004, DATA-009
 */
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { describeWithBrowser } from './browser.js';
import { recordFlow } from './flowRecorder.js';

/** A JWT-shaped value (not a real one), as an ltik is. */
const FAKE_LTIK = ['{"alg":"RS256"}', '{"tid":"flow-requests"}', 'signature']
  .map((part) => Buffer.from(part).toString('base64url'))
  .join('.');

/** A site on 127.0.0.1: `/hang` never answers, `/refuse` answers 403, anything else an empty page. */
async function startSite(): Promise<{ server: Server; origin: string }> {
  const server = createServer((request, response) => {
    if (request.url?.startsWith('/hang')) return;
    response.setHeader('access-control-allow-origin', '*');
    response.statusCode = request.url?.startsWith('/refuse') ? 403 : 200;
    response.end('<!doctype html><title>site</title><h1>Ein side</h1>');
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  return { server, origin: `http://127.0.0.1:${(server.address() as AddressInfo).port}` };
}

describeWithBrowser('[NFR-004] the flow record of requests and of a failed step', (browser) => {
  let tool: { server: Server; origin: string };
  let platform: { server: Server; origin: string };
  let artifacts: string;
  beforeAll(async () => {
    tool = await startSite();
    platform = await startSite();
    artifacts = await mkdtemp(join(tmpdir(), 'flow-artifacts-'));
  });
  afterAll(async () => {
    for (const site of [tool, platform]) {
      site?.server.closeAllConnections();
      site?.server.close();
    }
    await rm(artifacts, { recursive: true, force: true });
  });

  it('[NFR-004][DATA-009] explain marks a request that never got an answer and lists another origin’s refusal without its query', async () => {
    // Arrange
    const page = await browser().newPage();
    const flow = await recordFlow(page, tool.origin);
    await page.goto(`${tool.origin}/start`);
    // Act: one request to the tool hangs; the platform refuses one that carries an ltik in its query
    await page.evaluate(
      ([platformOrigin, ltik]) => {
        void fetch('/hang?ltik=' + ltik).catch(() => undefined);
        return fetch(`${platformOrigin}/refuse?ltik=${ltik}&token=${ltik}`).then((r) => r.status);
      },
      [platform.origin, FAKE_LTIK],
    );
    await expect.poll(() => flow.platformFailed.length).toBe(1);
    const explained = flow.explain(new Error('step timed out')).message;
    await page.close();
    // Assert
    expect(flow.platformFailed).toEqual([`403 ${platform.origin}/refuse`]);
    expect(explained).toContain('GET /hang [no answer]');
    expect(explained).toContain('GET /start 200');
    expect(explained).toContain(`"platformFailed":["403 ${platform.origin}/refuse"]`);
    for (const part of FAKE_LTIK.split('.')) expect(explained).not.toContain(part);
  });

  it('[NFR-004] a failed run keeps a screenshot and the last 80 server log lines, and still throws the step’s error', async () => {
    // Arrange: 100 log lines, one with a token
    const page = await browser().newPage();
    const logs = Array.from({ length: 100 }, (_, index) => `{"msg":"line ${index}"}\n`);
    logs[99] = `{"msg":"Bearer ${FAKE_LTIK}"}\n`;
    const flow = await recordFlow(page, tool.origin, { serverLogs: logs, artifactDir: artifacts });
    await page.goto(`${tool.origin}/start`);
    // Act
    const failure = await flow
      .run(async () => {
        flow.step = 'wait';
        throw new Error('the heading never came');
      })
      .catch((error: unknown) => error as Error);
    await page.close();
    const files = (await readdir(artifacts)).sort();
    const log = await readFile(join(artifacts, files.find((file) => file.endsWith('.log')) ?? ''), 'utf8');
    // Assert
    expect(failure.message).toContain('the flow failed at "wait": Error: the heading never came');
    expect(files).toHaveLength(2);
    expect(files[0]).toMatch(/^NFR-004-the-flow-record.*-a-failed-run-keeps.*\.log$/);
    expect(files[1]).toBe(files[0]!.replace(/\.log$/, '.png'));
    expect(failure.message).toContain(files[1]);
    expect(log.trimEnd().split('\n')).toHaveLength(80);
    expect(log).toContain('"msg":"line 20"');
    expect(log).not.toContain('"msg":"line 19"');
    expect(log).toContain('Bearer [redacted]');
  });

  it('[NFR-004] a failed run pictures every open tab of the flow, the flow’s own page first', async () => {
    // Arrange: the flow's page and a second, narrower tab the flow opened
    const folder = await mkdtemp(join(tmpdir(), 'flow-tabs-'));
    const context = await browser().newContext();
    const page = await context.newPage();
    const flow = await recordFlow(page, tool.origin, { artifactDir: folder });
    await page.goto(`${tool.origin}/start`);
    const second = await context.newPage();
    await second.setViewportSize({ width: 400, height: 300 });
    await second.goto(`${tool.origin}/second`);
    // Act
    const failure = await flow
      .run(async () => {
        flow.step = 'second tab';
        throw new Error('the list never changed');
      })
      .catch((error: unknown) => error as Error);
    await context.close();
    const files = (await readdir(folder)).sort();
    // WHY: a PNG file states its width in bytes 16 to 19, so the width tells which tab a file pictures.
    const widths = await Promise.all(
      files.map(async (file) => (await readFile(join(folder, file))).readUInt32BE(16)),
    );
    await rm(folder, { recursive: true, force: true });
    // Assert: the narrow second tab is the file marked as tab 2, and the flow's own page has the plain name
    expect(files).toHaveLength(2);
    expect(files[1]).toBe(files[0]!.replace(/-tab2\.png$/, '.png'));
    expect(files[0]).toMatch(/-tab2\.png$/);
    expect(widths[0]).toBe(400);
    expect(widths[1]).toBeGreaterThan(400);
    for (const file of files) expect(failure.message).toContain(file);
  });

  it('[DATA-009] the list of the tool’s requests holds no token that travels in a path', async () => {
    // Arrange
    const page = await browser().newPage();
    const flow = await recordFlow(page, tool.origin);
    // Act: an address that carries a JWT-shaped value as a path segment
    await page.goto(`${tool.origin}/launch/${FAKE_LTIK}`);
    await page.close();
    // Assert
    expect(flow.requests).toEqual(['GET /launch/[redacted JWT]']);
  });

  it('[NFR-004] a screenshot that cannot be taken is named in the message, which keeps the step’s error', async () => {
    // Arrange: the page closes before the step fails
    const page = await browser().newPage();
    const flow = await recordFlow(page, tool.origin, { artifactDir: artifacts });
    await page.close();
    // Act
    const failure = await flow
      .run(async () => {
        flow.step = 'closed';
        throw new Error('the page went away');
      })
      .catch((error: unknown) => error as Error);
    // Assert
    expect(failure.message).toContain('the flow failed at "closed": Error: the page went away');
    expect(failure.message).toContain('no screenshot');
  });
});
