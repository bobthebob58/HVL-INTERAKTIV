/**
 * reversedShuffle — a page script that fixes H5P's shuffle: a list always comes back in reverse order.
 *
 * Why: H5P.SingleChoiceSet 1.11 shuffles each question's alternatives with `H5P.shuffleArray`
 *      (scripts/single-choice.js), and its statement judges by the place on screen (D-151). With a real shuffle a
 *      test of what follows from that statement would pass or fail by luck; reversed, a question of two alternatives
 *      always shows its right one last, so the statement always says the opposite of the truth.
 * Spec: LTI-012, PROD-019
 * Invariants: runs in every frame after the capture's script (./xapiCapture.ts), which also traps `window.H5P`.
 * Collaborators: ./xapiCapture.ts (`openXapiPlay` takes it as `initScript`).
 * Tests: ../taskReviewSingleChoiceSet.browser.int.test.ts, ../columnResults.browser.int.test.ts
 */

/**
 * The script. An array comes back as a reversed copy.
 * WHY: a copy, as reversing in place would turn the order back each time the same list is shuffled again. Core
 * defines `shuffleArray` on `window.H5P` after this script has run.
 */
export const REVERSED_SHUFFLE = `(() => {
  const reversed = (array) => (Array.isArray(array) ? array.slice().reverse() : array);
  const fix = (value) => {
    if (value && typeof value === 'object')
      Object.defineProperty(value, 'shuffleArray', { configurable: true, get: () => reversed, set: () => {} });
  };
  // WHY: the capture's script has made window.H5P an accessor already; this one passes every value on to it.
  const capture = Object.getOwnPropertyDescriptor(window, 'H5P');
  let h5p;
  Object.defineProperty(window, 'H5P', {
    configurable: true,
    enumerable: true,
    get: () => (capture?.get ? capture.get() : h5p),
    set: (value) => {
      if (capture?.set) capture.set(value);
      else h5p = value;
      fix(value);
    },
  });
  fix(window.H5P);
})();`;
