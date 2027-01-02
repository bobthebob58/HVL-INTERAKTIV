/**
 * Test that every browser test opens the mock Canvas's course page through one helper, which holds the launch until
 * the browser driver is ready for it (../../e2e/support/launchHop.ts), and of when the helper sets that hold. A test
 * that opens the page by itself can lose the tool's frame now and then, and then fails although the launch went
 * through. That the hold keeps the frame needs a browser: the end-to-end tests run it.
 *
 * Spec: LTI-003, NFR-004
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Page } from 'playwright-core';
import { describe, expect, it } from 'vitest';
import type { MockPlatform } from '../../../../tools/mock-platform/mockPlatform.mjs';
import { openCourse } from '../../e2e/support/launchHop.js';

const SERVER_DIR = fileURLToPath(new URL('../../', import.meta.url));
/** The helper itself, the load test, which opens the address without a browser driver, and this file. */
const MAY_ASK_FOR_THE_ADDRESS = [
  'e2e/support/launchHop.ts',
  'test/load/loadBench.ts',
  'test/support/courseLaunches.test.ts',
];

const sourcesUnder = (folder: string): string[] =>
  readdirSync(join(SERVER_DIR, folder), { recursive: true, encoding: 'utf8' })
    .filter((file) => file.endsWith('.ts'))
    .map((file) => join(folder, file).replaceAll('\\', '/'));

/** A stand-in page of the named engine that writes down what the helper asks of it. */
const pageOf = (engine: string) => {
  const calls: string[] = [];
  const page = {
    context: () => ({ browser: () => ({ browserType: () => ({ name: () => engine }) }) }),
    route: (url: string) => Promise.resolve(void calls.push(`hold ${url}`)),
    goto: (url: string) => Promise.resolve(void calls.push(`open ${url}`)),
  };
  return { page: page as unknown as Page, calls };
};
const canvas = {
  toolUrl: 'http://tool.invalid',
  coursePageUrl: () => 'http://canvas.invalid/course',
} as unknown as MockPlatform['canvas'];

describe('[LTI-003] the course page of the mock Canvas', () => {
  it('[LTI-003][NFR-004] is opened only through the helper that holds the launch', () => {
    const asking = ['e2e', 'a11y', 'test']
      .flatMap(sourcesUnder)
      .filter((file) => readFileSync(join(SERVER_DIR, file), 'utf8').includes('coursePageUrl'));
    expect(asking.sort()).toEqual([...MAY_ASK_FOR_THE_ADDRESS].sort());
  });
  it.each([
    ['chromium', ['hold http://tool.invalid/lti/launch']],
    ['firefox', []],
    ['webkit', []],
  ])(
    '[LTI-003] in %s the hold is set before the first launch, once, where it is needed',
    async (engine, hold) => {
      const { page, calls } = pageOf(engine);
      await openCourse(page, canvas, {});
      await openCourse(page, canvas, {});
      expect(calls).toEqual([
        ...hold,
        'open http://canvas.invalid/course',
        'open http://canvas.invalid/course',
      ]);
    },
  );
});
