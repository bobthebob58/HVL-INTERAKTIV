/**
 * Tests the source of the two scripts of the list «Ting å sjå på att» (D-200) and of the script of the line under a
 * video a «Kolonne» waits for (D-243): they reach no network, keep nothing in
 * the browser's storage, write no markup and run no text as code. The browser test watches what they do while an
 * activity is played; this test holds every line of them, including lines a played activity does not reach.
 *
 * Spec: PROD-019, PROD-020, DATA-012
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/** A script's code without its comments, which may name what it does not do. */
const code = (file: string): string =>
  readFileSync(new URL(`../src/${file}`, import.meta.url), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '')
    .replace(/\s\/\/ .*$/gm, '');

const NETWORK =
  /\b(fetch|XMLHttpRequest|sendBeacon|WebSocket|EventSource|importScripts|postMessage|Image)\b|\.(src|srcset|href|action)\s*=/;
/** An element that loads a file, or an attribute that names one: either would ask for an address. */
const LOADING_ELEMENT =
  /createElement(NS)?\([^)]*['"](img|image|script|link|iframe|frame|object|embed|video|audio|source|track|form|style|base|meta|use)['"]|setAttribute(NS)?\([^)]*['"](src|srcset|href|xlink:href|action|formaction|data|poster|background)['"]/;
const STORAGE = /\b(localStorage|sessionStorage|indexedDB|caches|cookie|setUserData|contentUserData)\b/;
const MARKUP_OR_CODE =
  /\b(innerHTML|outerHTML|insertAdjacentHTML|document\.write|eval|Function|import)\b\s*[(=]?/;

describe('[PROD-019] the scripts that write under an activity send, store and run nothing (D-200, D-243)', () => {
  it.each(['taskReviewTasks.js', 'taskReview.js', 'sendAnswersLine.js'])(
    '[PROD-019][PROD-020] %s reaches no network, uses no storage, writes no markup and runs no text as code',
    (file) => {
      // Act
      const source = code(file);
      // Assert
      expect(source.length).toBeGreaterThan(1_000);
      expect(source.match(NETWORK)?.[0] ?? null, 'a network call').toBeNull();
      expect(
        source.match(LOADING_ELEMENT)?.[0] ?? null,
        'an element or attribute that loads a file',
      ).toBeNull();
      expect(source.match(STORAGE)?.[0] ?? null, 'a store in the browser').toBeNull();
      expect(source.match(MARKUP_OR_CODE)?.[0] ?? null, 'markup or text run as code').toBeNull();
    },
  );
});
