/**
 * The web app's own stylesheets as written, for the tests that hold a rule of the fixed look in them: globals.css
 * and the stylesheets it imports from the app's `styles` folder.
 *
 * Why: a rule in components.css, warmLook.css or pointerTouches.css reaches every page as globals.css's own rules
 *      do, so a test that read globals.css alone would miss a rule written one file away.
 * Spec: UD-002, UD-004
 * Invariants:
 *   - Only an `@import` of a relative path to a `.css` file is followed; Tailwind and the design tokens' package
 *     files have tests of their own.
 * Collaborators: apps/web/src/app/globals.css
 * Tests: apps/web/test/styles/focusRing.test.ts, apps/web/test/styles/bodyLineHeight.test.ts
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const APP = join(import.meta.dirname, '..', '..', 'src', 'app');

/** One stylesheet: its file name for a message, and its text with comments still in. */
export interface Stylesheet {
  file: string;
  css: string;
}

/** globals.css as written. */
export const GLOBALS: string = readFileSync(join(APP, 'globals.css'), 'utf8');

/** The stylesheets globals.css imports by a relative path, in import order. */
export const IMPORTED: Stylesheet[] = [...GLOBALS.matchAll(/@import\s+['"](\.\.?\/[^'"]+\.css)['"]/g)].map(
  ([, path]) => ({
    file: (path ?? '').split('/').pop() ?? '',
    css: readFileSync(join(APP, path ?? ''), 'utf8'),
  }),
);
